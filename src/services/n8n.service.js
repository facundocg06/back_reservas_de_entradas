const axios = require('axios');
const logger = require('../utils/logger');

const n8nClient = axios.create({
  baseURL: process.env.N8N_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'X-N8N-API-KEY': process.env.N8N_API_KEY,
  },
  timeout: 10000,
});

/**
 * Dispara un webhook de n8n de forma segura (no bloquea el flujo)
 */
const triggerWebhook = async (webhookId, payload) => {
  try {
    await n8nClient.post(`/webhook/${webhookId}`, payload);
    logger.info(`n8n webhook [${webhookId}] disparado correctamente`);
  } catch (error) {
    logger.error(`Error disparando webhook n8n [${webhookId}]:`, error.message);
  }
};

/**
 * Notifica al cliente por WhatsApp cuando la reserva es confirmada
 */
const notificarReservaConfirmada = async (cliente, reserva) => {
  const payload = {
    evento: 'RESERVA_CONFIRMADA',
    clienteNombre: cliente.nombre,
    clienteTelefono: cliente.telefono,
    reservaId: reserva.reservaId,
    funcionId: reserva.funcionId,
    butacas: reserva.butacas,
    precioTotal: reserva.precioTotal,
    timestamp: new Date().toISOString(),
  };
  await triggerWebhook(process.env.N8N_WEBHOOK_RESERVA, payload);
};

/**
 * Notifica al cliente cuando su reserva es cancelada
 */
const notificarCancelacion = async (cliente, reserva) => {
  const payload = {
    evento: 'RESERVA_CANCELADA',
    clienteNombre: cliente.nombre,
    clienteTelefono: cliente.telefono,
    reservaId: reserva.reservaId,
    motivo: reserva.motivoCancelacion || '',
    timestamp: new Date().toISOString(),
  };
  await triggerWebhook(process.env.N8N_WEBHOOK_CANCELACION, payload);
};

/**
 * Envía recordatorio 2 horas antes de la función (llamado por scheduler)
 */
const enviarRecordatorio = async (cliente, reserva) => {
  const payload = {
    evento: 'RECORDATORIO_FUNCION',
    clienteNombre: cliente.nombre,
    clienteTelefono: cliente.telefono,
    reservaId: reserva.reservaId,
    funcionId: reserva.funcionId,
    timestamp: new Date().toISOString(),
  };
  await triggerWebhook(process.env.N8N_WEBHOOK_RECORDATORIO, payload);
};

module.exports = { notificarReservaConfirmada, notificarCancelacion, enviarRecordatorio };
