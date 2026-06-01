const ClienteService = require('../../src/services/cliente.service');
const ClienteModel = require('../../src/models/cliente.model');
const bcrypt = require('bcryptjs');

// Mocks
jest.mock('../../src/models/cliente.model');
jest.mock('../../src/config/dynamodb', () => ({
  dynamoDB: { put: jest.fn(), get: jest.fn(), scan: jest.fn(), update: jest.fn() },
}));

describe('ClienteService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('registrar()', () => {
    it('debe registrar un nuevo cliente y retornar token', async () => {
      ClienteModel.emailExiste.mockResolvedValue(false);
      ClienteModel.crear.mockResolvedValue({
        clienteId: 'uuid-123',
        nombre: 'Juan',
        apellido: 'Pérez',
        email: 'juan@test.com',
        role: 'cliente',
        activo: true,
      });

      const result = await ClienteService.registrar({
        nombre: 'Juan',
        apellido: 'Pérez',
        email: 'juan@test.com',
        password: 'Password123',
      });

      expect(result).toHaveProperty('token');
      expect(result.cliente.email).toBe('juan@test.com');
      expect(ClienteModel.crear).toHaveBeenCalledTimes(1);
    });

    it('debe lanzar error si el email ya está registrado', async () => {
      ClienteModel.emailExiste.mockResolvedValue(true);

      await expect(
        ClienteService.registrar({ email: 'existe@test.com', password: '12345678' })
      ).rejects.toThrow('El email ya está registrado');
    });
  });

  describe('login()', () => {
    it('debe retornar cliente y token si las credenciales son válidas', async () => {
      const hashedPassword = await bcrypt.hash('Password123', 12);
      ClienteModel.buscarPorEmail.mockResolvedValue({
        clienteId: 'uuid-456',
        email: 'juan@test.com',
        password: hashedPassword,
        role: 'cliente',
        activo: true,
      });

      const result = await ClienteService.login('juan@test.com', 'Password123');
      expect(result).toHaveProperty('token');
      expect(result.cliente).not.toHaveProperty('password');
    });

    it('debe lanzar error si el cliente no existe', async () => {
      ClienteModel.buscarPorEmail.mockResolvedValue(null);
      await expect(ClienteService.login('noexiste@test.com', '1234')).rejects.toThrow('Credenciales inválidas');
    });
  });
});
