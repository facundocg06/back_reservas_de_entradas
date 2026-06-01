const { dynamoDB } = require('../config/dynamodb');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

const TABLE = process.env.DYNAMODB_TABLE_CLIENTES || 'cinema_clientes';

const ClienteModel = {
  /**
   * Crea un nuevo cliente con contraseña hasheada
   */
  async crear(datos) {
    const clienteId = uuidv4();
    const hashedPassword = await bcrypt.hash(datos.password, 12);

    const cliente = {
      clienteId,
      nombre: datos.nombre,
      apellido: datos.apellido,
      email: datos.email.toLowerCase(),
      password: hashedPassword,
      telefono: datos.telefono || null,
      role: 'cliente',
      activo: true,
      creadoEn: new Date().toISOString(),
      actualizadoEn: new Date().toISOString(),
    };

    await dynamoDB.put({ TableName: TABLE, Item: cliente }).promise();
    const { password: _, ...clienteSinPassword } = cliente;
    return clienteSinPassword;
  },

  /**
   * Busca un cliente por email (usado en login)
   */
  async buscarPorEmail(email) {
    const result = await dynamoDB.scan({
      TableName: TABLE,
      FilterExpression: 'email = :email',
      ExpressionAttributeValues: { ':email': email.toLowerCase() },
    }).promise();
    return result.Items[0] || null;
  },

  /**
   * Busca un cliente por ID
   */
  async buscarPorId(clienteId) {
    const result = await dynamoDB.get({
      TableName: TABLE,
      Key: { clienteId },
    }).promise();
    if (!result.Item) return null;
    const { password: _, ...clienteSinPassword } = result.Item;
    return clienteSinPassword;
  },

  /**
   * Actualiza campos del cliente
   */
  async actualizar(clienteId, campos) {
    const keys = Object.keys(campos);
    if (keys.length === 0) return null;

    campos.actualizadoEn = new Date().toISOString();
    const UpdateExpression = 'SET ' + keys.map((k) => `#${k} = :${k}`).join(', ');
    const ExpressionAttributeNames = Object.fromEntries(keys.map((k) => [`#${k}`, k]));
    const ExpressionAttributeValues = Object.fromEntries(keys.map((k) => [`:${k}`, campos[k]]));

    const result = await dynamoDB.update({
      TableName: TABLE,
      Key: { clienteId },
      UpdateExpression,
      ExpressionAttributeNames,
      ExpressionAttributeValues,
      ReturnValues: 'ALL_NEW',
    }).promise();

    const { password: _, ...clienteSinPassword } = result.Attributes;
    return clienteSinPassword;
  },

  /**
   * Desactivación lógica del cliente
   */
  async desactivar(clienteId) {
    await dynamoDB.update({
      TableName: TABLE,
      Key: { clienteId },
      UpdateExpression: 'SET activo = :activo, actualizadoEn = :fecha',
      ExpressionAttributeValues: {
        ':activo': false,
        ':fecha': new Date().toISOString(),
      },
    }).promise();
    return true;
  },

  /**
   * Verifica si el email ya está registrado
   */
  async emailExiste(email) {
    const cliente = await ClienteModel.buscarPorEmail(email);
    return !!cliente;
  },
};

module.exports = ClienteModel;
