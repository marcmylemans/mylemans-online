// Hosted-waitlist signups for PrivateGlue (privateglue.app).
//
// The privateglue.app site is static, so its waitlist form posts here. This
// is kept apart from the Mylemans Online newsletter on purpose: PrivateGlue
// mail is only sent from the mail.privateglue.app domain and PrivateGlue
// contacts only go into their own Resend segment.

const SEGMENT_NAME = 'PrivateGlue Waitlist';
const MAX_NOTE = 500;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function config(env = process.env) {
  return {
    from: env.PRIVATEGLUE_FROM || 'PrivateGlue <noreply@mail.privateglue.app>',
    replyTo: env.PRIVATEGLUE_REPLY_TO || 'info@mylemans.online',
    notifyTo: env.NOTIFY_TO || 'info@mylemans.online',
    segmentId: env.RESEND_SEGMENT_ID_PRIVATEGLUE || '',
    allowedOrigins: (env.PRIVATEGLUE_ORIGINS || 'https://privateglue.app,https://www.privateglue.app')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean),
  };
}

// Find the segment by name, or create it. Resend's SDK still calls segments
// "audiences".
async function ensureSegment(resend, cfg) {
  if (cfg.segmentId) return cfg.segmentId;
  const { data } = await resend.audiences.list();
  const found = ((data && data.data) || data || []).find(a => a.name === SEGMENT_NAME);
  if (found) return found.id;
  const { data: created, error } = await resend.audiences.create({ name: SEGMENT_NAME });
  if (error || !created) throw new Error(error ? error.message : 'segment not created');
  return created.id;
}

function confirmationMail(email) {
  const text = [
    'Hi,',
    '',
    "Thanks for your interest in hosted PrivateGlue. You're on the waitlist.",
    '',
    "The hosted version isn't open yet. When it is, you'll get one email from me with how to sign up. Until then you won't hear from me.",
    '',
    'Want to try PrivateGlue now? You can run it yourself for free: https://privateglue.app/docs/',
    '',
    'Questions, or want to tell me how you would use it? Just reply to this email.',
    '',
    'Marc',
    '',
    '***',
    "You're getting this because someone added this address to the PrivateGlue hosted waitlist at privateglue.app. If that wasn't you, ignore this email or reply and I'll remove it.",
  ].join('\n');

  const html = [
    '<div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif; max-width: 560px; line-height: 1.6; color: #1f2937;">',
    '  <p>Hi,</p>',
    "  <p>Thanks for your interest in hosted PrivateGlue. You're on the waitlist.</p>",
    "  <p>The hosted version isn't open yet. When it is, you'll get one email from me with how to sign up. Until then you won't hear from me.</p>",
    '  <p>Want to try PrivateGlue now? You can <a href="https://privateglue.app/docs/" style="color:#2563eb;">run it yourself for free</a>.</p>',
    '  <p>Questions, or want to tell me how you would use it? Just reply to this email.</p>',
    '  <p>Marc</p>',
    '  <hr style="margin: 1.5rem 0; border: none; border-top: 1px solid #e5e7eb;">',
    `  <p style="font-size: 0.82rem; color: #6b7280;">You're getting this because someone added ${escapeHtml(email)} to the PrivateGlue hosted waitlist at <a href="https://privateglue.app" style="color:#2563eb;">privateglue.app</a>. If that wasn't you, ignore this email or reply and I'll remove it.</p>`,
    '</div>',
  ].join('\n');

  return { subject: "You're on the PrivateGlue hosted waitlist", text, html };
}

// Express handlers. `getResend` returns a Resend client (or null when no
// API key is set); it is passed in so tests can use a fake.
function createWaitlist({ getResend, env = process.env, log = console } = {}) {
  const cfg = config(env);
  let segmentId = cfg.segmentId;

  function cors(req, res) {
    const origin = req.headers.origin;
    if (origin && cfg.allowedOrigins.includes(origin)) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Vary', 'Origin');
      res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.set('Access-Control-Allow-Headers', 'Content-Type');
      res.set('Access-Control-Max-Age', '600');
      return true;
    }
    return false;
  }

  function preflight(req, res) {
    if (!cors(req, res)) return res.status(403).end();
    res.status(204).end();
  }

  async function submit(req, res) {
    const originOk = cors(req, res);
    // Browsers always send Origin on a cross-site POST. Refuse other sites.
    if (req.headers.origin && !originOk) {
      return res.status(403).json({ error: 'Not allowed from this site.' });
    }

    const body = req.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, MAX_NOTE) : '';

    // Honeypot: a field people never see. Bots fill it; pretend it worked.
    if (typeof body.website === 'string' && body.website.trim() !== '') {
      return res.json({ ok: true });
    }
    if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const resend = getResend();
    if (!resend) {
      log.error('[privateglue-waitlist] RESEND_API_KEY is not set');
      return res.status(503).json({ error: 'Signups are not available right now.' });
    }

    try {
      segmentId = segmentId || (await ensureSegment(resend, cfg));

      const contact = await resend.contacts.create({ audienceId: segmentId, email });
      if (contact && contact.error) {
        // An address that is already on the list ends up here too. Still
        // send the confirmation, so the visitor knows it worked.
        log.warn(`[privateglue-waitlist] contact not added: ${contact.error.message}`);
      }

      const when = new Date().toISOString();
      const notify = await resend.emails.send({
        from: cfg.from,
        to: cfg.notifyTo,
        replyTo: email,
        subject: `PrivateGlue hosted waitlist: ${email}`,
        text: [
          `New signup for the PrivateGlue hosted waitlist.`,
          '',
          `Email: ${email}`,
          `How they'd use it: ${note || '-'}`,
          `Time: ${when}`,
          `Page: ${req.headers.origin || '-'}`,
        ].join('\n'),
      });
      if (notify && notify.error) throw new Error(notify.error.message);

      const mail = confirmationMail(email);
      const sent = await resend.emails.send({
        from: cfg.from,
        to: email,
        replyTo: cfg.replyTo,
        ...mail,
      });
      if (sent && sent.error) throw new Error(sent.error.message);

      log.log(`[privateglue-waitlist] signup ${email} at ${when}`);
      return res.json({ ok: true });
    } catch (err) {
      log.error('[privateglue-waitlist] Resend error:', err.message || err);
      return res.status(502).json({ error: 'That did not work. Please try again in a minute.' });
    }
  }

  // Runs before the rate limiter, so a "too many requests" answer still
  // reaches the page instead of looking like a network error.
  function withCors(req, res, next) {
    cors(req, res);
    next();
  }

  return { preflight, withCors, submit, config: cfg };
}

module.exports = { createWaitlist, confirmationMail, SEGMENT_NAME };
