const { sendMail } = require('./email');

function buildWelcomeEmail({ name, email }) {
  const firstName = (name || '').split(' ')[0] || 'there';
  const appUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const loginUrl = `${appUrl}/login`;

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
    'Community rules: be respectful, no spam, no promotions. If you need help, reply to this email.',
    '',
    'Welcome aboard,',
    'PPP Team',
  ].join('\n');

  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#111">
    <p>Hi ${firstName},</p>
    <p>Welcome to PPP. You now have a clean, step-by-step placement roadmap built for Indian engineering students.</p>

    <p><strong>Quick start (10 minutes):</strong></p>
    <ul>
      <li>Login and finish onboarding to set target companies and timeline.</li>
      <li>Open Dashboard to see your daily plan and streak.</li>
      <li>Start with Subjects or Aptitude and finish 1 short session today.</li>
    </ul>

    <p><strong>What you get (free):</strong></p>
    <ul>
      <li>Roadmap: stage-by-stage plan with XP progress.</li>
      <li>Subjects: DSA + Core CS sheets and practice flow.</li>
      <li>Aptitude: topic-wise quizzes with results history.</li>
      <li>Interview: mock interview practice and feedback.</li>
      <li>Resume: ATS checks and AI rewrite tips.</li>
      <li>Community: senior tips, posts, and peer support.</li>
    </ul>

    <p><strong>How to use PPP effectively:</strong></p>
    <ul>
      <li>Follow the roadmap order. Do not jump randomly.</li>
      <li>Aim for consistency: 30-45 mins daily beats long weekends.</li>
      <li>Use the Community tab to ask specific questions only.</li>
    </ul>

    <p><strong>Login:</strong> <a href="${loginUrl}">${loginUrl}</a></p>

    <p>Community rules: be respectful, no spam, no promotions. If you need help, reply to this email.</p>

    <p>Welcome aboard,<br/>PPP Team</p>
  </div>
  `;

  return { subject, text, html, to: email };
}

async function sendWelcomeEmail(user) {
  if (!user?.email) return;
  const payload = buildWelcomeEmail({ name: user.name, email: user.email });
  await sendMail(payload);
}

module.exports = { sendWelcomeEmail };
