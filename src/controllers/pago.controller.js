const PagoService = require('../services/pago.service');
const { successResponse } = require('../utils/apiResponse');
const express = require('express');

const PagoController = {
  async iniciarPago(req, res, next) {
    try {
      const result = await PagoService.iniciarPago(
        req.params.reservaId,
        req.user.clienteId,
        req.body.metodo
      );
      return successResponse(res, result, 'PaymentIntent creado', 201);
    } catch (error) { next(error); }
  },

  async webhookStripe(req, res, next) {
    try {
      const signature = req.headers['stripe-signature'];
      // El body debe llegar RAW (Buffer) para validar la firma
      const result = await PagoService.procesarWebhookStripe(req.body, signature);
      return res.status(200).json(result);
    } catch (error) { next(error); }
  },

  async reembolsar(req, res, next) {
    try {
      const result = await PagoService.reembolsar(
        req.params.reservaId,
        req.user.clienteId
      );
      return successResponse(res, result, 'Reembolso procesado exitosamente');
    } catch (error) { next(error); }
  },
};

module.exports = PagoController;
