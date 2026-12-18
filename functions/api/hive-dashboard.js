import { esc, jsonResponse, sendResendEmail } from './_resend.js';
import { ensureHiveTables, extractDomain, getSessionAccount, slugifyBrand } from './_hive_db.js';
import { submissionReceivedTemplate } from './_templates.js';

export async function onRequestGet({ request, env }) {
  try {
    if (!env.DB) return jsonResponse({ error: 'Database not bound.' }, 500);
    const account = await getSessionAccount(request, env.DB);
    if (!account) return jsonResponse({ error: 'Unauthorized' }, 401);

    const dealsRes = await env.DB.prepare(
      `SELECT h.id, h.submission_id, h.brand_id, h.deal_slug, h.title, h.badge_text, h.code,
              h.claim_url, h.source_url, h.country, h.status, h.created_at, h.updated_at,
              s.status AS review_status
       FROM hive_deals h
       LEFT JOIN deal_submissions s ON s.id = h.submission_id
       WHERE h.account_id = ?1
       ORDER BY h.id DESC
       LIMIT 100`
    )
      .bind(account.id)
      .all();

    const deals = (dealsRes.results || []).map((d) => ({
      ...d,
      effective_status:
        d.status === 'paused'
          ? 'paused'
          : d.review_status === 'live' || d.review_status === 'approved'
            ? 'live'
            : d.review_status === 'rejected'
              ? 'rejected'
              : d.status || 'pending',
    }));

    const brandSlug = slugifyBrand(account.brand_name);
    const dealSlugs = deals.map((d) => d.deal_slug).filter(Boolean);

    const counts = { view: 0, banner_click: 0, code_copy: 0, outbound_click: 0 };
    const countryMap = {};

    const analyticsRows = await env.DB.prepare(
      `SELECT event_type, country, COUNT(*) AS cnt
       FROM deal_analytics
       WHERE brand_id = ?1 OR deal_slug IN (SELECT deal_slug FROM hive_deals WHERE account_id = ?2 AND deal_slug != '')
       GROUP BY event_type, country`
    )
      .bind(brandSlug, account.id)
      .all();

    for (const row of analyticsRows.results || []) {
      if (row.event_type in counts) counts[row.event_type] += Number(row.cnt || 0);
      if (row.country && row.country !== 'XX') {
        countryMap[row.country] = (countryMap[row.country] || 0) + Number(row.cnt || 0);
      }
    }

    const topCountries = Object.entries(countryMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([country, total]) => ({ country, total }));

    const ctr = counts.view > 0 ? Number(((counts.outbound_click / counts.view) * 100).toFixed(1)) : 0;

    return jsonResponse({
      account,
      brand_slug: brandSlug,
      deals,
      analytics: {
        views: counts.view,
        banner_clicks: counts.banner_click,
        code_copies: counts.code_copy,
        outbound_clicks: counts.outbound_click,
        ctr,
        top_countries: topCountries,
        tracked_slugs: dealSlugs.length,
      },
    });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Failed to load dashboard.' }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.DB) return jsonResponse({ error: 'Database not bound.' }, 500);
    await ensureHiveTables(env.DB);
    const account = await getSessionAccount(request, env.DB);
    if (!account) return jsonResponse({ error: 'Unauthorized' }, 401);

    const body = await request.json();
    const action = String(body.action || '').trim();
    const now = new Date().toISOString();

    if (action === 'submit-deal') {
      const title = String(body.title || '').trim().slice(0, 220);
      const badgeText = String(body.badge_text || '').trim().slice(0, 40);
      const code = String(body.code || '').trim().slice(0, 40);
      const country = String(body.country || account.country || 'Global / Worldwide').trim().slice(0, 100);
      const rawDetails = String(body.details || '').trim().slice(0, 1800);
      const claimUrl = String(body.claim_url || '').trim().slice(0, 500);
      const sourceUrl = String(body.source_url || account.website_url || '').trim().slice(0, 500);

      if (!title || !rawDetails || !/^https?:\/\/\S+\.\S+/.test(claimUrl)) {
        return jsonResponse({ error: 'Please fill in the deal headline, details, and a valid claim link (https://...).' }, 400);
      }

      const details = `Brand: ${account.brand_name}\nPlan: ${account.plan_tier}\nCountry / Market: ${country}\n${code ? `Code: ${code}\n` : ''}${rawDetails}`;
      const token = crypto.randomUUID();

      const subRes = await env.DB.prepare(
        `INSERT INTO deal_submissions (title, details, claim_url, source_url, email, page, status, token, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'pending', ?7, ?8)`
      )
        .bind(title, details, claimUrl, sourceUrl, account.email, 'https://beednd.com/hive/dashboard/', token, now)
        .run();

      const submissionId = subRes.meta?.last_row_id || 0;
      const brandId = slugifyBrand(account.brand_name);
      const dealSlug = slugifyBrand(`${account.brand_name}-${title}`).slice(0, 80);

      await env.DB.prepare(
        `INSERT INTO hive_deals
         (account_id, submission_id, brand_id, deal_slug, title, badge_text, code, claim_url, source_url, country, status, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 'pending', ?11, ?11)`
      )
        .bind(account.id, submissionId, brandId, dealSlug, title, badgeText, code, claimUrl, sourceUrl, country, now)
        .run();

      const approveUrl = `https://beednd.com/api/verify-deal?id=${encodeURIComponent(String(submissionId))}&token=${encodeURIComponent(token)}&action=approve`;
      const rejectUrl = `https://beednd.com/api/verify-deal?id=${encodeURIComponent(String(submissionId))}&token=${encodeURIComponent(token)}&action=reject`;

      await sendResendEmail(env.RESEND_API_KEY, {
        from: 'BeeDND Nectar <nectar@beednd.com>',
        to: 'nectar@beednd.com',
        replyTo: account.email,
        subject: `[Hive Partner #${submissionId}] ${account.brand_name}: ${title}`,
        html: `
          <div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111;">
            <h2 style="margin:0 0 12px;">Verified Brand Partner Deal Submission</h2>
            <p><strong>Brand:</strong> ${esc(account.brand_name)} (${esc(account.plan_tier)})</p>
            <p><strong>Work Email:</strong> ${esc(account.email)}</p>
            <p><strong>Country / Market:</strong> ${esc(country)}</p>
            <p><strong>Title:</strong> ${esc(title)}</p>
            <p><strong>Claim Link:</strong> <a href="${esc(claimUrl)}">${esc(claimUrl)}</a></p>
            <p><strong>Details:</strong><br/>${esc(details).replace(/\n/g, '<br/>')}</p>
            <p style="margin-top:20px;">
              <a href="${esc(approveUrl)}" style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;padding:10px 16px;font-weight:700;margin-right:8px;">Approve &amp; Notify</a>
              <a href="${esc(rejectUrl)}" style="display:inline-block;background:#dc2626;color:#fff;text-decoration:none;padding:10px 16px;font-weight:700;">Reject</a>
            </p>
          </div>
        `,
      });

      await sendResendEmail(env.RESEND_API_KEY, {
        from: 'BeeDND Nectar <nectar@beednd.com>',
        to: account.email,
        replyTo: 'nectar@beednd.com',
        subject: `We received your deal submission: ${title}`,
        html: submissionReceivedTemplate({ title }),
      });

      return jsonResponse({ ok: true, submission_id: submissionId });
    }

    if (action === 'toggle-deal-status') {
      const dealId = Number(body.deal_id || 0);
      const nextStatus = body.status === 'paused' ? 'paused' : 'live';
      await env.DB.prepare(
        'UPDATE hive_deals SET status = ?1, updated_at = ?2 WHERE id = ?3 AND account_id = ?4'
      )
        .bind(nextStatus, now, dealId, account.id)
        .run();
      return jsonResponse({ ok: true, status: nextStatus });
    }

    if (action === 'update-profile') {
      const brandName = String(body.brand_name || account.brand_name).trim().slice(0, 160);
      const websiteUrl = String(body.website_url || account.website_url).trim().slice(0, 300);
      const designation = String(body.designation || account.designation).trim().slice(0, 120);
      const country = String(body.country || account.country).trim().slice(0, 100);
      const brandDomain = extractDomain(websiteUrl) || account.brand_domain;

      await env.DB.prepare(
        `UPDATE brand_accounts
         SET brand_name = ?1, brand_domain = ?2, website_url = ?3, designation = ?4, country = ?5
         WHERE id = ?6`
      )
        .bind(brandName, brandDomain, websiteUrl, designation, country, account.id)
        .run();
      return jsonResponse({ ok: true });
    }

    if (action === 'update-plan') {
      const planTier = ['starter', 'standard', 'swarm'].includes(body.plan_tier) ? body.plan_tier : account.plan_tier;
      await env.DB.prepare("UPDATE brand_accounts SET plan_tier = ?1, plan_status = 'free_launch' WHERE id = ?2")
        .bind(planTier, account.id)
        .run();
      return jsonResponse({ ok: true, plan_tier: planTier });
    }

    if (action === 'create-checkout') {
      if (!env.POLAR_ACCESS_TOKEN) {
        return jsonResponse({ error: 'Polar checkout token not configured yet.' }, 503);
      }
      const PRODUCT_IDS = {
        starter: 'c301b3a7-9b2b-409f-a102-edb9ea50fe0e',
        standard: '7cda1629-304e-407c-ba4c-bc89e9ebcfea',
        swarm: '0f6382a8-ae2c-42eb-aa84-df124c478afd',
      };
      const planTier = ['starter', 'standard', 'swarm'].includes(body.plan_tier) ? body.plan_tier : 'standard';
      const polarRes = await fetch('https://api.polar.sh/v1/checkouts/', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.POLAR_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          products: [PRODUCT_IDS[planTier]],
          customer_email: account.email,
          customer_name: account.brand_name,
          metadata: { email: account.email, plan_tier: planTier, account_id: String(account.id) },
          success_url: 'https://beednd.com/hive/dashboard/?checkout=success',
        }),
      });
      const polarData = await polarRes.json();
      if (!polarRes.ok || !polarData.url) {
        return jsonResponse({ error: polarData?.detail || 'Could not create checkout link.' }, 500);
      }
      return jsonResponse({ ok: true, checkout_url: polarData.url });
    }

    if (action === 'cancel-plan') {
      await env.DB.prepare("UPDATE brand_accounts SET plan_status = 'cancelled', auto_renew = 0 WHERE id = ?1")
        .bind(account.id)
        .run();
      return jsonResponse({ ok: true });
    }

    if (action === 'remove-card') {
      await env.DB.prepare("UPDATE brand_accounts SET card_brand = '', card_last4 = '', auto_renew = 0 WHERE id = ?1")
        .bind(account.id)
        .run();
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: 'Unknown action.' }, 400);
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Dashboard action failed.' }, 500);
  }
}
