const mongoose = require('mongoose');

const interviewExperienceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  company: { type: String, trim: true, required: true },
  role: { type: String, trim: true, required: true },
  experienceText: { type: String, required: true },
  tags: [{ type: String }],
}, {
  timestamps: true,
  collection: 'interview_experiences',
});

interviewExperienceSchema.index({ createdAt: -1 });
interviewExperienceSchema.index({ company: 1, createdAt: -1 });
interviewExperienceSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('InterviewExperience', interviewExperienceSchema);
