const Joi = require('joi');

exports.markByTarget = Joi.object({
  targetUrl: Joi.string().min(1).max(500).required(),
});

exports.idParam = Joi.object({
  id: Joi.string().pattern(/^[a-f0-9]{24}$/i).required(),
});
