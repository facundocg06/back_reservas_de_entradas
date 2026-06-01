const ReservaService = require('../services/reserva.service');
const { successResponse } = require('../utils/apiResponse');

const ReservaController = {
  async crear(req, res, next) {
    try {
      const reserva = await ReservaService.crear(req.user.clienteId, req.body);
      return successResponse(res, reserva, 'Reserva creada. Tienes 15 minutos para completar el pago.', 201);
    } catch (error) { next(error); }
  },

  async obtenerMisReservas(req, res, next) {
    try {
      const reservas = await ReservaService.obtenerPorCliente(req.user.clienteId);
      return successResponse(res, reservas);
    } catch (error) { next(error); }
  },

  async obtenerDetalle(req, res, next) {
    try {
      const reserva = await ReservaService.obtenerDetalle(
        req.params.reservaId,
        req.user.clienteId,
        req.user.role
      );
      return successResponse(res, reserva);
    } catch (error) { next(error); }
  },

  async cancelar(req, res, next) {
    try {
      const reserva = await ReservaService.cancelar(
        req.params.reservaId,
        req.user.clienteId,
        req.body.motivo
      );
      return successResponse(res, reserva, 'Reserva cancelada exitosamente');
    } catch (error) { next(error); }
  },
};

module.exports = ReservaController;
