/**
 * Middleware to ensure the authenticated user has verified their email.
 * Should be used AFTER the auth middleware.
 * 
 * Note: This is optional and not currently used on any routes.
 * Email verification is already enforced at login time in authController.
 * This middleware exists for future use if you want to add verification
 * checks on specific protected routes.
 */
module.exports = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  // OAuth users (Google) are automatically verified
  if (req.user.isGoogleUser && req.user.isEmailVerified) {
    return next();
  }

  // Email/password users must have verified their email
  if (!req.user.isEmailVerified) {
    return res.status(403).json({ 
      message: 'Email verification required. Please check your inbox for the verification link.',
      emailNotVerified: true,
      email: req.user.email,
    });
  }

  next();
};
