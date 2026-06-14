const nodemailer = require('nodemailer');

let cachedTransporter = null;

function buildTransport() {
  if (cachedTransporter) return cachedTransporter;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error('SMTP is not configured');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

async function sendMail({ to, subject, text, html, replyTo }) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const transporter = buildTransport();
  cachedTransporter = transporter;
  const info = await transporter.sendMail({
    from,
    to,
    subject,
    text,
    html,
    replyTo: replyTo || undefined,
  });
  console.log(`📧 Email sent to ${to}: ${info.messageId || 'no message id'}`);
  return info;
}

async function verifySMTP() {
  try {
    const transporter = buildTransport();
    await transporter.verify();
    console.log('✅ SMTP Transporter verified successfully');
  } catch (err) {
    console.warn('⚠️ SMTP Transporter verification warning on startup:', err.message);
  }
}

module.exports = { sendMail, verifySMTP };
