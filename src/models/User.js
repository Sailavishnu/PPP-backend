const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const userSchema = new mongoose.Schema({
  name:            { type: String, required: true, trim: true },
  email:           { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone:           { type: String, trim: true, sparse: true },   // 10-digit, optional, used for notifications
  
  // OAuth fields
  googleId:        { type: String, select: false },
  isGoogleUser:    { type: Boolean, default: false },
  
  // Email/Password auth fields
  password:        { type: String, select: false },
  emailVerificationOTP:     { type: String, select: false },
  emailVerificationExpires: { type: Date, select: false },
  lastOTPSentAt:            { type: Date, select: false },
  passwordResetOTP:         { type: String, select: false },
  passwordResetExpires:     { type: Date, select: false },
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
  accountStatus:        { type: String, enum: ['active', 'suspended'], default: 'active' },
  adminNotes:           { type: String, default: '', maxlength: 2000 },
  lastLoginAt:          { type: Date },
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
  completedRoadmapTopics:[{ type: String }],
  streak:                { type: Number, default: 0 },
  lastActiveDate:        { type: Date },
  streakFreezeAvailable: { type: Number, default: 1 },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  theme: { type: String, enum: ['light', 'dark'], default: 'light' },

  // ── Community / mentor flags ──────────────────────────────────────────
  isSenior:     { type: Boolean, default: false },  // self-declared graduate / professional
  isVerified:   { type: Boolean, default: false },  // admin-flipped trust badge (future)
  company:      { type: String, trim: true },       // current employer (seniors)
  jobRole:      { type: String, trim: true },       // 'SDE-1', 'Systems Engineer', etc.
  gradYear:     { type: Number },                   // year actually graduated (seniors)
  bio:          { type: String, maxlength: 280 },
  xp:           { type: Number, default: 0 },

  // ── Block list ────────────────────────────────────────────────────────
  blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

userSchema.index({ isSenior: 1, xp: -1 });
userSchema.index({ company: 1 });

// Hash password before saving (only if modified)
userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Compare password for login
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

// Generate email verification token (deprecated - using OTP now)
userSchema.methods.createEmailVerificationToken = function () {
  const token = crypto.randomBytes(32).toString('hex');
  this.emailVerificationToken = crypto.createHash('sha256').update(token).digest('hex');
  this.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
  return token;
};

// Generate 6-digit OTP for email verification
userSchema.methods.createEmailVerificationOTP = function () {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.emailVerificationOTP = crypto.createHash('sha256').update(otp).digest('hex');
  this.emailVerificationExpires = Date.now() + 3 * 60 * 1000; // 3 minutes
  this.lastOTPSentAt = Date.now();
  return otp;
};

// Generate 6-digit OTP for password reset
userSchema.methods.createPasswordResetOTP = function () {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.passwordResetOTP = crypto.createHash('sha256').update(otp).digest('hex');
  this.passwordResetExpires = Date.now() + 3 * 60 * 1000; // 3 minutes
  return otp;
};

// Safe public projection (no password, no tokens)
userSchema.methods.toPublic = function () {
  return {
    id:                 this._id,
    name:               this.name,
    email:              this.email,
    phone:              this.phone,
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
    accountStatus:      this.accountStatus,
    onboardingComplete: this.onboardingComplete,
    diagnosticComplete: this.diagnosticComplete,
    currentStage:       this.currentStage,
    completedRoadmapTopics: this.completedRoadmapTopics,
    streak:             this.streak,
    skillVector:        this.skillVector,
    role:               this.role,
    theme:              this.theme,
    isSenior:           this.isSenior,
    isVerified:         this.isVerified,
    company:            this.company,
    jobRole:            this.jobRole,
    gradYear:           this.gradYear,
    bio:                this.bio,
    xp:                 this.xp,
    blockedUsers:       this.blockedUsers,
  };
};

// Lighter projection for the Members tab — no email, no skill vector, no blockedUsers
userSchema.methods.toCard = function () {
  return {
    id:         this._id,
    name:       this.name,
    college:    this.college,
    branch:     this.branch,
    isSenior:   this.isSenior,
    isVerified: this.isVerified,
    company:    this.company,
    jobRole:    this.jobRole,
    gradYear:   this.gradYear,
    bio:        this.bio,
    xp:         this.xp,
  };
};

module.exports = mongoose.model('User', userSchema);
