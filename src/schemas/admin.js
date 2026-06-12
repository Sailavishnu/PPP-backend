const Joi = require('joi');

const objectId = /^[0-9a-fA-F]{24}$/;

exports.login = Joi.object({
  email: Joi.string().email().max(160).required(),
  password: Joi.string().min(8).max(128).required(),
});

exports.usersQuery = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(20),
  search: Joi.string().trim().allow('').max(120).default(''),
  status: Joi.string().valid('active', 'suspended').optional(),
});

exports.userParams = Joi.object({
  id: Joi.string().pattern(objectId).required(),
});

exports.adminNotes = Joi.object({
  notes: Joi.string().trim().allow('').max(2000).required(),
});
