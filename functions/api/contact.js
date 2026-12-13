import { esc, jsonResponse, sendResendEmail } from './_resend.js';
import { heyAutoReplyTemplate } from './_templates.js';
import { validateRealEmail } from './_email_guard.js';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    if (body.website) return jsonResponse({ ok: true }); // honeypot

    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 180);
    const topic = String(body.topic || 'General Question').trim().slice(0, 80);
    const message = String(body.message || '').trim().slice(0, 3000);

    if (!name || !/^\S+@\S+\.\S+$/.test(email) || message.length < 5) {
      return jsonResponse({ error: 'Please enter your name, a valid email, and a message.' }, 400);
    }
    const emailCheck = await validateRealEmail(email);
    if (!emailCheck.ok) {
      return jsonResponse({ error: emailCheck.error }, 400);
    }

    const isSponsor = /sponsor|advertis|partner/i.test(topic);
    const targetInbox = isSponsor ? 'sponsor@beednd.com' : 'hey@beednd.com';

    // 1. Deliver message to BeeDND inbox (forwards to beedndeals@gmail.com)
    await sendResendEmail(env.RESEND_API_KEY, {
      from: 'BeeDND Contact <hey@beednd.com>',
      to: targetInbox,
      replyTo: email,
      subject: `[${topic}] Message from ${name}`,
      html: `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111;">
          <h2 style="margin:0 0 12px;">New Contact Form Message</h2>
          <p><strong>Topic:</strong> ${esc(topic)}</p>
          <p><strong>Name:</strong> ${esc(name)}</p>
          <p><strong>Email:</strong> ${esc(email)}</p>
          <p><strong>Message:</strong><br/>${esc(message).replace(/\n/g, '<br/>')}</p>
        </div>
      `,
    });

    // 2. Send instant acknowledgement to the sender
    await sendResendEmail(env.RESEND_API_KEY, {
      from: isSponsor ? 'BeeDND Sponsorships <sponsor@beednd.com>' : 'BeeDND Support <hey@beednd.com>',
      to: email,
      replyTo: targetInbox,
      subject: `We received your message (${topic})`,
      html: heyAutoReplyTemplate({
        senderName: name,
        originalSubject: topic,
        replyMessage: isSponsor
          ? `Your "${topic}" inquiry is with our partnerships team. We review brand and sponsorship requests personally and will reply shortly.`
          : `We have logged your "${topic}" message with the BeeDND team and will follow up by email soon.`,
      }),
    });

    // 3. Queue non-sponsor messages in hey_queue for 12h follow-up bot if needed
    if (!isSponsor && env.DB) {
      const sendAfter = new Date(Date.now() + 12 * 3600 * 1000).toISOString();
      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO hey_queue (from_email, from_name, subject, body_text, message_id, status, send_after, created_at)
         VALUES (?1, ?2, ?3, ?4, '', 'queued', ?5, ?6)`
      )
        .bind(email, name, topic, message, sendAfter, now)
        .run();
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Failed to send message.' }, 500);
  }
}
