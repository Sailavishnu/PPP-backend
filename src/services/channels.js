const Conversation = require('../models/Conversation');

// Group channels we always provide. Slug is the canonical id; the user picks
// companies during onboarding and is added to the matching channel(s).
const SEED_CHANNELS = [
  { slug: 'tcs',       name: 'tcs-prep',       company: 'tcs' },
  { slug: 'infosys',   name: 'infosys-prep',   company: 'infosys' },
  { slug: 'wipro',     name: 'wipro-prep',     company: 'wipro' },
  { slug: 'google',    name: 'google-prep',    company: 'google' },
  { slug: 'amazon',    name: 'amazon-prep',    company: 'amazon' },
  { slug: 'microsoft', name: 'microsoft-prep', company: 'microsoft' },
];

// Idempotent — safe to call on every server start.
async function ensureSeedChannels() {
  for (const c of SEED_CHANNELS) {
    await Conversation.updateOne(
      { type: 'group', company: c.company },
      { $setOnInsert: { type: 'group', name: c.name, company: c.company, participants: [] } },
      { upsert: true },
    );
  }
}

// Add the user to every channel that matches one of their target companies.
// Removes them from channels for companies they no longer target.
async function syncUserChannels(user) {
  const targets = (user.targetCompanies || []).map(c => String(c).toLowerCase().trim());

  // Add
  if (targets.length) {
    await Conversation.updateMany(
      { type: 'group', company: { $in: targets } },
      { $addToSet: { participants: user._id } },
    );
  }

  // Remove from channels NOT in the target list
  await Conversation.updateMany(
    { type: 'group', participants: user._id, company: { $nin: targets } },
    { $pull: { participants: user._id } },
  );
}

module.exports = { ensureSeedChannels, syncUserChannels, SEED_CHANNELS };
