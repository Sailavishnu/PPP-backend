const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name:            { type: String, required: true, trim: true },
  email:           { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:        { type: String, minlength: 8, select: false },  // optional for Google users
  googleId:        { type: String, select: false },
  isGoogleUser:    { type: Boolean, default: false },
  college:         { type: String, trim: true },
  branch:          { type: String },
  currentYear:     { type: String },          // '1st','2nd','3rd','Final'
  targetGradYear:  { type: Number },
  targetCompanies: [{ type: String }],
  targetDate:      { type: Date },
  learningLanguage:{ type: String, default: 'English' },
  comfortLevel:    { type: String, enum: ['beginner','basic','intermediate','advanced'] },
  dailyHours:      { type: Number, default: 2 },

  // Auth state
  isEmailVerified:      { type: Boolean, default: false },
  emailVerifyToken:     { type: String, select: false },
  emailVerifyExpires:   { type: Date,   select: false },
  passwordResetToken:   { type: String, select: false },
  passwordResetExpires: { type: Date,   select: false },
  onboardingComplete:   { type: Boolean, default: false },
  diagnosticComplete:   { type: Boolean, default: false },

  // Progress
  skillVector: {
    dsa:           { type: Number, default: 0.5 },
    aptitude:      { type: Number, default: 0.5 },
    coreCS:        { type: Number, default: 0.5 },
    oops:          { type: Number, default: 0.5 },
    communication: { type: Number, default: 0.5 },
  },
  currentStage:          { type: Number, default: 1 },
  streak:                { type: Number, default: 0 },
  lastActiveDate:        { type: Date },
  streakFreezeAvailable: { type: Number, default: 1 },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
}, { timestamps: true });

// Hash password before save — only when modified and present
userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Safe public projection (no password, no tokens)
userSchema.methods.toPublic = function () {
  return {
    id:                 this._id,
    name:               this.name,
    email:              this.email,
    college:            this.college,
    branch:             this.branch,
    currentYear:        this.currentYear,
    targetGradYear:     this.targetGradYear,
    targetCompanies:    this.targetCompanies,
    learningLanguage:   this.learningLanguage,
    comfortLevel:       this.comfortLevel,
    dailyHours:         this.dailyHours,
    targetDate:         this.targetDate,
    isEmailVerified:    this.isEmailVerified,
    isGoogleUser:       this.isGoogleUser,
    onboardingComplete: this.onboardingComplete,
    diagnosticComplete: this.diagnosticComplete,
    currentStage:       this.currentStage,
    streak:             this.streak,
    skillVector:        this.skillVector,
    role:               this.role,
  };
};

module.exports = mongoose.model('User', userSchema);
