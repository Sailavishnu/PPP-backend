require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');

const emailsToDelete = [
  'vavval006@gmail.com',
  'naaivaal007@gmail.com',
  'praveenbala2006@gmail.com'
];

async function deleteUsers() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    for (const email of emailsToDelete) {
      const result = await User.deleteOne({ email });
      if (result.deletedCount > 0) {
        console.log(`✅ Deleted user: ${email}`);
      } else {
        console.log(`⚠️  User not found: ${email}`);
      }
    }

    console.log('\n✅ Cleanup complete');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
}

deleteUsers();
