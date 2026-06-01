const jwt = require('jsonwebtoken');
const { AppError } = require('./errorHandler');

/**
 * Verifica el JWT enviado en el header Authorization
 */
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Token de acceso requerido', 401));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Verifica la API Key para comunicación interna entre microservicios
 */
const verifyApiKey = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== process.env.CINEMA_CORE_API_KEY) {
    return next(new AppError('API Key inválida o ausente', 403));
  }
  next();
};

/**
 * Middleware para roles: verifyRole('admin') o verifyRole(['admin', 'staff'])
 */
const verifyRole = (...roles) => {
  const allowed = roles.flat();
  return (req, res, next) => {
    if (!req.user || !allowed.includes(req.user.role)) {
      return next(new AppError('No tienes permisos para esta acción', 403));
    }
    next();
  };
};

module.exports = { verifyToken, verifyApiKey, verifyRole };
