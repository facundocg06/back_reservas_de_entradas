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

    // 1. Verificar que la función exista en el Core
    let funcion;
    try {
      const res = await coreClient.get(`/api/v1/funciones/${funcionId}`);
      funcion = res.data.data;
    } catch (error) {
      throw new AppError('Función no encontrada o servicio Core no disponible', 502);
    }

    if (!funcion.disponible) {
      throw new AppError('La función no está disponible para reservas', 409);
    }

    // 2. Verificar butacas no ocupadas
    const butacasOcupadas = await ReservaModel.butacasOcupadasPorFuncion(funcionId);
    const ocupadasSet = new Set(butacasOcupadas.map((b) => `${b.fila}-${b.numero}`));

    const conflictos = butacas.filter((b) => ocupadasSet.has(`${b.fila}-${b.numero}`));
    if (conflictos.length > 0) {
      throw new AppError(
        `Las siguientes butacas ya están ocupadas: ${conflictos.map((b) => `Fila ${b.fila} N°${b.numero}`).join(', ')}`,
        409
      );
    }

    // 3. Calcular precio total (precio base del Core + tipo de butaca)
    const preciosPorTipo = { ESTANDAR: funcion.precioBase, VIP: funcion.precioBase * 1.5, ACCESIBLE: funcion.precioBase };
    const precioTotal = butacas.reduce((acc, b) => acc + (preciosPorTipo[b.tipo] || funcion.precioBase), 0);

    // 4. Crear reserva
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
    if (estadosNocelables && estadosNocelables.includes(reserva.estado)) {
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
