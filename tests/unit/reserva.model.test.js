const ReservaModel = require('../../src/models/reserva.model');

jest.mock('../../src/config/dynamodb', () => ({
  dynamoDB: {
    put: jest.fn().mockReturnValue({ promise: () => Promise.resolve() }),
    get: jest.fn(),
    query: jest.fn(),
    update: jest.fn(),
    scan: jest.fn(),
  },
}));

describe('ReservaModel', () => {
  it('debe tener los estados correctamente definidos', () => {
    expect(ReservaModel.ESTADOS).toMatchObject({
      PENDIENTE: 'PENDIENTE',
      CONFIRMADA: 'CONFIRMADA',
      PAGADA: 'PAGADA',
      CANCELADA: 'CANCELADA',
      EXPIRADA: 'EXPIRADA',
    });
  });

  it('debe crear una reserva con los campos correctos', async () => {
    const { dynamoDB } = require('../../src/config/dynamodb');
    dynamoDB.put.mockReturnValue({ promise: () => Promise.resolve() });

    const datos = {
      clienteId: 'cli-1',
      funcionId: 'func-1',
      peliculaId: 'peli-1',
      salaId: 'sala-1',
      butacas: [{ fila: 'A', numero: 1, tipo: 'ESTANDAR', precio: 15 }],
      precioTotal: 15,
      canalOrigen: 'APP',
    };

    const reserva = await ReservaModel.crear(datos);

    expect(reserva).toHaveProperty('reservaId');
    expect(reserva.estado).toBe('PENDIENTE');
    expect(reserva.clienteId).toBe('cli-1');
    expect(reserva.cantidadEntradas).toBe(1);
    expect(reserva).toHaveProperty('expiraEn'); // Debe expirar en 15 min
  });
});
