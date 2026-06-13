const UserRequest = require('../models/UserRequest');
const { sendMail } = require('../services/email');

// POST /api/requests — user creates a request
exports.create = async (req, res) => {
  try {
    const { message } = req.body;
    const r = await UserRequest.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      message,
    });
    return res.json({ request: r });
  } catch (err) {
    console.error('requests.create error:', err);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// GET /api/requests — list current user's requests
exports.listMine = async (req, res) => {
  try {
    const items = await UserRequest.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(200);
    return res.json({ items });
  } catch (err) {
    console.error('requests.listMine error:', err);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// Admin — list all requests
exports.adminList = async (req, res) => {
  try {
    const items = await UserRequest.find().sort({ createdAt: -1 }).limit(500);
    return res.json({ items });
  } catch (err) {
    console.error('requests.adminList error:', err);
    return res.status(500).json({ message: 'Server error.' });
  }
};

// Admin — reply to a request by email then delete it from DB
exports.adminReply = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;
    const reqDoc = await UserRequest.findById(id);
    if (!reqDoc) return res.status(404).json({ message: 'Request not found.' });

    // send email to the user
    const subject = `Reply from PPP team`;
    const text = [
      `Hello ${reqDoc.userName},`,
      '',
      'Your request:',
      '',
      reqDoc.message,
      '',
      'Admin Response:',
      '',
      message,
      '',
      'Warm regards,',
      'PPP Team',
    ].join('\n');

    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;color:#111;line-height:1.7;">
        <p>Hello ${reqDoc.userName},</p>
        <p>Your request:</p>
        <div style="padding:16px;border-radius:16px;background:#f5f7ff;border:1px solid #dbe2f1;white-space:pre-wrap;">${reqDoc.message}</div>
        <p style="margin-top:18px;font-weight:600;">Admin Response:</p>
        <div style="padding:16px;border-radius:16px;background:#eef7f6;border:1px solid #c6e1dc;white-space:pre-wrap;">${message}</div>
        <p style="margin-top:18px;">Warm regards,</p>
        <p>PPP Team</p>
      </div>
    `;

    await sendMail({ to: reqDoc.userEmail, subject, text, html });

    // delete request after reply
    await UserRequest.deleteOne({ _id: id });
    return res.json({ ok: true });
  } catch (err) {
    console.error('requests.adminReply error:', err);
    return res.status(500).json({ message: 'Server error.' });
  }
};
