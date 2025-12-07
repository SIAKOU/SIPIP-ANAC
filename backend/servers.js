const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// Import des modules personnalisés
const { setupDatabase, db } = require('./database');
const { setupRoutes } = require('./routes');
const { setupWebSocket } = require('./websocket');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

// Initialisation de l'application
const app = express();
const server = http.createServer(app);

// Configuration CORS plus stricte
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? [process.env.FRONTEND_URL || 'http://localhost:3000'] 
    : ['http://localhost:3000', 'http://localhost:3001'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true,
  optionsSuccessStatus: 200
};

// Middleware de sécurité
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:", "https:"],
      connectSrc: ["'self'", "ws:", "wss:"]
    }
  },
  crossOriginEmbedderPolicy: false
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Limite chaque IP à 1000 requêtes par fenêtre
  message: 'Trop de requêtes depuis cette IP, veuillez réessayer plus tard.'
});
app.use('/api/', limiter);

// Middleware
app.use(cors(corsOptions));
app.use(compression());
app.use(morgan('combined', {
  stream: fs.createWriteStream(path.join(__dirname, '../storage/logs/access.log'), { flags: 'a' })
}));
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Servir les fichiers statiques
app.use('/storage', express.static(path.join(__dirname, '../storage'), {
  maxAge: '1d',
  setHeaders: (res, filepath) => {
    if (filepath.endsWith('.mp4')) {
      res.setHeader('Content-Type', 'video/mp4');
    } else if (filepath.endsWith('.jpg') || filepath.endsWith('.jpeg')) {
      res.setHeader('Content-Type', 'image/jpeg');
    } else if (filepath.endsWith('.png')) {
      res.setHeader('Content-Type', 'image/png');
    }
  }
}));

// Configuration WebSocket
const io = socketIo(server, {
  cors: corsOptions,
  transports: ['websocket', 'polling'],
  pingTimeout: 60000,
  pingInterval: 25000,
  maxHttpBufferSize: 1e8 // 100MB pour les images
});

// Initialiser la base de données
setupDatabase();

// Routes API
app.use('/api', setupRoutes(io));

// Route de santé détaillée
app.get('/health', (req, res) => {
  const healthCheck = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    database: 'connected',
    websocket: io.engine.clientsCount,
    version: '2.1.0',
    environment: process.env.NODE_ENV
  };
  res.json(healthCheck);
});

// Documentation API
app.get('/api-docs', (req, res) => {
  const docs = {
    endpoints: {
      cameras: {
        GET: '/api/cameras - Liste toutes les caméras',
        POST: '/api/cameras - Ajoute une caméra',
        PUT: '/api/cameras/:id - Met à jour une caméra',
        DELETE: '/api/cameras/:id - Supprime une caméra'
      },
      incidents: {
        GET: '/api/incidents - Liste tous les incidents',
        GET_ONE: '/api/incidents/:id - Détails d\'un incident',
        PUT: '/api/incidents/:id - Met à jour un incident',
        POST: '/api/incidents/search - Recherche avancée',
        GET_STATS: '/api/incidents/stats - Statistiques des incidents'
      },
      alerts: {
        GET: '/api/alerts - Liste toutes les alertes',
        POST: '/api/alerts - Crée une alerte',
        PUT: '/api/alerts/:id/acknowledge - Reconnaît une alerte'
      },
      streaming: {
        POST: '/api/stream/frame - Envoie un frame pour streaming',
        POST: '/api/stream/snapshot - Capture instantanée'
      },
      system: {
        GET: '/api/system/info - Informations système',
        GET: '/api/system/logs - Logs système',
        POST: '/api/system/backup - Sauvegarde manuelle'
      }
    },
    websocket: {
      events: {
        connect: 'Connexion au serveur',
        disconnect: 'Déconnexion',
        'join_camera': 'Rejoindre une caméra spécifique',
        'leave_camera': 'Quitter une caméra',
        'frame_update': 'Mise à jour de frame en temps réel',
        'new_incident': 'Nouvel incident détecté',
        'alert_acknowledged': 'Alerte reconnue',
        'system_status': 'Statut système',
        'camera_status': 'Statut caméra'
      }
    }
  };
  res.json(docs);
});

// Configurer WebSocket
setupWebSocket(io);

// Gestion des erreurs
app.use(notFoundHandler);
app.use(errorHandler);

// Servir le frontend en production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend/dashboard/build')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/dashboard/build/index.html'));
  });
}

// Gestion de l'arrêt propre
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

function gracefulShutdown() {
  console.log('Début de l\'arrêt gracieux...');
  
  // Fermer le serveur
  server.close(() => {
    console.log('Serveur HTTP fermé');
    
    // Fermer la base de données
    if (db) {
      db.close((err) => {
        if (err) {
          console.error('Erreur lors de la fermeture de la base de données:', err.message);
        } else {
          console.log('Base de données fermée');
        }
        process.exit(0);
      });
    } else {
      process.exit(0);
    }
  });

  // Forcer l'arrêt après 10 secondes
  setTimeout(() => {
    console.error('Arrêt forcé après timeout');
    process.exit(1);
  }, 10000);
}

// Démarrer le serveur
const PORT = process.env.BACKEND_PORT || 4002;
const HOST = process.env.BACKEND_HOST || '0.0.0.0';

server.listen(PORT, HOST, () => {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║                  SIPIP BACKEND SERVER v2.1              ║
║               Système de Sécurité Aéroport              ║
╚══════════════════════════════════════════════════════════╝
  
📡 Serveur démarré sur: http://${HOST}:${PORT}
🔗 API Documentation: http://${HOST}:${PORT}/api-docs
📊 Health Check: http://${HOST}:${PORT}/health
📡 WebSocket: ws://${HOST}:${PORT}
📁 Storage: http://${HOST}:${PORT}/storage

📊 Environnement: ${process.env.NODE_ENV || 'development'}
💾 Base de données: ${__dirname}/../storage/database/sipip.db
📝 Logs: ${__dirname}/../storage/logs/
  
  `);
});

module.exports = { app, server, io };