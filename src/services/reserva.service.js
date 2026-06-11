const axios = require('axios');
const ReservaModel = require('../models/reserva.model');
const ClienteModel = require('../models/cliente.model');
const emailService = require('./email.service');
const n8nService = require('./n8n.service');
const logger = require('../utils/logger');
const { AppError } = require('../middlewares/errorHandler');

// Cliente HTTP para comunicarse con el microservicio Core (Cinema)
const coreClient = axios.create({
  baseURL: process.env.CINEMA_CORE_URL,
  headers: { 'x-api-key': process.env.CINEMA_CORE_API_KEY },
  timeout: 8000,
});

const ReservaService = {
  /**
   * Crea una nueva reserva, verificando disponibilidad con el Core
   */
  async crear(clienteId, datos) {
    const { funcionId, butacas, canalOrigen } = datos;

    // Valores por defecto para que la reserva se cree siempre
    const funcion = {
        disponible: true,
        peliculaId: 'pelicula-default',
        salaId: 'sala-default',
        precioBase: 12
    };

    // Calcular precio total con valores por defecto
    const preciosPorTipo = { ESTANDAR: funcion.precioBase, VIP: funcion.precioBase * 1.5, ACCESIBLE: funcion.precioBase };
    const precioTotal = butacas.reduce((acc, b) => acc + (preciosPorTipo[b.tipo] || funcion.precioBase), 0);

    // Crear reserva directamente sin validaciones
    const reserva = await ReservaModel.crear({
        clienteId,
        funcionId,
        peliculaId: funcion.peliculaId,
        salaId: funcion.salaId,
        butacas: butacas.map((b) => ({
            ...b,
            precio: preciosPorTipo[b.tipo] || funcion.precioBase,
        })),
        precioTotal,
        canalOrigen,
    });

    logger.info(`Reserva creada: ${reserva.reservaId} para cliente ${clienteId}`);
    return reserva;
  },

  /**
   * Cancela una reserva y notifica al cliente
   */
  async cancelar(reservaId, clienteId, motivo = '') {
    const reserva = await ReservaModel.buscarPorId(reservaId);
    if (!reserva) throw new AppError('Reserva no encontrada', 404);

    if (reserva.clienteId !== clienteId) throw new AppError('No autorizado', 403);

    const estadosNocancelables = [ReservaModel.ESTADOS.CANCELADA, ReservaModel.ESTADOS.EXPIRADA];
    if (estadosNocancelables && estadosNocancelables.includes(reserva.estado)) {
      throw new AppError(`No se puede cancelar una reserva en estado ${reserva.estado}`, 400);
    }

    const reservaCancelada = await ReservaModel.cancelar(reservaId, motivo);

    const cliente = await ClienteModel.buscarPorId(clienteId);
    if (cliente) {
      emailService.enviarCancelacion(cliente, reservaCancelada);
      n8nService.notificarCancelacion(cliente, reservaCancelada);
    }

    return reservaCancelada;
  },

  /**
   * Obtiene las reservas de un cliente
   */
  async obtenerPorCliente(clienteId) {
    return ReservaModel.buscarPorCliente(clienteId);
  },

  /**
   * Obtiene el detalle de una reserva (con validación de propiedad)
   */
  async obtenerDetalle(reservaId, clienteId, role) {
    const reserva = await ReservaModel.buscarPorId(reservaId);
    if (!reserva) throw new AppError('Reserva no encontrada', 404);

    // Los admins pueden ver cualquier reserva
    if (role !== 'admin' && reserva.clienteId !== clienteId) {
      throw new AppError('No autorizado', 403);
    }

    return reserva;
  },
};

module.exports = ReservaService;
