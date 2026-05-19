// Wraps a Joi schema → express middleware. Validates req.body by default.
// Usage: router.post('/x', validate(schema), handler)
module.exports = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source], { abortEarly: false, stripUnknown: true });
  if (error) {
    return res.status(400).json({
      message: 'Invalid input.',
      details: error.details.map(d => ({ path: d.path.join('.'), message: d.message })),
    });
  }
  req[source] = value;
  next();
};
