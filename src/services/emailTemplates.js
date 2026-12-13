function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function makeEmailShell({
  title,
  preheader,
  hero,
  bodyHtml,
  actionLabel,
  actionUrl,
  accent = '#7c3aed',
  footer,
}) {
  const safeTitle = escapeHtml(title);
  const safePreheader = escapeHtml(preheader);
  const safeHero = escapeHtml(hero);
  const safeActionLabel = escapeHtml(actionLabel);
  const safeActionUrl = escapeHtml(actionUrl);
  const safeFooter = footer ? escapeHtml(footer) : '';

  return `
  <div style="margin:0;padding:0;background:#0f1220;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
      ${safePreheader}
    </div>
    <div style="max-width:640px;margin:0 auto;padding:28px 16px 40px;font-family:Arial,Helvetica,sans-serif;color:#e8dfee;">
      <div style="padding:28px;border:1px solid rgba(255,255,255,0.08);border-radius:24px;background:linear-gradient(180deg, rgba(124,58,237,0.18), rgba(17,24,39,0.92));box-shadow:0 24px 70px rgba(0,0,0,0.45);">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:18px;">
          <div style="width:40px;height:40px;border-radius:14px;background:${accent};display:flex;align-items:center;justify-content:center;color:white;font-weight:800;">PP</div>
          <div>
            <div style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#b9a7ff;">PPP</div>
            <div style="font-size:13px;color:#c9c2df;">Placement Preparation Platform</div>
          </div>
        </div>

        <div style="margin-bottom:20px;">
          <div style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#9aa5d6;margin-bottom:8px;">${safeTitle}</div>
          <div style="font-size:28px;line-height:1.2;font-weight:800;color:#ffffff;">${safeHero}</div>
        </div>

        <div style="font-size:15px;line-height:1.7;color:#e4def1;">
          ${bodyHtml}
        </div>

        <div style="margin:28px 0 22px;">
          <a href="${safeActionUrl}" style="display:inline-block;padding:14px 22px;border-radius:16px;background:${accent};color:#fff;text-decoration:none;font-weight:700;">
            ${safeActionLabel}
          </a>
        </div>

        ${safeFooter ? `<div style="font-size:12px;line-height:1.6;color:#9aa5d6;">${safeFooter}</div>` : ''}
      </div>
    </div>
  </div>`;
}

function buildWelcomeEmail({ name, email, loginUrl }) {
  const firstName = (name || '').split(' ')[0] || 'there';
  const subject = 'Welcome to PPP - your placement roadmap starts here';
  const text = [
    `Hi ${firstName},`,
    '',
    'Welcome to PPP. You now have a clean, step-by-step placement roadmap built for Indian engineering students.',
    '',
    'Quick start (10 minutes):',
    '- Login and finish onboarding to set target companies and timeline.',
    '- Open Dashboard to see your daily plan and streak.',
    '- Start with Subjects or Aptitude and finish 1 short session today.',
    '',
    'What you get (free):',
    '- Roadmap: stage-by-stage plan with XP progress.',
    '- Subjects: DSA + Core CS sheets and practice flow.',
    '- Aptitude: topic-wise quizzes with results history.',
    '- Interview: mock interview practice and feedback.',
    '- Resume: ATS checks and AI rewrite tips.',
    '- Community: senior tips, posts, and peer support.',
    '',
    'How to use PPP effectively:',
    '- Follow the roadmap order. Do not jump randomly.',
    '- Aim for consistency: 30-45 mins daily beats long weekends.',
    '- Use the Community tab to ask specific questions only.',
    '',
    `Login here: ${loginUrl}`,
    '',
    'If you need help, reply to this email.',
    '',
    'PPP Team',
  ].join('\n');

  const html = makeEmailShell({
    title: 'Welcome',
    preheader: 'Your PPP placement journey starts now.',
    hero: `Welcome ${escapeHtml(firstName)}. Let us build your placement flow.`,
    actionLabel: 'Open PPP',
    actionUrl: loginUrl,
    accent: '#7c3aed',
    bodyHtml: `
      <p>Welcome to PPP. You now have a clean, step-by-step placement roadmap built for Indian engineering students.</p>
      <p><strong>Quick start:</strong></p>
      <ul>
        <li>Finish onboarding to set your target and timeline.</li>
        <li>Open Dashboard to see your daily plan.</li>
        <li>Start with Subjects or Aptitude today.</li>
      </ul>
      <p><strong>What you get:</strong></p>
      <ul>
        <li>Roadmap, Subjects, Aptitude, Interview, Resume, and Community.</li>
      </ul>
    `,
    footer: 'If you need help, reply to this email.',
  });

  return { subject, text, html, to: email };
}

