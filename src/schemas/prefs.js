const Joi = require('joi');

exports.updatePrefs = Joi.object({
  theme: Joi.string().valid('light', 'dark'),
}).min(1);
