const mongoose = require('mongoose');
const InterviewExperience = require('../models/InterviewExperience');
const QuickTip = require('../models/QuickTip');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { XP, award } = require('../services/xp');

exports.getExperiences = async (req, res) => {
  try {
    const experiences = await InterviewExperience.find().sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ experiences });
  } catch (err) {
    console.error('getExperiences error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

exports.createExperience = async (req, res) => {
  try {
    const { company, role, experienceText, tags } = req.body;
    const exp = await InterviewExperience.create({
      userId: req.user._id,
      company, role, experienceText, tags
    });
    award(req.user._id, XP.post_create || 10);

    // Notify other users
    const otherUsers = await User.find({ _id: { $ne: req.user._id } }).select('_id').lean();
    if (otherUsers.length > 0) {
      try {
        const notifs = await Notification.insertMany(otherUsers.map(u => ({
          userId: u._id,
          kind: 'system',
          fromUserId: req.user._id,
          title: 'New Interview Experience',
          body: `${req.user.name || 'Someone'} posted a new interview experience for ${company}.`,
          targetUrl: '/app/community',
        })));
        
        const socketIO = require('../services/socket').getIO();
        if (socketIO) {
          notifs.forEach(n => {
            socketIO.to(`user:${n.userId}`).emit('notification:new', n);
          });
        }
      } catch (err) {
        console.warn('Community experience notification failed', err.message);
      }
    }

    return res.status(201).json({ experience: exp });
  } catch (err) {
    console.error('createExperience error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

exports.getTips = async (req, res) => {
  try {
    const tips = await QuickTip.find().sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ tips });
  } catch (err) {
    console.error('getTips error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};

exports.createTip = async (req, res) => {
  try {
    const { title, tipContent, category } = req.body;
    const tip = await QuickTip.create({
      userId: req.user._id,
      title, tipContent, category
    });
    award(req.user._id, XP.post_create || 10);

    // Notify other users
    const otherUsers = await User.find({ _id: { $ne: req.user._id } }).select('_id').lean();
    if (otherUsers.length > 0) {
      try {
        const notifs = await Notification.insertMany(otherUsers.map(u => ({
          userId: u._id,
          kind: 'system',
          fromUserId: req.user._id,
          title: 'New Community Tip',
          body: `${req.user.name || 'Someone'} shared a new tip: ${title}`,
          targetUrl: '/app/community',
        })));

        const socketIO = require('../services/socket').getIO();
        if (socketIO) {
          notifs.forEach(n => {
            socketIO.to(`user:${n.userId}`).emit('notification:new', n);
          });
        }
      } catch (err) {
        console.warn('Community tip notification failed', err.message);
      }
    }

    return res.status(201).json({ tip });
  } catch (err) {
    console.error('createTip error:', err);
    return res.status(500).json({ message: 'Server error.', error: err.message });
  }
};
