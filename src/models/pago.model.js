const { dynamoDB } = require('../config/dynamodb');
const { v4: uuidv4 } = require('uuid');

const TABLE = process.env.DYNAMODB_TABLE_PAGOS || 'cinema_pagos';

const ESTADOS_PAGO = {
  PENDIENTE: 'PENDIENTE',
  COMPLETADO: 'COMPLETADO',
  FALLIDO: 'FALLIDO',
  REEMBOLSADO: 'REEMBOLSADO',
};

const PagoModel = {
  ESTADOS: ESTADOS_PAGO,

  async crear(datos) {
    const pagoId = uuidv4();
    const pago = {
      pagoId,
      reservaId: datos.reservaId,
      clienteId: datos.clienteId,
      monto: datos.monto,
      moneda: datos.moneda || 'USD',
      metodo: datos.metodo,             // TARJETA | EFECTIVO | QR
      stripePaymentIntentId: datos.stripePaymentIntentId || null,
      stripeChargeId: datos.stripeChargeId || null,
      estado: ESTADOS_PAGO.PENDIENTE,
      creadoEn: new Date().toISOString(),
      actualizadoEn: new Date().toISOString(),
    };
    await dynamoDB.put({ TableName: TABLE, Item: pago }).promise();
    return pago;
  },

  async buscarPorId(pagoId) {
    const result = await dynamoDB.get({ TableName: TABLE, Key: { pagoId } }).promise();
    return result.Item || null;
  },

  async buscarPorReserva(reservaId) {
    const result = await dynamoDB.scan({
      TableName: TABLE,
      FilterExpression: 'reservaId = :reservaId',
      ExpressionAttributeValues: { ':reservaId': reservaId },
    }).promise();
    return result.Items[0] || null;
  },

  async actualizarEstado(pagoId, estado, extraCampos = {}) {
    const campos = { estado, actualizadoEn: new Date().toISOString(), ...extraCampos };
    const keys = Object.keys(campos);
    const UpdateExpression = 'SET ' + keys.map((k) => `#${k} = :${k}`).join(', ');
    const ExpressionAttributeNames = Object.fromEntries(keys.map((k) => [`#${k}`, k]));
    const ExpressionAttributeValues = Object.fromEntries(keys.map((k) => [`:${k}`, campos[k]]));

    const result = await dynamoDB.update({
      TableName: TABLE,
      Key: { pagoId },
      UpdateExpression,
      ExpressionAttributeNames,
      ExpressionAttributeValues,
      ReturnValues: 'ALL_NEW',
    }).promise();
    return result.Attributes;
  },
};

module.exports = PagoModel;
