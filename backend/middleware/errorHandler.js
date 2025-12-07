function notFoundHandler(req, res, next) {
  const error = new Error(`Route non trouvée - ${req.originalUrl}`);
  error.status = 404;
  next(error);
}

function errorHandler(err, req, res, next) {
  const statusCode = err.status || 500;
  
  // Log l'erreur
  console.error(`[${new Date().toISOString()}] Erreur: ${err.message}`, {
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    body: req.body,
    params: req.params
  });

  // Enregistrer dans la base de données
  const { runQuery } = require('../database');
  runQuery(
    'INSERT INTO system_logs (level, module, message, data) VALUES (?, ?, ?, ?)',
    ['error', 'api', err.message, JSON.stringify({
      url: req.originalUrl,
      method: req.method,
      statusCode,
      stack: process.env.NODE_ENV === 'production' ? undefined : err.stack
    })]
  ).catch(dbError => {
    console.error('Erreur lors de l\'enregistrement du log:', dbError);
  });

  // Réponse à l'utilisateur
  res.status(statusCode).json({
    success: false,
    error: process.env.NODE_ENV === 'production' 
      ? 'Une erreur est survenue'
      : err.message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};