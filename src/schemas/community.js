const Joi = require('joi');

const objectId = Joi.string().pattern(/^[a-f0-9]{24}$/i);

exports.createPost = Joi.object({
  kind:    Joi.string().valid('experience', 'tip').required(),
  body:    Joi.string().min(1).max(4000).required(),
  company: Joi.string().max(60).allow(''),
  role:    Joi.string().max(80).allow(''),
  round:   Joi.string().max(60).allow(''),
  year:    Joi.number().integer().min(2000).max(2100),
  title:   Joi.string().max(180).allow(''),
});

exports.addReply  = Joi.object({ body: Joi.string().min(1).max(2000).required() });
exports.listQuery = Joi.object({ kind: Joi.string().valid('experience', 'tip') });
exports.idParam   = Joi.object({ id: objectId.required() });
