// Sends confirmation emails via Resend's REST API (https://resend.com)
// instead of raw SMTP. This matters specifically on Render's free tier,
// which blocks all outbound SMTP traffic (ports 25/465/587) to prevent
// spam abuse — Resend's API goes over plain HTTPS (port 443), which isn't
// blocked, and Node 18+'s built-in `fetch` can call it with no extra
// dependency.
//
// Setup:
//   1. Sign up free at https://resend.com (3,000 emails/month, 100/day,
//      permanent free tier, no credit card needed)
//   2. Create an API key: dashboard -> API Keys -> Create API Key
//   3. Put it in .env as RESEND_API_KEY
//   4. For EMAIL_FROM: either verify your own domain (dashboard -> Domains)
//      and use an address on it, or for quick testing use Resend's shared
//      sandbox address: onboarding@resend.dev

const { formatDateLong } = require('./dateUtils');

function isConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

async function sendConfirmationEmail(formData, requestedDocsText, pdfAttachment) {
  const recipient = formData.emailAddress;
  if (!recipient) return;

  if (!isConfigured()) {
    throw new Error('Email is not configured (.env is missing RESEND_API_KEY).');
  }

  const subject = 'Appointment Confirmation - SRAU Registrar';
  const formattedAppointmentDate = formatDateLong(formData.appointmentDate);

  const htmlBody = `
    <p>Good day,</p>
    <p>Thank you for scheduling an appointment with the Student Records and Admission Unit – Registrar.</p>
    <p>Your appointment has been successfully recorded.</p>
    <p><b>Appointment Details:</b><br>
    Date: ${formattedAppointmentDate}<br>
    Time: ${formData.appointmentSlot}<br>
    Queue Number: ${formData.queueNumber}<br>
    Verification Code: ${formData.verificationCode}<br>
    Client Category: ${formData.clientCategory || ''}</p>
    <p><b>Requested Documents:</b><br>
    ${requestedDocsText}</p>
    <p>Please arrive on time. Kindly bring ballpen, all necessary supporting documents and a valid identification card.</p>
    <p style="color:red; margin:0;">
    <b>IMPORTANT NOTICE:</b><br>
    Failure to appear on your scheduled appointment date and time shall automatically forfeit your appointment slot.
    Clients who fail to attend their appointment are required to book a new appointment schedule through the appointment system.
    </p>
    <p>Your gate pass slip is attached to this email. Present it upon arrival.</p>
    <p>Thank you!</p>
    <br>
    <p><em>This is a system-generated confirmation. No reply is required.</em></p>
    <br>
    <p><b>Student Records and Admission Unit – Registrar</b><br>
    Rizal Technological University</p>
  `;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || 'onboarding@resend.dev',
      to: recipient,
      subject,
      html: htmlBody,
      attachments: [
        {
          filename: pdfAttachment.filename,
          content: pdfAttachment.buffer.toString('base64')
        }
      ]
    })
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `Resend API request failed with status ${res.status}`);
  }
}

// Called once at server startup so a missing/wrong API key shows up in the
// terminal immediately, instead of only when the first real booking is submitted.
async function verifyEmailConfig() {
  if (!isConfigured()) {
    console.warn(
      '[email] Resend is not configured yet (.env is missing RESEND_API_KEY). ' +
        'Confirmation emails will be skipped until this is set.'
    );
    return false;
  }
  console.log('[email] RESEND_API_KEY found — confirmation emails will be attempted for each booking.');
  return true;
}

module.exports = { sendConfirmationEmail, verifyEmailConfig, isConfigured };
