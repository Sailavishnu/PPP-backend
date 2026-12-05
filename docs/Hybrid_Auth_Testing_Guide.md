# Hybrid Authentication System - Testing Guide

## Overview
This document outlines testing procedures for the newly implemented hybrid authentication system that supports both Google OAuth and Email/Password authentication.

---

## ✅ **Implementation Summary**

### Backend Changes
1. ✅ User model updated with password, email verification, and OTP fields
2. ✅ Password hashing with bcrypt pre-save hook
3. ✅ Email verification token generation (32-byte hex, 24hr expiry)
4. ✅ Password reset OTP generation (6-digit, 10min expiry)
5. ✅ 5 new auth controller methods (register, login, verifyEmail, forgotPassword, resetPassword)
6. ✅ 5 new validation schemas with password strength requirements
7. ✅ 3 professional email templates (verification, OTP, confirmation)
8. ✅ 5 new API routes with validation middleware

### Frontend Changes
1. ✅ AuthModal component with Google/Email toggle
2. ✅ VerifyEmail page with auto-login
3. ✅ ForgotPassword page with OTP request
4. ✅ ResetPassword page with OTP validation
5. ✅ Landing page integration with modal
6. ✅ Email verification banner in AppLayout
7. ✅ 5 new auth service API functions
8. ✅ 3 new routes in App.jsx

---

## 🧪 **Testing Checklist**

### **1. Email/Password Registration Flow**

#### Test Case 1.1: Successful Registration
- [ ] Navigate to landing page
- [ ] Click "Get Started" button
- [ ] Switch to "Email" tab in modal
- [ ] Click "Create Account" link
- [ ] Fill in:
  - Name: "Test User"
  - Email: "test@example.com"
  - Password: "Test1234" (must meet requirements)
- [ ] Submit form
- [ ] Verify success message: "Registration successful! Please check your email..."
- [ ] Check email inbox for verification link
- [ ] Verify email contains branded template with 24hr expiry warning

**Expected Result:** User created, verification email sent, modal shows login form

#### Test Case 1.2: Duplicate Email
- [ ] Try to register with existing email
- [ ] Verify error: "Email already registered."

**Expected Result:** Registration blocked with clear error message

#### Test Case 1.3: Weak Password
- [ ] Try password without uppercase: "test1234"
- [ ] Try password without number: "TestTest"
- [ ] Try password too short: "Test12"

**Expected Result:** Validation error with password requirements shown

---

### **2. Email Verification Flow**

#### Test Case 2.1: Valid Token
- [ ] Open verification email
- [ ] Click "Verify Email" button
- [ ] Verify redirect to `/verify-email?token=...`
- [ ] Watch verification spinner
- [ ] Verify success state with checkmark
- [ ] Watch 5-second countdown
- [ ] Verify auto-redirect to `/onboarding/1`
- [ ] Verify user is logged in automatically

**Expected Result:** Email verified, auto-login, redirect to onboarding

#### Test Case 2.2: Expired/Invalid Token
- [ ] Use old or modified token URL
- [ ] Verify error state with helpful message
- [ ] Verify "Back to Home" and "Try Again" buttons work

**Expected Result:** Clear error with recovery options

---

### **3. Email/Password Login Flow**

#### Test Case 3.1: Successful Login (Verified User)
- [ ] Open landing page
- [ ] Click "Get Started"
- [ ] Switch to "Email" tab
- [ ] Enter email and password
- [ ] Click "Sign In"
- [ ] Verify redirect based on onboarding status

**Expected Result:** User logged in, redirected appropriately

#### Test Case 3.2: Unverified Email Login Attempt
- [ ] Register new account but don't verify
- [ ] Try to login with credentials
- [ ] Verify error: "Please verify your email before logging in..."

**Expected Result:** Login blocked with verification reminder

#### Test Case 3.3: Google User Tries Email Login
- [ ] Try to login with email of Google-only user
- [ ] Verify error: "This account uses Google Sign-In. Please use 'Continue with Google' button."

**Expected Result:** Login blocked with helpful redirect message

#### Test Case 3.4: Wrong Password
- [ ] Enter correct email, wrong password
- [ ] Verify error: "Invalid email or password"

**Expected Result:** Generic error (security best practice)

---

### **4. Password Reset Flow**

