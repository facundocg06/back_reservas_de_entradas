const ClienteService = require('../services/cliente.service');
const { successResponse, errorResponse } = require('../utils/apiResponse');

const ClienteController = {
  async registrar(req, res, next) {
    try {
      const result = await ClienteService.registrar(req.body);
      return successResponse(res, result, 'Cliente registrado exitosamente', 201);
    } catch (error) { next(error); }
  },

  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const result = await ClienteService.login(email, password);
      return successResponse(res, result, 'Login exitoso');
    } catch (error) { next(error); }
  },

  async obtenerPerfil(req, res, next) {
    try {
      const cliente = await ClienteService.obtenerPerfil(req.user.clienteId);
      return successResponse(res, cliente);
    } catch (error) { next(error); }
  },

  async actualizarPerfil(req, res, next) {
    try {
      const cliente = await ClienteService.actualizarPerfil(req.user.clienteId, req.body);
      return successResponse(res, cliente, 'Perfil actualizado');
    } catch (error) { next(error); }
  },
};

module.exports = ClienteController;