function buildPasswordResetEmail({ name, email, resetUrl }) {
  const firstName = (name || '').split(' ')[0] || 'there';
  const subject = 'Reset your PPP password';
  const text = [
    `Hi ${firstName},`,
    '',
    'We received a request to reset your PPP password.',
    '',
    `Use this link to continue: ${resetUrl}`,
    '',
    'The link expires in 1 hour.',
    'If you did not request this, you can safely ignore this email.',
    '',
    'PPP Team',
  ].join('\n');

  const html = makeEmailShell({
    title: 'Password Reset',
    preheader: 'Reset your PPP password securely.',
    hero: 'Set a new password in one quick step.',
    actionLabel: 'Reset password',
    actionUrl: resetUrl,
    accent: '#2563eb',
    bodyHtml: `
      <p>Hi ${escapeHtml(firstName)},</p>
      <p>We received a request to reset your PPP password.</p>
      <p>The link below will take you to a page where you can enter your new password and confirm it. The link expires in 1 hour.</p>
      <p>If you did not request this, you can ignore this message.</p>
    `,
    footer: 'If you did not request this reset, no action is needed.',
  });

  return { subject, text, html, to: email };
}

function buildSupportReplyEmail({ name, email, requestTitle, responseMessage }) {
  const firstName = (name || '').split(' ')[0] || 'there';
  const subject = 'PPP Support Response';
  const text = [
    `Hello ${firstName},`,
    '',
    'Regarding your request:',
    requestTitle,
    '',
    'We have reviewed your request.',
    '',
    'Admin Response:',
    responseMessage,
    '',
    'Thank you for helping improve PPP.',
    '',
    'If you have additional questions, feel free to contact us.',
    '',
    'Regards,',
    'PPP Team',
  ].join('\n');

  const html = makeEmailShell({
    title: 'Support Response',
    preheader: 'PPP support has replied to your request.',
    hero: 'We reviewed your support request.',
    actionLabel: 'Open PPP',
    actionUrl: `${process.env.CLIENT_URL || 'http://localhost:5173'}/login`,
    accent: '#0f766e',
    bodyHtml: `
      <p>Hello ${escapeHtml(firstName)},</p>
      <p>Regarding your request:</p>
      <p><strong>${escapeHtml(requestTitle)}</strong></p>
      <p>We have reviewed your request.</p>
      <p><strong>Admin Response:</strong></p>
      <div style="padding:14px 16px;border-radius:16px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);white-space:pre-wrap;">${escapeHtml(responseMessage)}</div>
      <p style="margin-top:16px;">Thank you for helping improve PPP.</p>
      <p>If you have additional questions, feel free to contact us.</p>
    `,
    footer: 'PPP Team',
  });

  return { subject, text, html, to: email };
}

function buildPlatformNotificationEmail({ title, subject, message, platformName = 'PPP', footerText = 'Generated Automatically By PPP' }) {
  const safeTitle = escapeHtml(title);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');
  const safePlatform = escapeHtml(platformName);
  const safeFooter = escapeHtml(footerText);

  return {
    subject: safeSubject,
    text: `${platformName}\n\n${message}\n\nThank you for being a part of PPP.\n\nRegards,\nPPP Team`,
    html: `
      <div style="max-width:680px;margin:0 auto;padding:28px 16px;font-family:Arial,Helvetica,sans-serif;background:#0f1220;color:#e9edf7;">
        <div style="border:1px solid rgba(255,255,255,0.08);border-radius:24px;background:#11162a;padding:28px;">
          <div style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#9aa5d6;margin-bottom:8px;">PPP Platform Notification</div>
          <div style="font-size:30px;line-height:1.2;font-weight:800;color:#fff;margin-bottom:12px;">${safeTitle}</div>
          <div style="font-size:15px;line-height:1.7;color:#e4def1;">
            <p style="margin:0 0 14px;">Hello,</p>
            <p style="margin:0 0 14px;white-space:pre-wrap;">${safeMessage}</p>
            <p style="margin:0 0 14px;">Thank you for being a part of PPP.</p>
            <p style="margin:0;">Regards,<br>PPP Team</p>
          </div>
          <div style="margin-top:22px;padding-top:16px;border-top:1px solid rgba(255,255,255,0.08);font-size:12px;color:#9aa5d6;">
            Generated Automatically By ${safePlatform}. ${safeFooter}
          </div>
        </div>
      </div>
    `,
    to: '',
  };
}

