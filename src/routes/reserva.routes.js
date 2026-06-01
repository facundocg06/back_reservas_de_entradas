const express = require('express');
const router = express.Router();
const ReservaController = require('../controllers/reserva.controller');
const { verifyToken } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { crearReservaValidation, cancelarReservaValidation } = require('../validations/reserva.validation');

router.use(verifyToken); // Todas las rutas de reservas requieren autenticación

router.post('/', crearReservaValidation, validate, ReservaController.crear);
router.get('/', ReservaController.obtenerMisReservas);
router.get('/:reservaId', ReservaController.obtenerDetalle);
router.patch('/:reservaId/cancelar', cancelarReservaValidation, validate, ReservaController.cancelar);

module.exports = router;
