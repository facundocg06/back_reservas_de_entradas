const { body } = require('express-validator');

const registrarValidation = [
  body('nombre').trim().notEmpty().withMessage('El nombre es requerido').isLength({ min: 2, max: 50 }),
  body('apellido').trim().notEmpty().withMessage('El apellido es requerido').isLength({ min: 2, max: 50 }),
  body('email').trim().isEmail().withMessage('Email inválido').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres'),
  body('telefono').optional().isMobilePhone().withMessage('Teléfono inválido'),
];

const loginValidation = [
  body('email').trim().isEmail().withMessage('Email inválido').normalizeEmail(),
  body('password').notEmpty().withMessage('La contraseña es requerida'),
];

const actualizarPerfilValidation = [
  body('nombre').optional().trim().isLength({ min: 2, max: 50 }),
  body('apellido').optional().trim().isLength({ min: 2, max: 50 }),
  body('telefono').optional().isMobilePhone().withMessage('Teléfono inválido'),
];

module.exports = { registrarValidation, loginValidation, actualizarPerfilValidation };
