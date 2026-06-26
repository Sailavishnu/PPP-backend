require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/models/User');

async function migrate() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');

    const result = await User.updateMany(
      { isGoogleUser: { $ne: true } },
      { $set: { accountStatus: 'suspended' } }
    );
    console.log(`Suspended ${result.modifiedCount} legacy users.`);
    
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

migrate();
