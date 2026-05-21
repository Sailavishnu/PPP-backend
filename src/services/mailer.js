const { sendMail } = require('./email');
const { buildWelcomeEmail, buildPasswordResetEmail } = require('./emailTemplates');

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

module.exports = {
  sendWelcomeEmail,
  sendPasswordResetEmail,
  buildWelcomeEmail,
  buildPasswordResetEmail,
};
