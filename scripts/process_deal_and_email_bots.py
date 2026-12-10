#!/usr/bin/env python3
"""Automated Deal Verification Bot & 12-Hour hey@beednd.com Support Responder."""
from __future__ import annotations

import os
import re
import sys
from datetime import datetime, timezone
import httpx
from bs4 import BeautifulSoup

BASE_URL = os.getenv("BEEDND_BASE_URL", "https://beednd.com").rstrip("/")
ADMIN_SECRET = os.getenv("BEEDND_ADMIN_SECRET", "").strip()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()

HEADERS = {"Authorization": f"Bearer {ADMIN_SECRET}", "Content-Type": "application/json"}
UA = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    )
}

PCT_RE = re.compile(r"\b([1-9][0-9]?)\s*%\s*(?:off|discount|save|savings)\b", re.I)
CODE_RE = re.compile(r"\b(?:code|promo|coupon|voucher)\s*[:#-]?\s*([A-Z0-9]{4,16})\b", re.I)
PRICE_RE = re.compile(r"(?:\$|£|€|PKR|Rs\.?|AED|CAD)\s*\d[\d,]*(?:\.\d{1,2})?", re.I)


def verify_deal_page(url: str, source_url: str, title: str, details: str) -> tuple[bool, str, str, str]:
    """Visit the submitted URL and check for live discount / strikethrough pricing."""
    target_urls = [u for u in (source_url, url) if u]
    last_error = "Could not reach the submitted URL."

    for target in target_urls:
        try:
            with httpx.Client(follow_redirects=True, timeout=20.0, headers=UA) as client:
                resp = client.get(target)
            if resp.status_code >= 400:
                last_error = f"Target page returned HTTP {resp.status_code}."
                continue

            html = resp.text
            soup = BeautifulSoup(html, "html.parser")
            text = " ".join(soup.get_text(" ", strip=True).split())

            # Check for strikethrough / crossed-out original prices (<del>, <s>, line-through)
            has_strike = bool(
                soup.find(["del", "s"])
                or soup.find(style=re.compile(r"line-through", re.I))
                or soup.find(class_=re.compile(r"(?:compare|original|old|was|strike|regular)[-_]?price", re.I))
            )
            prices = PRICE_RE.findall(text)
            pct_match = PCT_RE.search(text)
            code_match = CODE_RE.search(f"{title} {details}")

            has_discount_words = bool(
                pct_match
                or re.search(r"\b(?:sale|discount|save|promo|coupon|voucher|clearance|flat\s+\d+%)\b", text, re.I)
            )

            if has_strike and len(prices) >= 2:
                badge = f"{pct_match.group(1)}% OFF" if pct_match else "VERIFIED SALE"
                return True, "", badge, code_match.group(1).upper() if code_match else ""

            if pct_match or (has_discount_words and len(prices) >= 1):
                badge = f"{pct_match.group(1)}% OFF" if pct_match else "VERIFIED OFFER"
                return True, "", badge, code_match.group(1).upper() if code_match else ""

            last_error = "No active discount, strikethrough original price, or sale pricing was detected on the page."
        except Exception as exc:
            last_error = f"Failed to fetch offer page ({type(exc).__name__})."

    return False, last_error, "", ""


def process_pending_deals(client: httpx.Client) -> None:
    res = client.get(f"{BASE_URL}/api/admin-tasks?type=pending-deals", headers=HEADERS)
    if res.status_code != 200:
        print(f"pending-deals check failed: HTTP {res.status_code}")
        return

    deals = res.json().get("deals", [])
    print(f"Pending deals to verify: {len(deals)}")
    for deal in deals:
        ok, reason, badge, code = verify_deal_page(
            deal.get("claim_url", ""),
            deal.get("source_url", ""),
            deal.get("title", ""),
            deal.get("details", ""),
        )
        payload = {
            "id": deal["id"],
            "token": deal["token"],
            "action": "approve" if ok else "reject",
            "reason": reason,
            "badge": badge,
            "code": code,
            "deal_url": "https://beednd.com/",
        }
        v_res = client.post(f"{BASE_URL}/api/verify-deal", headers=HEADERS, json=payload)
        print(f"Deal #{deal['id']} ({deal['title'][:40]}): {'LIVE' if ok else 'REJECTED'} -> HTTP {v_res.status_code}")


def draft_hey_reply(from_name: str, subject: str, body_text: str) -> str:
    if GEMINI_API_KEY:
        try:
            prompt = (
                "You are BeeDND's helpful editorial support assistant (hey@beednd.com). "
                "Read this incoming user email and write a concise, polite, friendly 2-4 sentence reply. "
                "Do NOT start with 'Hi', 'Thanks for reaching out', or 'Thank you for contacting' because the email heading already greets the sender. "
                "Ask clarifying questions if needed (like brand link, country, or deal URL). Do not invent facts.\n\n"
                f"From: {from_name}\nSubject: {subject}\nMessage:\n{body_text[:1500]}"
            )
            r = httpx.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={GEMINI_API_KEY}",
                json={"contents": [{"parts": [{"text": prompt}]}]},
                timeout=20.0,
            )
            if r.status_code == 200:
                candidates = r.json().get("candidates", [])
                if candidates:
                    return candidates[0]["content"]["parts"][0]["text"].strip()
        except Exception:
            pass

    return (
        "We've reviewed your message and would be happy to help. "
        "Could you share a few more details—such as the brand name, target country, or official offer link—so our team can assist you right away?"
    )


def process_due_hey_emails(client: httpx.Client) -> None:
    res = client.get(f"{BASE_URL}/api/admin-tasks?type=due-hey", headers=HEADERS)
    if res.status_code != 200:
        print(f"due-hey check failed: HTTP {res.status_code}")
        return

    emails = res.json().get("emails", [])
    print(f"Due hey@beednd.com emails (>=12h): {len(emails)}")
    for item in emails:
        reply_msg = draft_hey_reply(item.get("from_name", ""), item.get("subject", ""), item.get("body_text", ""))
        s_res = client.post(
            f"{BASE_URL}/api/admin-tasks",
            headers=HEADERS,
            json={"action": "send-hey-reply", "id": item["id"], "reply_message": reply_msg},
        )
        print(f"Hey reply #{item['id']} -> HTTP {s_res.status_code}")


def process_daily_subscriber_digest(client: httpx.Client) -> None:
    utc_hour = datetime.now(timezone.utc).hour
    force = os.getenv("FORCE_DAILY_DIGEST", "").strip() == "1"
    if not force and utc_hour != 9:
        return
    res = client.post(
        f"{BASE_URL}/api/admin-tasks",
        headers=HEADERS,
        json={"action": "send-related-digest"},
    )
    print(f"Daily subscriber digest -> HTTP {res.status_code} {res.text[:120]}")


def main() -> int:
    if not ADMIN_SECRET:
        print("BEEDND_ADMIN_SECRET not set; skipping.")
        return 0
    with httpx.Client(timeout=25.0) as client:
        process_pending_deals(client)
        process_due_hey_emails(client)
        process_daily_subscriber_digest(client)
    return 0


if __name__ == "__main__":
    sys.exit(main())
