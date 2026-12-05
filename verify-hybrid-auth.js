/**
 * Verification Script for Hybrid Authentication Implementation
 * Run this to verify all components are in place
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying Hybrid Authentication Implementation...\n');

const checks = {
  backend: [
    { file: 'src/models/User.js', desc: 'User model with password fields' },
    { file: 'src/schemas/auth.js', desc: 'Auth validation schemas' },
    { file: 'src/controllers/authController.js', desc: 'Auth controller methods' },
    { file: 'src/routes/auth.js', desc: 'Auth routes' },
    { file: 'src/services/emailTemplates.js', desc: 'Email templates' },
    { file: 'src/middleware/requireEmailVerification.js', desc: 'Email verification middleware' },
  ],
  frontend: [
    { file: 'ppp-client/src/components/auth/AuthModal.jsx', desc: 'Auth modal component' },
    { file: 'ppp-client/src/components/auth/EmailVerificationBanner.jsx', desc: 'Verification banner' },
    { file: 'ppp-client/src/pages/VerifyEmail.jsx', desc: 'Email verification page' },
    { file: 'ppp-client/src/pages/ForgotPassword.jsx', desc: 'Forgot password page' },
    { file: 'ppp-client/src/pages/ResetPassword.jsx', desc: 'Reset password page' },
    { file: 'ppp-client/src/services/authService.js', desc: 'Auth service API calls' },
  ],
};

let allPassed = true;

// Check backend files
console.log('📦 Backend Files:');
checks.backend.forEach(check => {
  const filePath = path.join(__dirname, check.file);
  const exists = fs.existsSync(filePath);
  const icon = exists ? '✅' : '❌';
  console.log(`  ${icon} ${check.desc}`);
  if (!exists) {
    console.log(`     Missing: ${check.file}`);
    allPassed = false;
  }
});

// Check frontend files
console.log('\n🎨 Frontend Files:');
const frontendBase = path.join(__dirname, '..', 'FrontEnd');
checks.frontend.forEach(check => {
  const filePath = path.join(frontendBase, check.file);
  const exists = fs.existsSync(filePath);
  const icon = exists ? '✅' : '❌';
  console.log(`  ${icon} ${check.desc}`);
  if (!exists) {
    console.log(`     Missing: ${check.file}`);
    allPassed = false;
  }
});

// Check User model for required fields
console.log('\n🗄️  User Model Fields:');
try {
  const userModelPath = path.join(__dirname, 'src/models/User.js');
  const userModel = fs.readFileSync(userModelPath, 'utf8');
  
  const requiredFields = [
    { field: 'password:', desc: 'Password field' },
    { field: 'emailVerificationToken:', desc: 'Email verification token' },
    { field: 'passwordResetOTP:', desc: 'Password reset OTP' },
    { field: 'comparePassword', desc: 'Password comparison method' },
    { field: 'createEmailVerificationToken', desc: 'Token generation method' },
    { field: 'createPasswordResetOTP', desc: 'OTP generation method' },
  ];
  
  requiredFields.forEach(check => {
    const exists = userModel.includes(check.field);
    const icon = exists ? '✅' : '❌';
    console.log(`  ${icon} ${check.desc}`);
    if (!exists) allPassed = false;
  });
} catch (err) {
  console.log('  ❌ Could not read User model');
  allPassed = false;
}

// Check auth routes
console.log('\n🛣️  Auth Routes:');
try {
  const routesPath = path.join(__dirname, 'src/routes/auth.js');
  const routes = fs.readFileSync(routesPath, 'utf8');
  
  const requiredRoutes = [
    { route: "post('/register'", desc: 'POST /register' },
    { route: "post('/login'", desc: 'POST /login' },
    { route: "post('/verify-email'", desc: 'POST /verify-email' },
    { route: "post('/forgot-password'", desc: 'POST /forgot-password' },
    { route: "post('/reset-password'", desc: 'POST /reset-password' },
  ];
  
  requiredRoutes.forEach(check => {
    const exists = routes.includes(check.route);
    const icon = exists ? '✅' : '❌';
    console.log(`  ${icon} ${check.desc}`);
    if (!exists) allPassed = false;
  });
} catch (err) {
  console.log('  ❌ Could not read auth routes');
  allPassed = false;
}

// Check environment variables
console.log('\n🔐 Environment Variables:');
require('dotenv').config();

const envVars = [
  { key: 'JWT_SECRET', desc: 'JWT secret key' },
  { key: 'RESEND_API_KEY', desc: 'Resend API key (email service)' },
  { key: 'CLIENT_URL', desc: 'Client URL' },
];

envVars.forEach(check => {
  const exists = !!process.env[check.key];
  const icon = exists ? '✅' : '⚠️';
  console.log(`  ${icon} ${check.desc}`);
  if (!exists && check.key === 'RESEND_API_KEY') {
    console.log(`     Warning: ${check.key} not set (email features will not work)`);
    console.log(`     Get free API key at: https://resend.com`);
  }
});

// Summary
console.log('\n' + '='.repeat(60));
if (allPassed) {
  console.log('✅ All hybrid authentication components are in place!');
  console.log('\n📋 Next Steps:');
  console.log('  1. Configure SMTP settings in .env for email delivery');
  console.log('  2. Start backend: node server.js');
  console.log('  3. Start frontend: cd ../FrontEnd/ppp-client && npm run dev');
  console.log('  4. Test registration flow: http://localhost:5173/');
  console.log('  5. Review: docs/Hybrid_Auth_Testing_Guide.md');
} else {
  console.log('❌ Some components are missing or incomplete.');
  console.log('   Review the errors above and ensure all files are created.');
}
console.log('='.repeat(60));
