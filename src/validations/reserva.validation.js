const { body, param } = require('express-validator');

const crearReservaValidation = [
  body('funcionId').notEmpty().withMessage('El ID de función es requerido'),
  body('butacas').isArray({ min: 1, max: 10 }).withMessage('Debe seleccionar entre 1 y 10 butacas'),
  body('butacas.*.fila').notEmpty().withMessage('La fila de la butaca es requerida'),
  body('butacas.*.numero').isInt({ min: 1 }).withMessage('El número de butaca debe ser entero positivo'),
  body('butacas.*.tipo')
    .isIn(['ESTANDAR', 'VIP', 'ACCESIBLE'])
    .withMessage('Tipo de butaca inválido. Opciones: ESTANDAR, VIP, ACCESIBLE'),
  body('canalOrigen')
    .optional()
    .isIn(['APP', 'WEB', 'PRESENCIAL'])
    .withMessage('Canal inválido. Opciones: APP, WEB, PRESENCIAL'),
];

const cancelarReservaValidation = [
  param('reservaId').notEmpty().withMessage('El ID de reserva es requerido'),
  body('motivo').optional().isString().isLength({ max: 300 }),
];

module.exports = { crearReservaValidation, cancelarReservaValidation };
