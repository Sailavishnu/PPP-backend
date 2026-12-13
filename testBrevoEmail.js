require('dotenv').config();
const { sendMail } = require('./src/services/email');

async function testEmail() {
  try {
    console.log('🧪 Testing Brevo email service...\n');
    
    const result = await sendMail({
      to: 'sailavishnu29@gmail.com', // Your email for testing
      subject: '✅ PPP Test Email - Brevo Working!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #4F46E5;">🎉 Brevo Email Service is Working!</h1>
          <p>Hey there!</p>
          <p>This is a test email from your <strong>Placement Prep Platform (PPP)</strong> backend.</p>
          
          <div style="background: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">✅ What's Working:</h3>
            <ul>
              <li>Brevo SMTP connection</li>
              <li>Email delivery</li>
              <li>HTML formatting</li>
            </ul>
          </div>
          
          <p>You can now use this for:</p>
          <ul>
            <li>📧 Email verification</li>
            <li>🔑 Password reset OTPs</li>
            <li>👋 Welcome emails</li>
            <li>📢 Notifications</li>
          </ul>
          
          <p style="color: #6B7280; font-size: 14px; margin-top: 30px;">
            Sent from PPP Backend - ${new Date().toLocaleString()}
          </p>
        </div>
      `,
    });

    console.log('✅ Email sent successfully!');
    console.log('Message ID:', result.messageId);
    console.log('\n📬 Check your inbox: sailavishnu29@gmail.com');
    process.exit(0);
  } catch (err) {
    console.error('❌ Email test failed:', err.message);
    console.error('\nTroubleshooting:');
    console.error('1. Check SMTP credentials in .env');
    console.error('2. Verify Brevo API key is active');
    console.error('3. Check sender email is verified in Brevo');
    process.exit(1);
  }
}

testEmail();
