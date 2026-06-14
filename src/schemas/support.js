const Joi = require('joi');

exports.createTicket = Joi.object({
  category: Joi.string().valid('bug_report', 'feature_request', 'general_feedback', 'account_issue', 'placement_guidance').required(),
  subject:  Joi.string().max(180).required(),
  message:  Joi.string().max(5000).required(),
});