#### Test Case 4.1: Request OTP
- [ ] Navigate to `/forgot-password`
- [ ] Enter email address
- [ ] Click "Send Reset OTP"
- [ ] Verify success message
- [ ] Check email for 6-digit OTP
- [ ] Verify OTP email shows large formatted code
- [ ] Verify 10-minute expiry warning
- [ ] Verify auto-redirect to reset password page

**Expected Result:** OTP sent, email received, redirected

#### Test Case 4.2: Reset Password with Valid OTP
- [ ] On reset password page
- [ ] Enter email (should be pre-filled)
- [ ] Enter 6-digit OTP from email
- [ ] Enter new password (meet requirements)
- [ ] Confirm new password (must match)
- [ ] Click "Reset Password"
- [ ] Verify success state
- [ ] Watch 3-second countdown
- [ ] Verify redirect to landing page
- [ ] Try logging in with new password

**Expected Result:** Password updated, can login with new password

#### Test Case 4.3: Expired/Invalid OTP
- [ ] Wait 11 minutes after OTP generation
- [ ] Try to use expired OTP
- [ ] Verify error: "Invalid or expired OTP"
- [ ] Click "Resend OTP"
- [ ] Verify new OTP received

**Expected Result:** Old OTP rejected, new OTP works

#### Test Case 4.4: Password Mismatch
- [ ] Enter different passwords in new/confirm fields
- [ ] Verify error: "Passwords do not match"

**Expected Result:** Form validation prevents submission

---

### **5. Google OAuth Flow (Existing)**

#### Test Case 5.1: Google Sign In (New User)
- [ ] Click "Get Started"
- [ ] Click "Google" tab
- [ ] Click "Continue with Google"
- [ ] Complete Google OAuth
- [ ] Verify redirect to `/onboarding/1`
- [ ] Verify `needsProfile: true` in response

**Expected Result:** New user created, redirected to onboarding

#### Test Case 5.2: Google Sign In (Existing User)
- [ ] Sign in with previously registered Google account
- [ ] Verify redirect to `/app/home`
- [ ] Verify `needsProfile: false` in response

**Expected Result:** Existing user logged in, redirected to app

#### Test Case 5.3: Google + Email Coexistence
- [ ] User with Google account should NOT be able to set password initially
- [ ] Google users are automatically verified
- [ ] Future: May add "Set backup password" in settings

**Expected Result:** Both auth methods work independently

---

### **6. UI/UX Testing**

#### Test Case 6.1: AuthModal Toggle
- [ ] Open AuthModal
- [ ] Click "Google" tab → verify Google button shown
- [ ] Click "Email" tab → verify email/password form shown
- [ ] Toggle between login/register modes
- [ ] Verify password visibility toggle works
- [ ] Verify loading states appear during submission
- [ ] Verify error messages display properly

**Expected Result:** Smooth transitions, responsive design

#### Test Case 6.2: Email Verification Banner
- [ ] Login as unverified email user
- [ ] Verify yellow banner appears at top
- [ ] Banner shows email address
- [ ] "Resend Email" button works
- [ ] Dismiss (X) button hides banner
- [ ] Banner does NOT appear for verified/OAuth users

**Expected Result:** Persistent reminder for unverified users

#### Test Case 6.3: Mobile Responsiveness
- [ ] Test all flows on mobile viewport
- [ ] Verify forms are usable
- [ ] Verify buttons are tappable
- [ ] Verify modals close properly

**Expected Result:** All features work on mobile

---

### **7. Security Testing**

#### Test Case 7.1: Password Requirements Enforced
- [ ] Backend validates: min 8 chars, 1 upper, 1 lower, 1 number
- [ ] Frontend shows requirements
- [ ] Both reject weak passwords

**Expected Result:** Strong password policy enforced

#### Test Case 7.2: Token/OTP Security
- [ ] Email verification token: 32-byte hex, hashed in DB
- [ ] Password reset OTP: 6-digit, hashed in DB
- [ ] Tokens expire (24hr and 10min)
- [ ] Cannot reuse expired tokens

**Expected Result:** Secure token handling

#### Test Case 7.3: Rate Limiting
- [ ] Verify rate limiting on auth endpoints (if configured)
- [ ] Prevent brute force attacks

**Expected Result:** Rate limits active (check server logs)

---

### **8. Email Delivery Testing**

#### Test Case 8.1: Resend Configuration
- [ ] Verify `.env` has `RESEND_API_KEY`
- [ ] Check server logs for email send confirmation
- [ ] Verify emails arrive in inbox (not spam)

