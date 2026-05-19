const Joi = require('joi');

const objectId = Joi.string().pattern(/^[a-f0-9]{24}$/i);

exports.listQuery   = Joi.object({ role: Joi.string().valid('senior', 'peer') });
exports.idParam     = Joi.object({ id: objectId.required() });
exports.unblockMany = Joi.object({ ids: Joi.array().items(objectId).min(1).max(200).required() });
