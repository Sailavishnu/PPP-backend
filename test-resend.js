/**
 * Quick test script for Resend email service
 * Run: node test-resend.js your-email@example.com
 */

require('dotenv').config();
const { sendMail } = require('./src/services/email');

const testEmail = process.argv[2];

if (!testEmail) {
  console.error('❌ Please provide an email address:');
  console.error('   node test-resend.js your-email@example.com');
  process.exit(1);
}

if (!process.env.RESEND_API_KEY) {
  console.error('❌ RESEND_API_KEY not found in .env file');
  console.error('📝 Get your free API key at: https://resend.com');
  console.error('   Then add to .env: RESEND_API_KEY=re_your_key_here');
  process.exit(1);
}

console.log('🧪 Testing Resend email service...\n');
console.log(`📧 Sending test email to: ${testEmail}`);
console.log(`📤 From: ${process.env.RESEND_FROM || 'PPP <onboarding@resend.dev>'}\n`);

(async () => {
  try {
    const result = await sendMail({
      to: testEmail,
      subject: '🎉 PPP Email Test - Resend Integration',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">✅ Email Test Successful!</h1>
          </div>
          <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
            <p style="font-size: 16px; color: #333;">
              Congratulations! Your Resend email integration is working perfectly.
            </p>
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #667eea; margin-top: 0;">✨ What's Working:</h3>
              <ul style="color: #666;">
                <li>✅ Resend API connection</li>
                <li>✅ Email delivery</li>
                <li>✅ HTML templates</li>
                <li>✅ Production ready!</li>
              </ul>
            </div>
            <p style="color: #666; font-size: 14px;">
              <strong>Next steps:</strong>
            </p>
            <ol style="color: #666; font-size: 14px;">
              <li>Test registration flow on your app</li>
              <li>Test password reset with OTP</li>
              <li>Deploy to production! 🚀</li>
            </ol>
            <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
            <p style="color: #999; font-size: 12px; text-align: center;">
              Sent via Resend • PPP Placement Prep Platform
            </p>
          </div>
        </div>
      `,
    });

    console.log('✅ SUCCESS! Email sent successfully!');
    console.log(`📬 Message ID: ${result.messageId}`);
    console.log(`\n🎉 Check your inbox at: ${testEmail}`);
    console.log('💡 Tip: Check spam folder if you don\'t see it immediately\n');
    
  } catch (error) {
    console.error('❌ FAILED! Email could not be sent');
    console.error(`Error: ${error.message}\n`);
    
    if (error.message.includes('API key')) {
      console.error('🔑 Check your RESEND_API_KEY in .env file');
      console.error('   Make sure it starts with: re_\n');
    }
    
    process.exit(1);
  }
})();
