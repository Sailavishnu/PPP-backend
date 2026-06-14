const crypto  = require('crypto');
const jwt     = require('jsonwebtoken');
const User    = require('../models/User');
const { sendWelcomeEmail, sendPasswordResetEmail } = require('../services/mailer');
const { OAuth2Client } = require('google-auth-library');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

const isProd = process.env.NODE_ENV === 'production';
const skipEmailVerify = process.env.SKIP_EMAIL_VERIFY === 'true' || !isProd;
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

// ─── POST /api/auth/signup ────────────────────────────────────────────────────
exports.signup = async (req, res) => {
  try {
    const { name, email, phone, password, college, branch, currentYear, targetGradYear } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: 'Name, email and password are required.' });

    if (await User.findOne({ email }))
      return res.status(400).json({ message: 'Email already registered. Try logging in.' });

    // Normalize phone to bare 10 digits.
    const cleanPhone = phone ? phone.replace(/\D/g, '').slice(-10) : undefined;

    // Skip email verification for local dev — mark verified immediately
    const user = await User.create({
      name, email, phone: cleanPhone, password,
      college, branch, currentYear, targetGradYear,
      isEmailVerified: skipEmailVerify,
    });

    if (!skipEmailVerify) {
      user.emailVerifyToken = crypto.randomBytes(24).toString('hex');
      user.emailVerifyExpires = Date.now() + 24 * 60 * 60 * 1000;
      await user.save({ validateBeforeSave: false });
      sendWelcomeEmail(user).catch(err =>
        console.warn('welcome email failed:', err.message)
      );
      return res.status(201).json({ message: 'Please verify your email to continue.' });
    }

    const token = generateToken(user._id);
    setAuthCookie(res, token);
    sendWelcomeEmail(user).catch(err =>
      console.warn('welcome email failed:', err.message)
    );
    return res.status(201).json({ user: user.toPublic() });
  } catch (err) {
    console.error('signup error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: 'Email and password are required.' });

    // Must explicitly select password (it is select:false in schema)
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ message: 'Email or password incorrect.' });

    if (!user.isEmailVerified)
      return res.status(403).json({
        message: 'Please verify your email first.',
        code: 'UNVERIFIED',
      });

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

// ─── GET /api/auth/me (protected) ────────────────────────────────────────────
exports.getMe = async (req, res) => {
  return res.json({ user: req.user.toPublic() });
};

// ─── POST /api/auth/forgot-password ──────────────────────────────────────────
exports.forgotPassword = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    // Don't reveal whether email exists
    if (!user)
      return res.json({ message: 'If that email is registered, a reset link has been sent.' });

    const rawToken    = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.passwordResetToken   = hashedToken;
    user.passwordResetExpires = Date.now() + 60 * 60 * 1000; // 1 hour
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${appUrl}/reset-password/${rawToken}`;
    await sendPasswordResetEmail(user, resetUrl);
    console.log(`📨 Password reset email queued for ${user.email}`);

    return res.json({ message: 'If that email is registered, a reset link has been sent.' });
  } catch (err) {
    console.error('forgotPassword error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

// ─── POST /api/auth/reset-password/:token ────────────────────────────────────
exports.resetPassword = async (req, res) => {
  try {
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user = await User.findOne({
      passwordResetToken:   hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    }).select('+password');

    if (!user)
      return res.status(400).json({ message: 'Reset link expired or invalid.' });

    const { password } = req.body;
    if (!password || password.length < 8)
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });

    user.password             = password;  // pre-save hook hashes it
    user.passwordResetToken   = undefined;
    user.passwordResetExpires = undefined;
    user.lastLoginAt          = new Date();
    await user.save();

    const token = generateToken(user._id);
    setAuthCookie(res, token);
    return res.json({ message: 'Password reset successful.', user: user.toPublic() });
  } catch (err) {
    console.error('resetPassword error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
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
      // Email exists but registered with password — block mixing auth methods
      if (!user.isGoogleUser)
        return res.status(400).json({
          message: 'This email is registered with password. Please log in with email & password.',
          code: 'USE_PASSWORD',
        });

      // Existing Google user — direct login
      if (user.accountStatus === 'suspended') {
        return res.status(403).json({ message: 'Your account is suspended.' });
      }

      user.lastLoginAt = new Date();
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
    sendWelcomeEmail(user).catch(err =>
      console.warn('welcome email failed:', err.message)
    );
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

// ─── PUT /api/auth/change-password (protected) ────────────────────────────────
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    if (!user.isGoogleUser && !(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ message: 'Current password incorrect.' });
    }
    user.password = newPassword;
    await user.save();
    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('changePassword error:', err);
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
