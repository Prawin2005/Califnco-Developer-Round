/**
 * Best-effort dispatch of Resend email notifications via Vercel /api/notify.
 * Never throws so Firestore admin updates always succeed cleanly.
 */
export async function dispatchExternalNotifications({
  idToken,
  toEmail,
  recipientName,
  subject,
  message,
}) {
  if (!idToken || !toEmail || !toEmail.includes('@')) return null;

  try {
    const resp = await fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idToken,
        toEmail,
        recipientName,
        subject,
        message,
      }),
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    return data?.results || null;
  } catch {
    // Local vite dev does not run /api/notify serverless routes; ignore cleanly
    return null;
  }
}
