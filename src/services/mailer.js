const { sendMail } = require('./email');
const { buildWelcomeEmail, buildPasswordResetEmail, buildSupportReplyEmail, buildPlatformNotificationEmail } = require('./emailTemplates');

async function sendWelcomeEmail(user) {
  if (!user?.email) return;
  const loginUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/login`;
  const payload = buildWelcomeEmail({
    name: user.name,
    email: user.email,
    loginUrl,
  });
  await sendMail(payload);
}

async function sendPasswordResetEmail(user, resetUrl) {
  if (!user?.email || !resetUrl) return;
  const payload = buildPasswordResetEmail({
    name: user.name,
    email: user.email,
    resetUrl,
  });
  await sendMail(payload);
}

async function sendSupportReplyEmail({ name, email, requestTitle, responseMessage }) {
  if (!email || !requestTitle || !responseMessage) return;
  const payload = buildSupportReplyEmail({
    name,
    email,
    requestTitle,
    responseMessage,
  });
  await sendMail(payload);
}

async function sendPlatformNotificationEmail({ to, title, subject, message, platformName, footerText, replyTo }) {
  const payload = buildPlatformNotificationEmail({
    title,
    subject,
    message,
    platformName,
    footerText,
  });
  payload.to = to;
  await sendMail({ ...payload, replyTo });
}

module.exports = {
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendSupportReplyEmail,
  sendPlatformNotificationEmail,
  buildWelcomeEmail,
  buildPasswordResetEmail,
  buildSupportReplyEmail,
  buildPlatformNotificationEmail,
};
