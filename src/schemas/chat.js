const Joi = require('joi');

const objectId = Joi.string().pattern(/^[a-f0-9]{24}$/i);

exports.startDM     = Joi.object({ peerId: objectId.required() });
exports.sendMessage = Joi.object({ body:   Joi.string().min(1).max(4000).required() });

exports.deleteMessageQuery = Joi.object({
  scope: Joi.string().valid('me', 'everyone').default('me'),
});

exports.convoIdParam = Joi.object({ id: objectId.required() });
exports.messageIdParams = Joi.object({
  id:    objectId.required(),
  msgId: objectId.required(),
});
