# 🎬 Cinema Reservas MS

**Microservicio de Reservas y Ventas de Entradas**  
Sistema Integral para Cinema — Grupo #17 | UAGRM | Ingeniería de Software II

---

## Arquitectura

Este microservicio implementa la gestión completa del ciclo de reservas y ventas del complejo cinematográfico, comunicándose con el **Módulo Core** (Spring Boot/GraphQL) y con servicios externos de pago y notificación.

```
┌─────────────────────────────────────────────────────────┐
│              cinema-reservas-ms (Node.js)               │
│                                                         │
│  Clientes → Reservas → Pagos (Stripe) → Entradas QR    │
│                   ↓            ↓                        │
│            Gmail (confirm)   n8n (WhatsApp)             │
│                   ↓                                     │
│              DynamoDB (persistencia)                    │
└─────────────────────────────────────────────────────────┘
```

## Módulos

| Módulo | Responsabilidad |
|--------|----------------|
| **Clientes** | Registro, autenticación JWT, perfil |
| **Reservas** | Crear, consultar, cancelar — verifica disponibilidad con Core |
| **Pagos** | Integración Stripe + webhooks + reembolsos |
| **Entradas** | Generación de QR tras pago, validación en taquilla |
| **Notificaciones** | Gmail (confirmación, cancelación) + n8n/WhatsApp |

## Stack

- **Runtime:** Node.js 20 + Express 4
- **Base de datos:** AWS DynamoDB
- **Pagos:** Stripe
- **Notificaciones:** Nodemailer (Gmail) + n8n (WhatsApp)
- **Auth:** JWT (jsonwebtoken)
- **Seguridad:** Helmet, CORS, Rate Limiting
- **Testing:** Jest + Supertest
- **Contenedores:** Docker + Docker Compose

## Endpoints principales

### Clientes
```
POST   /api/v1/clientes/registro
POST   /api/v1/clientes/login
GET    /api/v1/clientes/perfil       🔒
PATCH  /api/v1/clientes/perfil       🔒
```

### Reservas
```
POST   /api/v1/reservas              🔒
GET    /api/v1/reservas              🔒
GET    /api/v1/reservas/:id          🔒
PATCH  /api/v1/reservas/:id/cancelar 🔒
```

### Pagos
```
POST   /api/v1/pagos/reservas/:id/iniciar    🔒
POST   /api/v1/pagos/reservas/:id/reembolso  🔒
POST   /api/v1/pagos/webhook/stripe          (Stripe webhook)
```

### Entradas
```
GET    /api/v1/entradas/mis-entradas          🔒
GET    /api/v1/entradas/reserva/:reservaId    🔒
PATCH  /api/v1/entradas/:id/validar           🔒 (staff/admin)
```

## Instalación y ejecución

### Con Docker (recomendado)
```bash
cp .env.example .env
# Configura las variables en .env

docker-compose up -d
```

### Local
```bash
npm install
cp .env.example .env
# Configura variables de entorno

# DynamoDB Local (requiere Java)
npm run start:dynamo   # o inicia DynamoDB Local manualmente

npm run dev
```

## Tests
```bash
npm test                # Todos los tests
npm run test:unit       # Solo unitarios
npm run test:integration # Solo integración
npm run test:coverage   # Con reporte de cobertura
```

## Variables de entorno

Ver `.env.example` para la lista completa y documentada.

## Flujo principal de reserva

```
1. Cliente se registra/loguea → JWT
2. Selecciona función y butacas → POST /reservas
   ↳ Verifica disponibilidad con Cinema Core
   ↳ Reserva expira en 15 minutos si no se paga
3. Inicia pago → POST /pagos/reservas/:id/iniciar
   ↳ Stripe crea PaymentIntent, retorna clientSecret
4. Frontend completa el pago con Stripe.js
5. Stripe llama al webhook → /pagos/webhook/stripe
   ↳ Se generan entradas QR
   ↳ Se envía email de confirmación (Gmail)
   ↳ Se notifica por WhatsApp (n8n)
6. Cliente presenta QR en taquilla → PATCH /entradas/:id/validar
```

---
**Universidad Autónoma Gabriel René Moreno | FICCT | 2025**
