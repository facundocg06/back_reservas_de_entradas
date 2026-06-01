const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const PagoModel = require('../models/pago.model');
const ReservaModel = require('../models/reserva.model');
const EntradaModel = require('../models/entrada.model');
const emailService = require('./email.service');
const n8nService = require('./n8n.service');
const logger = require('../utils/logger');
const { AppError } = require('../middlewares/errorHandler');

const PagoService = {
  /**
   * Crea un PaymentIntent en Stripe y el registro de pago en DynamoDB
   */
  async iniciarPago(reservaId, clienteId, metodo = 'TARJETA') {
    const reserva = await ReservaModel.buscarPorId(reservaId);
    if (!reserva) throw new AppError('Reserva no encontrada', 404);

    if (reserva.estado !== ReservaModel.ESTADOS.PENDIENTE) {
      throw new AppError(`La reserva no está en estado PENDIENTE (estado actual: ${reserva.estado})`, 400);
    }

    if (reserva.clienteId !== clienteId) {
      throw new AppError('No autorizado para pagar esta reserva', 403);
    }

    // Verificar que no haya expirado
    if (new Date(reserva.expiraEn) < new Date()) {
      await ReservaModel.actualizarEstado(reservaId, ReservaModel.ESTADOS.EXPIRADA);
      throw new AppError('La reserva ha expirado. Por favor realiza una nueva reserva.', 410);
    }

    // Crear PaymentIntent en Stripe (monto en centavos)
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(reserva.precioTotal * 100),
      currency: 'usd',
      metadata: { reservaId, clienteId },
      automatic_payment_methods: { enabled: true },
    });

    // Registrar pago en BD
    const pago = await PagoModel.crear({
      reservaId,
      clienteId,
      monto: reserva.precioTotal,
      metodo,
      stripePaymentIntentId: paymentIntent.id,
    });

    // Vincular pago a reserva y cambiar estado a CONFIRMADA
    await ReservaModel.actualizarEstado(reservaId, ReservaModel.ESTADOS.CONFIRMADA, {
      pagoId: pago.pagoId,
    });

    logger.info(`PaymentIntent creado: ${paymentIntent.id} para reserva ${reservaId}`);

    return {
      pagoId: pago.pagoId,
      clientSecret: paymentIntent.client_secret,
      monto: reserva.precioTotal,
      moneda: 'USD',
    };
  },

  /**
   * Procesa el webhook de Stripe para confirmar/rechazar pagos
   */
  async procesarWebhookStripe(payload, signature) {
    let event;
    try {
      event = stripe.webhooks.constructEvent(payload, signature, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      throw new AppError(`Firma de webhook inválida: ${err.message}`, 400);
    }

    switch (event.type) {
      case 'payment_intent.succeeded':
        await PagoService._onPagoExitoso(event.data.object);
        break;
      case 'payment_intent.payment_failed':
        await PagoService._onPagoFallido(event.data.object);
        break;
      default:
        logger.info(`Evento de Stripe no manejado: ${event.type}`);
    }

    return { received: true };
  },

  /**
   * Lógica cuando el pago es exitoso
   */
  async _onPagoExitoso(paymentIntent) {
    const { reservaId, clienteId } = paymentIntent.metadata;

    const pago = await PagoModel.buscarPorReserva(reservaId);
    if (!pago) return;

    await PagoModel.actualizarEstado(pago.pagoId, PagoModel.ESTADOS.COMPLETADO, {
      stripeChargeId: paymentIntent.latest_charge,
      completadoEn: new Date().toISOString(),
    });

    const reserva = await ReservaModel.actualizarEstado(reservaId, ReservaModel.ESTADOS.PAGADA);

    // Generar entradas digitales
    const entradas = await EntradaModel.generarDesdeReserva(reserva);

    // Notificaciones (asíncronas, no bloquean)
    const ClienteModel = require('../models/cliente.model');
    const cliente = await ClienteModel.buscarPorId(clienteId);
    if (cliente) {
      emailService.enviarConfirmacionReserva(cliente, reserva, entradas);
      n8nService.notificarReservaConfirmada(cliente, reserva);
    }

    logger.info(`Pago exitoso para reserva ${reservaId}. ${entradas.length} entradas generadas.`);
  },

  /**
   * Lógica cuando el pago falla
   */
  async _onPagoFallido(paymentIntent) {
    const { reservaId } = paymentIntent.metadata;
    const pago = await PagoModel.buscarPorReserva(reservaId);
    if (!pago) return;

    await PagoModel.actualizarEstado(pago.pagoId, PagoModel.ESTADOS.FALLIDO);
    await ReservaModel.actualizarEstado(reservaId, ReservaModel.ESTADOS.CANCELADA, {
      motivoCancelacion: 'Pago rechazado',
    });

    logger.warn(`Pago fallido para reserva ${reservaId}`);
  },

  /**
   * Procesa un reembolso
   */
  async reembolsar(reservaId, clienteId) {
    const pago = await PagoModel.buscarPorReserva(reservaId);
    if (!pago) throw new AppError('Pago no encontrado', 404);

    if (pago.clienteId !== clienteId) throw new AppError('No autorizado', 403);
    if (pago.estado !== PagoModel.ESTADOS.COMPLETADO) {
      throw new AppError('Solo se pueden reembolsar pagos completados', 400);
    }

    const refund = await stripe.refunds.create({
      payment_intent: pago.stripePaymentIntentId,
    });

    await PagoModel.actualizarEstado(pago.pagoId, PagoModel.ESTADOS.REEMBOLSADO, {
      stripeRefundId: refund.id,
      reembolsadoEn: new Date().toISOString(),
    });

    await ReservaModel.cancelar(reservaId, 'Reembolso solicitado por el cliente');

    logger.info(`Reembolso procesado para reserva ${reservaId}: ${refund.id}`);
    return { reembolsoId: refund.id, estado: 'REEMBOLSADO' };
  },
};

module.exports = PagoService;
