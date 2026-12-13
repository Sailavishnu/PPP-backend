require('dotenv').config();
const mongoose = require('mongoose');
const readline = require('readline');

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
  { name: 'Users', model: User },
  { name: 'TestResults', model: TestResult },
  { name: 'Reviews', model: Review },
  { name: 'Conversations', model: Conversation },
  { name: 'Messages', model: Message },
  { name: 'Notifications', model: Notification },
  { name: 'SupportTickets', model: SupportTicket },
  { name: 'InterviewExperiences', model: InterviewExperience },
  { name: 'QuickTips', model: QuickTip },
  { name: 'AdminSettings', model: AdminSetting },
  { name: 'AdminHistories', model: AdminHistory },
  { name: 'AdminNotifications', model: AdminNotification },
];

function askConfirmation(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'yes');
    });
  });
}

async function clearDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Show current counts
    console.log('📊 Current database state:');
    for (const { name, model } of collections) {
      const count = await model.countDocuments();
      console.log(`   ${name.padEnd(25)} - ${count} documents`);
    }

    console.log('\n⚠️  WARNING: This will DELETE ALL DATA from the database!');
    console.log('⚠️  Make sure you have a backup before proceeding.\n');

    const confirmed = await askConfirmation('Type "yes" to confirm deletion: ');

    if (!confirmed) {
      console.log('\n❌ Deletion cancelled');
      process.exit(0);
    }

    console.log('\n🗑️  Deleting all data...\n');

    const results = {};

    for (const { name, model } of collections) {
      try {
        const result = await model.deleteMany({});
        results[name] = result.deletedCount;
        console.log(`✅ ${name.padEnd(25)} - Deleted ${result.deletedCount} documents`);
      } catch (err) {
        console.error(`❌ ${name.padEnd(25)} - Error: ${err.message}`);
        results[name] = 'ERROR';
      }
    }

    const totalDeleted = Object.values(results).reduce(
      (sum, count) => sum + (typeof count === 'number' ? count : 0),
      0
    );

    console.log('\n📊 Deletion Summary:');
    console.log(`   Total deleted: ${totalDeleted} documents`);
    console.log('\n✅ Database cleared successfully!');

    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
}

clearDatabase();
