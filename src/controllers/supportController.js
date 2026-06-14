const SupportTicket = require('../models/SupportTicket');

exports.createTicket = async (req, res) => {
  try {
    const { category, subject, message } = req.body;
    const ticket = await SupportTicket.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      category,
      subject,
      message,
    });
    return res.status(201).json({ ticket });
  } catch (err) {
    console.error('createTicket error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

exports.getMyTickets = async (req, res) => {
  try {
    const tickets = await SupportTicket.find({ userId: req.user._id }).sort({ createdAt: -1 });
    return res.json({ tickets });
  } catch (err) {
    console.error('getMyTickets error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
