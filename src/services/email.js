const axios = require('axios');

const fromEmail = process.env.SENDER_EMAIL || 'sailavishnu29@gmail.com';
const fromName = process.env.SENDER_NAME || 'PPP';
const apiKey = process.env.BREVO_API_KEY;

console.log('✅ Brevo email service initialized successfully');
console.log(`📧 Sending from: ${fromName} <${fromEmail}>`);

/**
 * Send email using Brevo REST API
 * @param {Object} payload - Email payload
 * @param {string} payload.to - Recipient email
 * @param {string} payload.subject - Email subject
 * @param {string} payload.html - HTML content
 * @returns {Promise<void>}
 */
async function sendMail({ to, subject, html }) {
  if (!apiKey) {
    console.error('❌ BREVO_API_KEY is not configured in environment variables');
    throw new Error('Email service not configured. Please contact support.');
  }

  try {
    const response = await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        sender: { name: fromName, email: fromEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      },
      {
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
        },
      }
    );
    
    console.log('✅ Email sent successfully:', { to, subject, messageId: response.data.messageId });
    return response.data;
  } catch (err) {
    console.error('❌ Brevo API error:', err.response?.data || err.message);
    throw new Error(`Email send failed: ${err.response?.data?.message || err.message}`);
  }
}

async function verifySMTP() {
  try {
    if (!process.env.BREVO_API_KEY) {
      throw new Error('BREVO_API_KEY not configured');
    }
    console.log('✅ Brevo API key configured');
  } catch (err) {
    console.warn('⚠️ Brevo API verification warning:', err.message);
  }
}

module.exports = { sendMail, verifySMTP };