function buildEmailVerificationEmail({ name, email, verificationUrl }) {
  const firstName = (name || '').split(' ')[0] || 'there';
  const subject = 'Verify your PPP email address';
  const text = [
    `Hi ${firstName},`,
    '',
    'Thanks for signing up for PPP!',
    '',
    `Please verify your email address by clicking the link below: ${verificationUrl}`,
    '',
    'This link will expire in 24 hours.',
    '',
    'If you did not create this account, you can safely ignore this email.',
    '',
    'PPP Team',
  ].join('\n');

  const html = makeEmailShell({
    title: 'Email Verification',
    preheader: 'Verify your email to start your placement journey.',
    hero: 'Welcome to PPP! Verify your email.',
    actionLabel: 'Verify Email',
    actionUrl: verificationUrl,
    accent: '#7c3aed',
    bodyHtml: `
      <p>Hi ${escapeHtml(firstName)},</p>
      <p>Thanks for signing up for PPP!</p>
      <p>Please verify your email address by clicking the button below. This link will expire in 24 hours.</p>
      <p>If you did not create this account, you can safely ignore this email.</p>
    `,
    footer: 'If you have any questions, reply to this email.',
  });

  return { subject, text, html, to: email };
}

function buildEmailVerificationOTPEmail({ name, email, otp }) {
  const firstName = (name || '').split(' ')[0] || 'there';
  const subject = 'Verify your PPP email address';
  const text = [
    `Hi ${firstName},`,
    '',
    'Thanks for signing up for PPP!',
    '',
    `Your verification OTP is: ${otp}`,
    '',
    'This OTP will expire in 3 minutes.',
    '',
    'If you did not create this account, you can safely ignore this email.',
    '',
    'If you need any clarification or support, feel free to reply to this email.',
    '',
    'Best regards,',
    'PPP Team',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
      <h2 style="color: #6366F1;">Placement Prep Platform</h2>
      <p>Hi ${escapeHtml(firstName)},</p>
      <p>Thanks for signing up for PPP!</p>
      <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
        <p style="margin: 0 0 10px; font-size: 14px; color: #666;">Your Verification Code</p>
        <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 0; font-family: monospace;">${escapeHtml(otp)}</p>
      </div>
      <p><strong>This OTP will expire in 3 minutes.</strong></p>
      <p>If you did not create this account, you can safely ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
      <p style="font-size: 12px; color: #666;">If you need any clarification or support, feel free to reply to this email.</p>
      <p style="font-size: 12px; color: #666;">Best regards,<br>PPP Team</p>
    </div>
  `;

  return { subject, text, html, to: email };
}

function buildPasswordResetOTPEmail({ name, email, otp }) {
  const firstName = (name || '').split(' ')[0] || 'there';
  const subject = 'Your PPP Password Reset OTP';
  const text = [
    `Hi ${firstName},`,
    '',
    'We received a request to reset your PPP password.',
    '',
    `Your OTP code is: ${otp}`,
    '',
    'Enter this OTP on the password reset page to continue.',
    'This OTP will expire in 10 minutes.',
    '',
    'If you did not request this, you can safely ignore this email.',
    '',
    'If you need any clarification or support, feel free to reply to this email.',
    '',
    'Best regards,',
    'PPP Team',
  ].join('\n');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #333;">
      <h2 style="color: #DC2626;">Placement Prep Platform</h2>
      <p>Hi ${escapeHtml(firstName)},</p>
      <p>We received a request to reset your PPP password.</p>
      <div style="background: #FEF2F2; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; border: 2px solid #FCA5A5;">
        <p style="margin: 0 0 10px; font-size: 14px; color: #991B1B;">Your Password Reset Code</p>
        <p style="font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 0; font-family: monospace; color: #DC2626;">${escapeHtml(otp)}</p>
      </div>
      <p><strong>Enter this OTP on the password reset page to continue.</strong></p>
      <p><strong>This OTP will expire in 10 minutes.</strong></p>
      <p>If you did not request this, you can safely ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;">
      <p style="font-size: 12px; color: #666;">If you need any clarification or support, feel free to reply to this email.</p>
      <p style="font-size: 12px; color: #666;">Best regards,<br>PPP Team</p>
    </div>
  `;

  return { subject, text, html, to: email };
}

module.exports = {
  buildWelcomeEmail,
  buildPasswordResetEmail,
  buildSupportReplyEmail,
  buildPlatformNotificationEmail,
  buildEmailVerificationOTPEmail,
  buildPasswordResetOTPEmail,
  escapeHtml,
};
