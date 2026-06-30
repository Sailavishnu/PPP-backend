const Joi = require('joi');

const objectId = Joi.string().pattern(/^[a-f0-9]{24}$/i);

exports.listQuery   = Joi.object({ 
  role: Joi.string().valid('senior', 'peer'),
  sort: Joi.string().valid('xp')
});
exports.idParam     = Joi.object({ id: objectId.required() });
exports.unblockMany = Joi.object({ ids: Joi.array().items(objectId).min(1).max(200).required() });
