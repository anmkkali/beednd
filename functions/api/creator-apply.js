import { esc, jsonResponse, sendResendEmail } from './_resend.js';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json().catch(() => ({}));

    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const whatsapp = String(body.whatsapp || '').trim();
    const country = String(body.country || '').trim();
    const primaryPlatform = String(body.primary_platform || '').trim();
    const profileUrl = String(body.profile_url || '').trim();
    const followers = String(body.followers || '').trim();
    const avgViews = String(body.avg_views || '').trim();
    const niche = String(body.niche || '').trim();
    const pitch = String(body.pitch || '').trim();
    const instagram = String(body.instagram || '').trim();
    const tiktok = String(body.tiktok || '').trim();
    const youtube = String(body.youtube || '').trim();
    const facebook = String(body.facebook || '').trim();
    const agreedTerms = Boolean(body.agreed_terms);

    if (
      !name ||
      !email ||
      !whatsapp ||
      !country ||
      !primaryPlatform ||
      !profileUrl ||
      !followers ||
      !avgViews ||
      !niche ||
      !pitch
    ) {
      return jsonResponse({ error: 'Please complete all required creator application fields.' }, 400);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
    }

    if (!agreedTerms) {
      return jsonResponse({ error: 'Please accept the Creator Collaboration Terms & Conditions.' }, 400);
    }

    // Store in D1 if bound
    if (env.DB) {
      try {
        await env.DB.prepare(
          `CREATE TABLE IF NOT EXISTS creator_applications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            whatsapp TEXT NOT NULL,
            country TEXT NOT NULL,
            primary_platform TEXT NOT NULL,
            profile_url TEXT NOT NULL,
            followers TEXT NOT NULL,
            avg_views TEXT NOT NULL,
            niche TEXT NOT NULL,
            pitch TEXT NOT NULL,
            socials_json TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL
          )`
        ).run();

        await env.DB.prepare(
          `INSERT INTO creator_applications
           (name, email, whatsapp, country, primary_platform, profile_url, followers, avg_views, niche, pitch, socials_json, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)`
        )
          .bind(
            name,
            email,
            whatsapp,
            country,
            primaryPlatform,
            profileUrl,
            followers,
            avgViews,
            niche,
            pitch,
            JSON.stringify({ instagram, tiktok, youtube, facebook }),
            new Date().toISOString()
          )
          .run();
      } catch {}
    }

    if (!env.RESEND_API_KEY) {
      return jsonResponse({ error: 'Email service is not configured yet.' }, 500);
    }

    const html = `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;color:#141413;">
        <h2 style="margin:0 0 12px;font-size:20px;">New Creator Collaboration Application</h2>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <tr><td style="padding:6px 0;font-weight:600;width:170px;">Name</td><td>${esc(name)}</td></tr>
          <tr><td style="padding:6px 0;font-weight:600;">Email</td><td><a href="mailto:${esc(email)}">${esc(email)}</a></td></tr>
          <tr><td style="padding:6px 0;font-weight:600;">WhatsApp</td><td>${esc(whatsapp)}</td></tr>
          <tr><td style="padding:6px 0;font-weight:600;">Country / Audience</td><td>${esc(country)}</td></tr>
          <tr><td style="padding:6px 0;font-weight:600;">Primary Platform</td><td>${esc(primaryPlatform)}</td></tr>
          <tr><td style="padding:6px 0;font-weight:600;">Primary Profile URL</td><td><a href="${esc(profileUrl)}">${esc(profileUrl)}</a></td></tr>
          <tr><td style="padding:6px 0;font-weight:600;">Followers / Subs</td><td>${esc(followers)}</td></tr>
          <tr><td style="padding:6px 0;font-weight:600;">Average Views</td><td>${esc(avgViews)}</td></tr>
          <tr><td style="padding:6px 0;font-weight:600;">Content Niche</td><td>${esc(niche)}</td></tr>
          ${instagram ? `<tr><td style="padding:6px 0;font-weight:600;">Instagram</td><td>${esc(instagram)}</td></tr>` : ''}
          ${tiktok ? `<tr><td style="padding:6px 0;font-weight:600;">TikTok</td><td>${esc(tiktok)}</td></tr>` : ''}
          ${youtube ? `<tr><td style="padding:6px 0;font-weight:600;">YouTube</td><td>${esc(youtube)}</td></tr>` : ''}
          ${facebook ? `<tr><td style="padding:6px 0;font-weight:600;">Facebook</td><td>${esc(facebook)}</td></tr>` : ''}
        </table>
        <div style="margin-top:16px;padding:12px 14px;background:#f5f4ef;border-left:3px solid #141413;font-size:14px;line-height:1.5;">
          <strong>Pitch / Collaboration Idea:</strong><br/>${esc(pitch).replace(/\n/g, '<br/>')}
        </div>
        <p style="margin-top:14px;font-size:12px;color:#555;">Terms &amp; Conditions accepted by applicant.</p>
      </div>
    `;

    const emailRes = await sendResendEmail(env.RESEND_API_KEY, {
      from: 'BeeDND Creators <creators@beednd.com>',
      to: 'beedndeals@gmail.com',
      replyTo: email,
      subject: `[Creator Collab] ${name} (${primaryPlatform} · ${followers} · ${country})`,
      html,
    });

    if (!emailRes.ok) {
      return jsonResponse({ error: emailRes.error || 'Could not deliver application email.' }, 502);
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Submission failed.' }, 500);
  }
}
