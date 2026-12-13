const crypto  = require('crypto');
const jwt     = require('jsonwebtoken');
const User    = require('../models/User');
const { sendWelcomeEmail } = require('../services/mailer');
const { buildEmailVerificationOTPEmail, buildPasswordResetOTPEmail } = require('../services/emailTemplates');
const { sendMail } = require('../services/email');
const { OAuth2Client } = require('google-auth-library');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

const isProd = process.env.NODE_ENV === 'production';
const appUrl = process.env.CLIENT_URL || 'http://localhost:5173';

function setAuthCookie(res, token) {
  res.cookie('ppp_token', token, {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function clearAuthCookie(res) {
  res.clearCookie('ppp_token', {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
  });
}

// ─── GET /api/auth/me (protected) ────────────────────────────────────────────
exports.getMe = async (req, res) => {
  return res.json({ user: req.user.toPublic() });
};

// ─── POST /api/auth/google ────────────────────────────────────────────────────
// Accept either an ID token (credential) or an access_token from useGoogleLogin
// Response includes needsProfile:true when it's a brand-new Google user
exports.googleAuth = async (req, res) => {
  try {
    const { credential, access_token } = req.body;
    if (!credential && !access_token)
      return res.status(400).json({ message: 'Google credential or access_token is required.' });

    let googleId, email, name, email_verified;

    if (credential) {
      // ID token path (for future use with one-tap / renderButton)
      const ticket = await googleClient.verifyIdToken({
        idToken:  credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      ({ sub: googleId, email, name, email_verified } = payload);
    } else {
      // Access token path — fetch userinfo from Google
      const resp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${access_token}` },
      });
      if (!resp.ok)
        return res.status(401).json({ message: 'Invalid Google access token.' });
      const info = await resp.json();
      googleId       = info.sub;
      email          = info.email;
      name           = info.name;
      email_verified = info.email_verified;
    }

    if (!email_verified)
      return res.status(400).json({ message: 'Google account email is not verified.' });

    // Check if user already exists by email
    let user = await User.findOne({ email });

    if (user) {
      if (user.accountStatus === 'suspended') {
        return res.status(403).json({ message: 'Your account is suspended.' });
      }

      user.lastLoginAt = new Date();
      user.isGoogleUser = true; // Always set to true as requested
      if (!user.googleId) user.googleId = googleId;
      await user.save({ validateBeforeSave: false });

      const token = generateToken(user._id);
      setAuthCookie(res, token);
      return res.json({ user: user.toPublic(), needsProfile: false });
    }

    // New Google user — create minimal record, profile to be filled next
    user = await User.create({
      name,
      email,
      googleId,
      isGoogleUser:   true,
      isEmailVerified: true,   // Google already verified it
      onboardingComplete: false,
    });

    const token = generateToken(user._id);
    setAuthCookie(res, token);
    // No welcome email for Google OAuth users (email already verified by Google)
    return res.status(201).json({ user: user.toPublic(), needsProfile: true });
  } catch (err) {
    console.error('googleAuth error:', err);
    return res.status(500).json({ message: 'Google sign-in failed.', error: err.message });
  }
};

// ─── PUT /api/auth/profile (protected) — self-edit after onboarding ─────────
exports.updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const FIELDS = ['name', 'college', 'branch', 'targetGradYear', 'bio', 'company', 'jobRole', 'gradYear', 'theme', 'learningLanguage', 'dailyHours'];
    for (const f of FIELDS) {
      if (req.body[f] !== undefined) user[f] = req.body[f];
    }
    if (req.body.phone !== undefined) {
      user.phone = req.body.phone ? req.body.phone.replace(/\D/g, '').slice(-10) : undefined;
    }
    await user.save();
    return res.json({ user: user.toPublic() });
  } catch (err) {
    console.error('updateProfile error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── DELETE /api/auth/delete-account (protected) ─────────────────────────────
exports.deleteAccount = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    await User.findByIdAndDelete(req.user._id);
    clearAuthCookie(res);
    return res.json({ message: 'Account deleted successfully.' });
  } catch (err) {
    console.error('deleteAccount error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── PUT /api/auth/onboarding (protected) ────────────────────────────────────
exports.saveOnboarding = async (req, res) => {
  try {
    const {
      // Google profile-completion fields
      name, college, branch, currentYear, targetGradYear,
      // Onboarding step fields
      targetCompanies, targetDate, learningLanguage, comfortLevel, skillVector, dailyHours,
    } = req.body;
    const user = await User.findById(req.user._id);

    // Profile completion (Google new users)
    if (name)           user.name           = name;
    if (college)        user.college        = college;
    if (branch)         user.branch         = branch;
    if (currentYear)    user.currentYear    = currentYear;
    if (targetGradYear) user.targetGradYear = targetGradYear;

    // Onboarding step fields
    if (targetCompanies)  user.targetCompanies  = targetCompanies;
    if (targetDate)       user.targetDate        = new Date(targetDate);
    if (learningLanguage) user.learningLanguage  = learningLanguage;
    if (comfortLevel)     user.comfortLevel      = comfortLevel;
    if (skillVector)      user.skillVector       = { ...user.skillVector, ...skillVector };
    if (dailyHours != null) user.dailyHours      = dailyHours;

    // Senior self-declare
    if (req.body.isSenior !== undefined) user.isSenior = !!req.body.isSenior;
    if (req.body.company)  user.company  = req.body.company;
    if (req.body.jobRole)  user.jobRole  = req.body.jobRole;
    if (req.body.gradYear) user.gradYear = req.body.gradYear;
    if (req.body.bio)      user.bio      = req.body.bio;

    if (req.body.phone)    user.phone    = req.body.phone.replace(/\D/g, '').slice(-10);

    user.onboardingComplete = true;
    await user.save();
    return res.json({ user: user.toPublic() });
  } catch (err) {
    console.error('saveOnboarding error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/auth/logout ───────────────────────────────────────────────────
exports.logout = async (_req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true });
};

// ─── POST /api/auth/register ─────────────────────────────────────────────────
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered.' });
    }

    const user = await User.create({
      name,
      email,
      password,
      isGoogleUser: false,
      isEmailVerified: false,
      onboardingComplete: false,
    });

    // Generate OTP
    const otp = user.createEmailVerificationOTP();
    await user.save({ validateBeforeSave: false });

    // Send OTP email
    try {
      const emailPayload = buildEmailVerificationOTPEmail({
        name: user.name,
        email: user.email,
        otp,
      });
      await sendMail(emailPayload);
    } catch (emailErr) {
      console.warn('OTP email failed:', emailErr.message);
      return res.status(500).json({ message: 'Failed to send OTP. Please try again.' });
    }

    return res.status(201).json({
      message: 'Registration successful! Please check your email for the OTP.',
      email: user.email,
      userId: user._id,
    });
  } catch (err) {
    console.error('register error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/auth/login ────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(404).json({ 
        message: 'Email not registered. Please sign up first.',
        emailNotRegistered: true 
      });
    }

    if (user.isGoogleUser && !user.password) {
      return res.status(400).json({ 
        message: 'This account uses Google Sign-In. Please use "Continue with Google" button.',
        isGoogleUser: true 
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Check email verification
    if (!user.isEmailVerified) {
      return res.status(403).json({ 
        message: 'Please verify your email first.',
        emailNotVerified: true,
        email: user.email,
      });
    }

    if (user.accountStatus === 'suspended') {
      return res.status(403).json({ message: 'Your account is suspended.' });
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user._id);
    setAuthCookie(res, token);

    return res.json({ user: user.toPublic() });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/auth/verify-otp ──────────────────────────────────────────────
exports.verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const hashedOTP = crypto.createHash('sha256').update(otp).digest('hex');

    const user = await User.findOne({
      email,
      emailVerificationOTP: hashedOTP,
      emailVerificationExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ 
        message: 'Invalid or expired OTP.',
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationOTP = undefined;
    user.emailVerificationExpires = undefined;
    await user.save({ validateBeforeSave: false });

    // Auto-login after verification
    const token = generateToken(user._id);
    setAuthCookie(res, token);

    await sendWelcomeEmail(user).catch(err =>
      console.warn('welcome email failed:', err.message)
    );

    return res.json({ 
      message: 'Email verified successfully!',
      user: user.toPublic(),
    });
  } catch (err) {
    console.error('verifyOTP error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/auth/resend-otp ──────────────────────────────────────────────
exports.resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email }).select('+lastOTPSentAt');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ message: 'Email already verified.' });
    }

    // Check 5-minute cooldown
    if (user.lastOTPSentAt) {
      const timeSinceLastOTP = Date.now() - user.lastOTPSentAt;
      const cooldown = 5 * 60 * 1000; // 5 minutes
      
      if (timeSinceLastOTP < cooldown) {
        const waitTime = Math.ceil((cooldown - timeSinceLastOTP) / 1000);
        return res.status(429).json({ 
          message: `Please wait ${Math.ceil(waitTime / 60)} minutes before requesting another OTP.`,
          waitTime,
        });
      }
    }

    // Generate new OTP
    const otp = user.createEmailVerificationOTP();
    await user.save({ validateBeforeSave: false });

    // Send OTP email
    try {
      const emailPayload = buildEmailVerificationOTPEmail({
        name: user.name,
        email: user.email,
        otp,
      });
      await sendMail(emailPayload);
    } catch (emailErr) {
      console.error('OTP email failed:', emailErr);
      return res.status(500).json({ message: 'Failed to send OTP. Please try again.' });
    }

    return res.json({ 
      message: 'New OTP sent to your email.',
    });
  } catch (err) {
    console.error('resendOTP error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/auth/forgot-password ──────────────────────────────────────────
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ 
        message: 'No account found with this email. Please sign up first.',
        userNotFound: true,
      });
    }

    if (user.isGoogleUser && !user.password) {
      return res.status(400).json({ 
        message: 'This account uses Google Sign-In and has no password. Please use "Continue with Google" to login.',
        isGoogleUser: true,
      });
    }

    const otp = user.createPasswordResetOTP();
    await user.save({ validateBeforeSave: false });

    // Send OTP email
    try {
      const emailPayload = buildPasswordResetOTPEmail({
        name: user.name,
        email: user.email,
        otp,
      });
      await sendMail(emailPayload);
    } catch (emailErr) {
      console.error('OTP email failed:', emailErr);
      return res.status(500).json({ message: 'Failed to send OTP email. Please try again.' });
    }

    return res.json({ 
      message: 'Password reset OTP sent to your email. It will expire in 10 minutes.',
      email: user.email,
    });
  } catch (err) {
    console.error('forgotPassword error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/auth/reset-password ───────────────────────────────────────────
exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const hashedOTP = crypto.createHash('sha256').update(otp).digest('hex');

    const user = await User.findOne({
      email,
      passwordResetOTP: hashedOTP,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ 
        message: 'Invalid or expired OTP.',
      });
    }

    user.password = newPassword;
    user.passwordResetOTP = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    return res.json({ 
      message: 'Password reset successful! You can now log in.',
    });
  } catch (err) {
    console.error('resetPassword error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
