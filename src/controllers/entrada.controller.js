const EntradaModel = require('../models/entrada.model');
const { successResponse } = require('../utils/apiResponse');
const { AppError } = require('../middlewares/errorHandler');

const EntradaController = {
  async obtenerMisEntradas(req, res, next) {
    try {
      const entradas = await EntradaModel.buscarPorCliente(req.user.clienteId);
      return successResponse(res, entradas);
    } catch (error) { next(error); }
  },

  async obtenerPorReserva(req, res, next) {
    try {
      const entradas = await EntradaModel.buscarPorReserva(req.params.reservaId);
      return successResponse(res, entradas);
    } catch (error) { next(error); }
  },

  async validarEntrada(req, res, next) {
    try {
      const entrada = await EntradaModel.buscarPorId(req.params.entradaId);
      if (!entrada) throw new AppError('Entrada no encontrada', 404);
      if (entrada.usado) throw new AppError('Esta entrada ya fue utilizada', 409);

      const entradaActualizada = await EntradaModel.marcarComoUsada(req.params.entradaId);
      return successResponse(res, entradaActualizada, '✅ Entrada válida - Acceso permitido');
    } catch (error) { next(error); }
  },
};

module.exports = EntradaController;
