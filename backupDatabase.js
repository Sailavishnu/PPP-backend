require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// Import all models
const User = require('./src/models/User');
const TestResult = require('./src/models/TestResult');
const Review = require('./src/models/Review');
const Conversation = require('./src/models/Conversation');
const Message = require('./src/models/Message');
const Notification = require('./src/models/Notification');
const SupportTicket = require('./src/models/SupportTicket');
const InterviewExperience = require('./src/models/InterviewExperience');
const QuickTip = require('./src/models/QuickTip');
const AdminSetting = require('./src/models/AdminSetting');
const AdminHistory = require('./src/models/AdminHistory');
const AdminNotification = require('./src/models/AdminNotification');

const collections = [
  { name: 'users', model: User },
  { name: 'testresults', model: TestResult },
  { name: 'reviews', model: Review },
  { name: 'conversations', model: Conversation },
  { name: 'messages', model: Message },
  { name: 'notifications', model: Notification },
  { name: 'supporttickets', model: SupportTicket },
  { name: 'interviewexperiences', model: InterviewExperience },
  { name: 'quicktips', model: QuickTip },
  { name: 'adminsettings', model: AdminSetting },
  { name: 'adminhistories', model: AdminHistory },
  { name: 'adminnotifications', model: AdminNotification },
];

async function backupDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Create backup directory
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(__dirname, 'backups', `backup_${timestamp}`);
    
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    console.log(`📂 Backup directory: ${backupDir}\n`);

    const stats = {};

    // Backup each collection
    for (const { name, model } of collections) {
      try {
        const data = await model.find({}).lean();
        const filePath = path.join(backupDir, `${name}.json`);
        
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
        stats[name] = data.length;
        
        console.log(`✅ ${name.padEnd(25)} - ${data.length} documents`);
      } catch (err) {
        console.error(`❌ ${name.padEnd(25)} - Error: ${err.message}`);
        stats[name] = 'ERROR';
      }
    }

    // Create summary file
    const summary = {
      timestamp,
      database: process.env.MONGO_URI.split('/').pop().split('?')[0],
      collections: stats,
      total: Object.values(stats).reduce((sum, count) => sum + (typeof count === 'number' ? count : 0), 0),
    };

    fs.writeFileSync(
      path.join(backupDir, '_backup_summary.json'),
      JSON.stringify(summary, null, 2)
    );

    console.log('\n📊 Backup Summary:');
    console.log(`   Total documents: ${summary.total}`);
    console.log(`   Location: ${backupDir}`);
    console.log('\n✅ Backup completed successfully!');

    process.exit(0);
  } catch (err) {
    console.error('❌ Backup failed:', err);
    process.exit(1);
  }
}

backupDatabase();
