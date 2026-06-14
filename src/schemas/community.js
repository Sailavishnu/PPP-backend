const Joi = require('joi');

const objectId = Joi.string().pattern(/^[a-f0-9]{24}$/i);

exports.createInterviewExperience = Joi.object({
  company: Joi.string().max(60).required(),
  role:    Joi.string().max(80).required(),
  experienceText: Joi.string().min(1).max(4000).required(),
  tags:    Joi.array().items(Joi.string().max(30)).max(10),
});

exports.createQuickTip = Joi.object({
  title:      Joi.string().max(180).required(),
  tipContent: Joi.string().min(1).max(2000).required(),
  category:   Joi.string().max(60).allow(''),
});

exports.idParam   = Joi.object({ id: objectId.required() });
