const Joi = require('joi');

const safeText = (max) => Joi.string().max(max);

exports.interviewStart = Joi.object({
  mode: Joi.string().valid('HR', 'Technical', 'Managerial').required(),
  company: safeText(80).allow('', null),
});

exports.interviewAnswer = Joi.object({
  mode: Joi.string().valid('HR', 'Technical', 'Managerial').required(),
  company: safeText(80).allow('', null),
  currentAnswer: safeText(2000).required(),
  turns: Joi.array().items(
    Joi.object({
      question: safeText(400).required(),
      answer: safeText(2000).allow(null, ''),
    })
  ).min(1).required(),
});

exports.resumeAnalyze = Joi.object({
  resumeText: safeText(6000).required(),
  ruleScore: Joi.number().min(0).max(100).required(),
});

exports.resumeJdMatch = Joi.object({
  resumeText: safeText(6000).required(),
  jobDescription: safeText(5000).required(),
});

exports.resumeRewrite = Joi.object({
  resumeText: safeText(6000).required(),
  aiResult: Joi.object({
    improvements: Joi.array().items(safeText(200)).max(10),
    missingKeywords: Joi.array().items(safeText(80)).max(20),
  }).required(),
});
