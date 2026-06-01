const express = require('express');
const router = express.Router();
const ClienteController = require('../controllers/cliente.controller');
const { verifyToken } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  registrarValidation,
  loginValidation,
  actualizarPerfilValidation,
} = require('../validations/cliente.validation');

// Rutas públicas
router.post('/registro', registrarValidation, validate, ClienteController.registrar);
router.post('/login', loginValidation, validate, ClienteController.login);

// Rutas protegidas
router.get('/perfil', verifyToken, ClienteController.obtenerPerfil);
router.patch('/perfil', verifyToken, actualizarPerfilValidation, validate, ClienteController.actualizarPerfil);

module.exports = router;
