const Joi = require('joi');

exports.create = Joi.object({
  message: Joi.string().min(1).max(5000).trim().required(),
});

exports.reply = Joi.object({
  message: Joi.string().min(1).max(5000).trim().required(),
});
