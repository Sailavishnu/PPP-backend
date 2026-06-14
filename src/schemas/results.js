const Joi = require('joi');

exports.saveResult = Joi.object({
  config: Joi.object({
    topicIds:           Joi.array().items(Joi.string()),
    difficulty:         Joi.string().valid('All', 'Easy', 'Medium', 'Hard'),
  }).unknown(true),
  totalQuestions: Joi.number().integer().min(1).max(200).required(),
  correctCount:   Joi.number().integer().min(0).required(),
  score:          Joi.number().min(0).max(100).required(),
  totalTimeSec:   Joi.number().min(0),
}).unknown(true);

exports.moduleParam = Joi.object({
  module: Joi.string().valid('aptitude', 'subject', 'interview', 'ai_interview').required(),
});

exports.moduleAndId = Joi.object({
  module: Joi.string().valid('aptitude', 'subject', 'interview', 'ai_interview').required(),
  id:     Joi.string().pattern(/^[a-f0-9]{24}$/i).required(),
});
