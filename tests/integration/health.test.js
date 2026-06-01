const request = require('supertest');
const app = require('../../src/app');

describe('GET /api/v1/health', () => {
  it('debe retornar 200 con el estado del servicio', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('cinema-reservas-ms');
    expect(res.body.status).toBe('UP');
  });
});

describe('Rutas no existentes', () => {
  it('debe retornar 404 para rutas desconocidas', async () => {
    const res = await request(app).get('/api/v1/ruta-inexistente');
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
