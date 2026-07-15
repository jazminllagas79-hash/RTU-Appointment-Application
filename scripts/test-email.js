// One-off script to sanity-check your Resend setup, completely separate
// from the app's real booking-confirmation emails (those are already
// wired up in src/email.js and fire automatically on every booking).
//
// This just sends a plain "hello world" test email, the same one shown
// in Resend's own quickstart, so you can confirm your API key and
// EMAIL_FROM address actually work before trusting the full app with it.
//
// Usage:
//   node scripts/test-email.js your-real-email@example.com
//
// Reads RESEND_API_KEY and EMAIL_FROM from your .env file (same as the
// rest of the app) — your API key is never hardcoded in this file, so
// it's safe to commit this script to GitHub.

require('dotenv').config();

async function main() {
  const to = process.argv[2];
  if (!to) {
    console.error('Usage: node scripts/test-email.js your-real-email@example.com');
    process.exit(1);
  }
  if (!process.env.RESEND_API_KEY) {
    console.error('RESEND_API_KEY is not set in your .env file.');
    process.exit(1);
  }

  console.log(`Sending a test email to ${to} ...`);

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || 'onboarding@resend.dev',
      to,
      subject: 'Hello World',
      html: '<p>Congrats on sending your <strong>first email</strong>!</p>'
    })
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    console.error('Failed to send:', data);
    process.exit(1);
  }

  console.log('Sent successfully! Resend response:', data);
  console.log(`Check the inbox for ${to} (and spam folder, just in case).`);
}

main();