**Expected Result:** Emails delivered successfully

#### Test Case 8.2: Email Content
- [ ] Verification email: branded, clear CTA, correct link
- [ ] OTP email: large code, 10-min warning, security note
- [ ] Confirmation email: success message, login link

**Expected Result:** Professional, clear email templates

---

### **9. Database Testing**

#### Test Case 9.1: User Model Fields
```javascript
// Verify these fields exist and work:
- password (hashed, select: false)
- isGoogleUser (boolean)
- isEmailVerified (boolean)
- emailVerificationToken (hashed, select: false)
- emailVerificationExpires (date)
- passwordResetOTP (hashed, select: false)
- passwordResetExpires (date)
```

#### Test Case 9.2: Existing OAuth Users
- [ ] 55 existing Google users should NOT be affected
- [ ] They should still be able to login with Google
- [ ] No password field required for them (yet)

**Expected Result:** Backward compatibility maintained

---

### **10. Error Handling**

#### Test Case 10.1: Network Errors
- [ ] Turn off backend server
- [ ] Try to register/login
- [ ] Verify user-friendly error messages

**Expected Result:** Graceful error handling

#### Test Case 10.2: Invalid Input
- [ ] Try XSS in name field: `<script>alert('xss')</script>`
- [ ] Try SQL injection in email: `test@test.com'; DROP TABLE users;--`
- [ ] Verify inputs are sanitized

**Expected Result:** Malicious input rejected/sanitized

---

## 🚀 **Quick Start Testing Script**

```bash
# Backend
cd "d:\PPP root\Backend"
npm install  # Ensure bcryptjs, crypto (built-in) available
node server.js

# Frontend  
cd "d:\PPP root\FrontEnd\ppp-client"
npm install
npm run dev

# Test URLs:
# Landing: http://localhost:5173/
# Verify: http://localhost:5173/verify-email?token=...
# Forgot: http://localhost:5173/forgot-password
# Reset: http://localhost:5173/reset-password
```

---

## 📊 **Testing Status**

| Flow | Status | Notes |
|------|--------|-------|
| Email/Password Registration | ⏳ Pending | Requires Resend API key |
| Email Verification | ⏳ Pending | Depends on registration |
| Email/Password Login | ⏳ Pending | Depends on verification |
| Password Reset (OTP) | ⏳ Pending | Requires Resend API key |
| Google OAuth | ✅ Working | Existing functionality |
| UI/UX | ⏳ Pending | Manual testing needed |
| Security | ✅ Implemented | Code review complete |
| Backward Compatibility | ✅ Maintained | Existing users unaffected |

---

## 🐛 **Known Issues / To-Do**

1. **Resend Verification Email Endpoint** - EmailVerificationBanner has resend button but backend endpoint not yet created (optional enhancement)
2. **OTP Rate Limiting** - Consider adding stricter rate limits on OTP generation
3. **Account Recovery** - If user loses access to email, no recovery method (consider admin intervention flow)
4. **Existing OAuth Users** - Future: Add "Set backup password" feature in settings for OAuth users

---

## ✅ **Pre-Deployment Checklist**

Before deploying to production:

1. **Environment Variables**
   - [ ] `JWT_SECRET` - Strong, unique secret
   - [ ] `RESEND_API_KEY` - Valid Resend API key (get at https://resend.com)
   - [ ] `CLIENT_URL` - Correct production URL
   - [ ] `NODE_ENV=production`

2. **Security Review**
   - [ ] All passwords hashed with bcrypt
   - [ ] Tokens hashed before DB storage
   - [ ] Rate limiting enabled
   - [ ] CORS configured correctly
   - [ ] HTTPS enforced in production

3. **Email Testing**
   - [ ] Verify emails deliver to inbox (not spam)
   - [ ] Test all email templates
   - [ ] Check unsubscribe links (if required)

4. **User Communication**
   - [ ] Email existing 55 OAuth users about new login options
   - [ ] Update help documentation
   - [ ] Prepare support responses for common issues

---

## 📝 **Testing Notes**

**Tester:** _______________  
**Date:** _______________  
**Environment:** [ ] Local [ ] Staging [ ] Production  

**Issues Found:**
1. _______________________________________________
2. _______________________________________________
3. _______________________________________________

**Sign-off:** All critical flows tested and working ☐

---

**Last Updated:** December 5, 2026  
**Version:** 1.0.0  
**Author:** Kiro AI Assistant
