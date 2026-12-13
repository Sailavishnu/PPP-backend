require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');
const { sendMail } = require('./src/services/email');
const fs = require('fs');

async function exportAndEmail() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Fetch all users
    const users = await User.find({}, 'name email').lean();
    console.log(`📊 Found ${users.length} users\n`);

    // Export to CSV
    const csvContent = 'Name,Email\n' + users.map(u => `"${u.name}","${u.email}"`).join('\n');
    fs.writeFileSync('./docs/users_export.csv', csvContent);
    console.log('✅ Exported users to docs/users_export.csv\n');

    // Send maintenance email to all users
    console.log('📧 Sending maintenance emails...\n');
    
    let sent = 0;
    let failed = 0;

    for (const user of users) {
      try {
        await sendMail({
          to: user.email,
          subject: 'Placement Prep Platform (PPP) – Under Maintenance',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;">
                <h1 style="color: white; margin: 0; font-size: 24px;">Placement Prep Platform (PPP)</h1>
              </div>
              
              <div style="background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px;">
                <p style="font-size: 16px; color: #374151; line-height: 1.6;">Hi there,</p>
                
                <p style="font-size: 16px; color: #374151; line-height: 1.6;">
                  The <strong>Placement Prep Platform (PPP)</strong> is currently undergoing scheduled maintenance to fix a few bugs and improve performance.
                </p>
                
                <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
                  <p style="margin: 0; color: #92400e; font-size: 14px;">
                    ⚠️ <strong>Sorry for the inconvenience!</strong> We will send you an update as soon as everything is back online.
                  </p>
                </div>
                
                <p style="font-size: 16px; color: #374151; line-height: 1.6;">
                  Thank you for your patience and continued support!
                </p>
                
                <p style="font-size: 16px; color: #374151; line-height: 1.6; margin-top: 30px;">
                  Best,<br>
                  <strong>Placement Prep (PPP) Team</strong>
                </p>
              </div>
              
              <div style="text-align: center; padding: 20px; color: #9ca3af; font-size: 12px;">
                <p>© ${new Date().getFullYear()} Placement Prep Platform. All rights reserved.</p>
              </div>
            </div>
          `,
        });
        
        sent++;
        console.log(`✅ ${sent}/${users.length} - Sent to ${user.email}`);
        
        // Rate limiting - wait 100ms between emails
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (err) {
        failed++;
        console.error(`❌ Failed to send to ${user.email}:`, err.message);
      }
    }

    console.log('\n📊 Summary:');
    console.log(`   Total users: ${users.length}`);
    console.log(`   ✅ Sent: ${sent}`);
    console.log(`   ❌ Failed: ${failed}`);
    
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
}

exportAndEmail();
