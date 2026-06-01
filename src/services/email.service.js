const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

/**
 * Envía confirmación de reserva al cliente
 */
const enviarConfirmacionReserva = async (cliente, reserva, entradas) => {
  const butacasTexto = reserva.butacas
    .map((b) => `Fila ${b.fila} - Asiento ${b.numero} (${b.tipo})`)
    .join('<br>');

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; background: #0d0d0d; color: #fff; padding: 30px; border-radius: 12px;">
      <h1 style="color: #7c3aed; text-align:center;">🎬 ¡Reserva Confirmada!</h1>
      <p>Hola <strong>${cliente.nombre}</strong>,</p>
      <p>Tu reserva ha sido confirmada exitosamente. Aquí están los detalles:</p>
      
      <div style="background: #1a1a2e; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <p><strong>📋 Código de reserva:</strong> ${reserva.reservaId}</p>
        <p><strong>🎟️ Butacas:</strong><br>${butacasTexto}</p>
        <p><strong>💰 Total pagado:</strong> $${reserva.precioTotal}</p>
      </div>

      <p>Presenta el código QR en la taquilla para ingresar.</p>
      <p style="color: #888; font-size: 12px;">Cinematic Intelligence - Sistema Integral para Cinema</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Cinematic Intelligence" <${process.env.GMAIL_USER}>`,
      to: cliente.email,
      subject: `✅ Confirmación de Reserva #${reserva.reservaId.slice(0, 8).toUpperCase()}`,
      html,
    });
    logger.info(`Email de confirmación enviado a ${cliente.email}`);
  } catch (error) {
    logger.error(`Error enviando email a ${cliente.email}:`, error.message);
    // No lanzamos el error para no afectar el flujo principal
  }
};

/**
 * Envía notificación de cancelación
 */
const enviarCancelacion = async (cliente, reserva) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; background: #0d0d0d; color: #fff; padding: 30px; border-radius: 12px;">
      <h1 style="color: #ef4444; text-align:center;">❌ Reserva Cancelada</h1>
      <p>Hola <strong>${cliente.nombre}</strong>,</p>
      <p>Tu reserva <strong>#${reserva.reservaId.slice(0, 8).toUpperCase()}</strong> ha sido cancelada.</p>
      ${reserva.motivoCancelacion ? `<p><strong>Motivo:</strong> ${reserva.motivoCancelacion}</p>` : ''}
      <p>Si realizaste un pago, el reembolso se procesará en 3-5 días hábiles.</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Cinematic Intelligence" <${process.env.GMAIL_USER}>`,
      to: cliente.email,
      subject: `❌ Cancelación de Reserva #${reserva.reservaId.slice(0, 8).toUpperCase()}`,
      html,
    });
    logger.info(`Email de cancelación enviado a ${cliente.email}`);
  } catch (error) {
    logger.error(`Error enviando email de cancelación:`, error.message);
  }
};

/**
 * Envía recordatorio antes de la función
 */
const enviarRecordatorio = async (cliente, reserva) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; background: #0d0d0d; color: #fff; padding: 30px; border-radius: 12px;">
      <h1 style="color: #7c3aed; text-align:center;">🔔 Recordatorio de Función</h1>
      <p>Hola <strong>${cliente.nombre}</strong>,</p>
      <p>¡Tu función comienza pronto! No olvides llegar con 15 minutos de anticipación.</p>
      <div style="background: #1a1a2e; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <p><strong>📋 Reserva:</strong> #${reserva.reservaId.slice(0, 8).toUpperCase()}</p>
      </div>
      <p>¡Disfruta la película!</p>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Cinematic Intelligence" <${process.env.GMAIL_USER}>`,
      to: cliente.email,
      subject: `🔔 Tu función comienza pronto`,
      html,
    });
    logger.info(`Recordatorio enviado a ${cliente.email}`);
  } catch (error) {
    logger.error(`Error enviando recordatorio:`, error.message);
  }
};

module.exports = { enviarConfirmacionReserva, enviarCancelacion, enviarRecordatorio };
