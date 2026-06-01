const { dynamoDB } = require('../config/dynamodb');
const { v4: uuidv4 } = require('uuid');

const TABLE = process.env.DYNAMODB_TABLE_ENTRADAS || 'cinema_entradas';

const EntradaModel = {
  /**
   * Genera las entradas a partir de una reserva confirmada y pagada
   */
  async generarDesdeReserva(reserva) {
    const entradas = reserva.butacas.map((butaca) => ({
      entradaId: uuidv4(),
      reservaId: reserva.reservaId,
      clienteId: reserva.clienteId,
      funcionId: reserva.funcionId,
      peliculaId: reserva.peliculaId,
      salaId: reserva.salaId,
      fila: butaca.fila,
      numero: butaca.numero,
      tipoButaca: butaca.tipo,           // ESTANDAR | VIP | ACCESIBLE
      precio: butaca.precio,
      codigoQR: `QR-${uuidv4()}`,
      usado: false,
      creadoEn: new Date().toISOString(),
    }));

    // Inserta todas en lote (máximo 25 items por batch en DynamoDB)
    const chunks = [];
    for (let i = 0; i < entradas.length; i += 25) {
      chunks.push(entradas.slice(i, i + 25));
    }

    for (const chunk of chunks) {
      await dynamoDB.batchWrite({
        RequestItems: {
          [TABLE]: chunk.map((entrada) => ({
            PutRequest: { Item: entrada },
          })),
        },
      }).promise();
    }

    return entradas;
  },

  /**
   * Busca una entrada por ID
   */
  async buscarPorId(entradaId) {
    const result = await dynamoDB.get({
      TableName: TABLE,
      Key: { entradaId },
    }).promise();
    return result.Item || null;
  },

  /**
   * Busca entradas por reserva
   */
  async buscarPorReserva(reservaId) {
    const result = await dynamoDB.scan({
      TableName: TABLE,
      FilterExpression: 'reservaId = :reservaId',
      ExpressionAttributeValues: { ':reservaId': reservaId },
    }).promise();
    return result.Items;
  },

  /**
   * Busca entradas por cliente
   */
  async buscarPorCliente(clienteId) {
    const result = await dynamoDB.scan({
      TableName: TABLE,
      FilterExpression: 'clienteId = :clienteId',
      ExpressionAttributeValues: { ':clienteId': clienteId },
    }).promise();
    return result.Items;
  },

  /**
   * Marca una entrada como usada (validación en taquilla)
   */
  async marcarComoUsada(entradaId) {
    const result = await dynamoDB.update({
      TableName: TABLE,
      Key: { entradaId },
      UpdateExpression: 'SET usado = :usado, usadaEn = :fecha',
      ExpressionAttributeValues: {
        ':usado': true,
        ':fecha': new Date().toISOString(),
      },
      ReturnValues: 'ALL_NEW',
    }).promise();
    return result.Attributes;
  },
};

module.exports = EntradaModel;
