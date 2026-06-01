const express = require('express');
const router = express.Router();
const PagoController = require('../controllers/pago.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

// Webhook de Stripe - DEBE ir antes del middleware JSON, con body raw
router.post(
  '/webhook/stripe',
  express.raw({ type: 'application/json' }),
  PagoController.webhookStripe
);

router.use(verifyToken);

router.post('/reservas/:reservaId/iniciar', PagoController.iniciarPago);
router.post('/reservas/:reservaId/reembolso', PagoController.reembolsar);

module.exports = router;
