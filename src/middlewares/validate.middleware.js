const { validationResult } = require('express-validator');
const { errorResponse } = require('../utils/apiResponse');

/**
 * Middleware que ejecuta las validaciones de express-validator y
 * retorna 422 si hay errores, con el detalle de cada campo.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(res, 'Error de validación', 422, errors.array());
  }
  next();
};

module.exports = { validate };
