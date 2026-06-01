const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const ClienteModel = require('../models/cliente.model');
const { AppError } = require('../middlewares/errorHandler');

const ClienteService = {
  /**
   * Registra un nuevo cliente
   */
  async registrar(datos) {
    const existe = await ClienteModel.emailExiste(datos.email);
    if (existe) throw new AppError('El email ya está registrado', 409);

    const cliente = await ClienteModel.crear(datos);
    const token = ClienteService._generarToken(cliente);
    return { cliente, token };
  },

  /**
   * Autentica al cliente y retorna JWT
   */
  async login(email, password) {
    const cliente = await ClienteModel.buscarPorEmail(email);
    if (!cliente) throw new AppError('Credenciales inválidas', 401);
    if (!cliente.activo) throw new AppError('Cuenta desactivada. Contacta soporte.', 403);

    const passwordValido = await bcrypt.compare(password, cliente.password);
    if (!passwordValido) throw new AppError('Credenciales inválidas', 401);

    const { password: _, ...clienteSinPassword } = cliente;
    const token = ClienteService._generarToken(clienteSinPassword);
    return { cliente: clienteSinPassword, token };
  },

  /**
   * Obtiene el perfil del cliente autenticado
   */
  async obtenerPerfil(clienteId) {
    const cliente = await ClienteModel.buscarPorId(clienteId);
    if (!cliente) throw new AppError('Cliente no encontrado', 404);
    return cliente;
  },

  /**
   * Actualiza datos del perfil (no permite cambiar email ni role)
   */
  async actualizarPerfil(clienteId, datos) {
    const camposPermitidos = ['nombre', 'apellido', 'telefono'];
    const camposActualizar = {};
    for (const campo of camposPermitidos) {
      if (datos[campo] !== undefined) camposActualizar[campo] = datos[campo];
    }

    if (Object.keys(camposActualizar).length === 0) {
      throw new AppError('No hay campos válidos para actualizar', 400);
    }

    return ClienteModel.actualizar(clienteId, camposActualizar);
  },

  /**
   * Genera un JWT firmado
   */
  _generarToken(cliente) {
    return jwt.sign(
      { clienteId: cliente.clienteId, email: cliente.email, role: cliente.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
  },
};

module.exports = ClienteService;
