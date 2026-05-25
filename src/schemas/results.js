const Joi = require('joi');

const attempt = Joi.object({
  questionId:     Joi.string().required(),
  topicId:        Joi.string().required(),
  topicLabel:     Joi.string().allow(''),
  areaId:         Joi.string().allow(''),
  difficulty:     Joi.string().valid('Easy', 'Medium', 'Hard'),
  type:           Joi.string().valid('mcq', 'fillup'),
  selectedOption: Joi.alternatives().try(Joi.number(), Joi.string(), null),
  correctOption:  Joi.alternatives().try(Joi.number(), Joi.string()).required(),
  isCorrect:      Joi.boolean().required(),
  timedOut:       Joi.boolean(),
  timeTakenSec:   Joi.number().min(0),
  aiScores: Joi.object({
    content: Joi.number().min(0).max(10),
    clarity: Joi.number().min(0).max(10),
    confidence: Joi.number().min(0).max(10),
  }),
  feedback: Joi.string().allow(''),
  prompt: Joi.string().allow(''),
}).unknown(true);

exports.saveResult = Joi.object({
  config: Joi.object({
    topicIds:           Joi.array().items(Joi.string()),
    topicLabels:        Joi.array().items(Joi.string()),
    areaIds:            Joi.array().items(Joi.string()),
    difficulty:         Joi.string().valid('All', 'Easy', 'Medium', 'Hard'),
    numQuestions:       Joi.number().integer().min(1).max(200),
    timePerQuestionSec: Joi.number().integer().min(10).max(600),
    mode:               Joi.string().allow(''),
    company:            Joi.string().allow('', null),
  }).unknown(true),
  attempts:       Joi.array().items(attempt).min(1).max(200),
  totalQuestions: Joi.number().integer().min(1).max(200).required(),
  correctCount:   Joi.number().integer().min(0).required(),
  wrongCount:     Joi.number().integer().min(0),
  timedOutCount:  Joi.number().integer().min(0),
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
