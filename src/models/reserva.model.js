const { dynamoDB } = require('../config/dynamodb');
const { v4: uuidv4 } = require('uuid');

const TABLE = process.env.DYNAMODB_TABLE_RESERVAS || 'cinema_reservas';

/**
 * Estados posibles de una reserva
 */
const ESTADOS_RESERVA = {
  PENDIENTE: 'PENDIENTE',
  CONFIRMADA: 'CONFIRMADA',
  PAGADA: 'PAGADA',
  CANCELADA: 'CANCELADA',
  EXPIRADA: 'EXPIRADA',
};

const ReservaModel = {
  ESTADOS: ESTADOS_RESERVA,

  /**
   * Crea una nueva reserva
   */
  async crear(datos) {
    const reservaId = uuidv4();
    const reserva = {
      reservaId,
      clienteId: datos.clienteId,
      funcionId: datos.funcionId,
      peliculaId: datos.peliculaId,
      salaId: datos.salaId,
      butacas: datos.butacas,           // Array de { fila, numero, tipo }
      cantidadEntradas: datos.butacas.length,
      precioTotal: datos.precioTotal,
      estado: ESTADOS_RESERVA.PENDIENTE,
      expiraEn: new Date(Date.now() + 15 * 60 * 1000).toISOString(), // 15 min para pagar
      canalOrigen: datos.canalOrigen || 'APP',    // APP | WEB | PRESENCIAL
      pagoId: null,
      codigoQR: null,
      creadoEn: new Date().toISOString(),
      actualizadoEn: new Date().toISOString(),
    };

    await dynamoDB.put({ TableName: TABLE, Item: reserva }).promise();
    return reserva;
  },

  /**
   * Busca una reserva por ID
   */
  async buscarPorId(reservaId) {
    const result = await dynamoDB.get({
      TableName: TABLE,
      Key: { reservaId },
    }).promise();
    return result.Item || null;
  },

  /**
   * Obtiene todas las reservas de un cliente (usa GSI)
   */
  async buscarPorCliente(clienteId) {
    const result = await dynamoDB.query({
      TableName: TABLE,
      IndexName: 'clienteId-index',
      KeyConditionExpression: 'clienteId = :clienteId',
      ExpressionAttributeValues: { ':clienteId': clienteId },
    }).promise();
    return result.Items;
  },

  /**
   * Actualiza el estado de la reserva
   */
  async actualizarEstado(reservaId, estado, extraCampos = {}) {
    const campos = { estado, actualizadoEn: new Date().toISOString(), ...extraCampos };
    const keys = Object.keys(campos);
    const UpdateExpression = 'SET ' + keys.map((k) => `#${k} = :${k}`).join(', ');
    const ExpressionAttributeNames = Object.fromEntries(keys.map((k) => [`#${k}`, k]));
    const ExpressionAttributeValues = Object.fromEntries(keys.map((k) => [`:${k}`, campos[k]]));

    const result = await dynamoDB.update({
      TableName: TABLE,
      Key: { reservaId },
      UpdateExpression,
      ExpressionAttributeNames,
      ExpressionAttributeValues,
      ReturnValues: 'ALL_NEW',
    }).promise();
    return result.Attributes;
  },

  /**
   * Cancela una reserva (solo si está PENDIENTE o CONFIRMADA)
   */
  async cancelar(reservaId, motivo = '') {
    return ReservaModel.actualizarEstado(reservaId, ESTADOS_RESERVA.CANCELADA, {
      motivoCancelacion: motivo,
      canceladaEn: new Date().toISOString(),
    });
  },

  /**
   * Lista reservas por función (para verificar disponibilidad de butacas)
   */
  async butacasOcupadasPorFuncion(funcionId) {
    const result = await dynamoDB.scan({
      TableName: TABLE,
      FilterExpression: 'funcionId = :funcionId AND #estado IN (:pendiente, :confirmada, :pagada)',
      ExpressionAttributeNames: { '#estado': 'estado' },
      ExpressionAttributeValues: {
        ':funcionId': funcionId,
        ':pendiente': ESTADOS_RESERVA.PENDIENTE,
        ':confirmada': ESTADOS_RESERVA.CONFIRMADA,
        ':pagada': ESTADOS_RESERVA.PAGADA,
      },
    }).promise();

    // Aplanamos todas las butacas ocupadas
    return result.Items.flatMap((r) => r.butacas);
  },
};

module.exports = ReservaModel;
