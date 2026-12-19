function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function verifyFirebaseIdToken(idToken, apiKey) {
  if (!idToken || !apiKey) return null;
  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    },
  );
  if (!resp.ok) return null;
  const data = await resp.json();
  return Array.isArray(data?.users) && data.users[0] ? data.users[0] : null;
}

async function sendResendEmail({ toEmail, recipientName, subject, message }) {
  const apiKey = process.env.RESEND_API_KEY || '';
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || 'Califnco Pure Water <onboarding@resend.dev>';

  if (!apiKey) {
    return { status: 'skipped', reason: 'RESEND_API_KEY not configured' };
  }
  if (!toEmail || !toEmail.includes('@')) {
    return { status: 'skipped', reason: 'No valid recipient email' };
  }

  const safeName = escapeHtml(recipientName || 'Customer');
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message);

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:12px;border:1px solid #dbeafe;">
      <div style="background:#0284c7;color:#ffffff;padding:14px 18px;border-radius:10px;font-weight:700;font-size:16px;">
        Califnco Pure Water
      </div>
      <div style="background:#ffffff;padding:20px;border-radius:10px;margin-top:14px;border:1px solid #e2e8f0;color:#0f172a;">
        <p style="margin:0 0 10px;font-size:14px;">Hi ${safeName},</p>
        <h2 style="margin:0 0 10px;font-size:17px;color:#0369a1;">${safeSubject}</h2>
        <p style="margin:0;font-size:14px;line-height:1.55;color:#334155;">${safeMessage}</p>
      </div>
      <p style="margin:14px 0 0;font-size:12px;color:#64748b;">
        Automated update from Califnco Water Purifier Systems.
      </p>
    </div>
  `.trim();

  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'User-Agent': 'califnco-admin/1.0',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      subject: `Califnco: ${subject}`,
      html,
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    return { status: 'failed', reason: errText || `HTTP ${resp.status}` };
  }
  const data = await resp.json();
  return { status: 'sent', id: data?.id || null };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const firebaseApiKey = process.env.FIREBASE_WEB_API_KEY || process.env.VITE_FIREBASE_API_KEY || '';
  const authUser = await verifyFirebaseIdToken(body.idToken, firebaseApiKey);

  if (!authUser) {
    return res.status(401).json({ error: 'Invalid or missing Firebase authentication token.' });
  }

  const subject = String(body.subject || 'Califnco Update').trim();
  const message = String(body.message || '').trim();
  if (!message) {
    return res.status(400).json({ error: 'Notification message is required.' });
  }

  const resend = await sendResendEmail({
    toEmail: String(body.toEmail || '').trim(),
    recipientName: String(body.recipientName || '').trim(),
    subject,
    message,
  }).catch((err) => ({
    status: 'failed',
    reason: err?.message || 'Resend error',
  }));

  return res.status(200).json({
    ok: true,
    results: { resend },
  });
}
