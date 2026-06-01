const express = require('express');
const router = express.Router();
const EntradaController = require('../controllers/entrada.controller');
const { verifyToken, verifyRole } = require('../middlewares/auth.middleware');

router.use(verifyToken);

router.get('/mis-entradas', EntradaController.obtenerMisEntradas);
router.get('/reserva/:reservaId', EntradaController.obtenerPorReserva);

// Solo staff/admin puede validar entradas en taquilla
router.patch('/:entradaId/validar', verifyRole('admin', 'staff'), EntradaController.validarEntrada);

module.exports = router;
