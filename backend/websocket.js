function setupWebSocket(io) {
  const activeClients = new Map(); // Map pour suivre les clients
  
  io.on('connection', (socket) => {
    const clientId = socket.id;
    const clientInfo = {
      id: clientId,
      connectedAt: new Date(),
      cameras: new Set(),
      userAgent: socket.handshake.headers['user-agent'],
      address: socket.handshake.address
    };
    
    activeClients.set(clientId, clientInfo);
    
    console.log(`📡 Nouveau client connecté: ${clientId}`, {
      userAgent: clientInfo.userAgent,
      address: clientInfo.address
    });

    // Émettre le statut système initial
    socket.emit('system_status', {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      total_cameras: 0,
      active_incidents: 0,
      message: 'Connecté au serveur SIPIP'
    });

    // Gérer la souscription aux caméras
    socket.on('join_camera', (cameraId) => {
      if (cameraId) {
        socket.join(`camera_${cameraId}`);
        clientInfo.cameras.add(cameraId);
        console.log(`📹 Client ${clientId} a rejoint la caméra: ${cameraId}`);
        
        socket.emit('camera_joined', {
          camera_id: cameraId,
          timestamp: new Date().toISOString(),
          message: `Connecté à la caméra ${cameraId}`
        });
      }
    });

    // Gérer la désinscription des caméras
    socket.on('leave_camera', (cameraId) => {
      if (cameraId) {
        socket.leave(`camera_${cameraId}`);
        clientInfo.cameras.delete(cameraId);
        console.log(`📹 Client ${clientId} a quitté la caméra: ${cameraId}`);
      }
    });

    // Reconnaître une alerte
    socket.on('acknowledge_alert', async (data) => {
      const { alertId, userId = 'unknown', notes } = data;
      
      console.log(`⚠️  Alerte ${alertId} reconnue par ${userId}`);
      
      // Mettre à jour la base de données
      const { runQuery } = require('./database');
      try {
        await runQuery(
          'UPDATE alerts SET acknowledged = TRUE, acknowledged_by = ?, acknowledged_at = CURRENT_TIMESTAMP WHERE id = ?',
          [userId, alertId]
        );

        // Émettre la confirmation
        io.emit('alert_acknowledged', {
          alertId,
          acknowledged_by: userId,
          acknowledged_at: new Date().toISOString(),
          notes
        });
        
        socket.emit('acknowledgment_success', {
          alertId,
          message: 'Alerte reconnue avec succès'
        });
      } catch (error) {
        console.error('Error acknowledging alert:', error);
        socket.emit('acknowledgment_error', {
          alertId,
          error: 'Erreur lors de la reconnaissance de l\'alerte'
        });
      }
    });

    // Requête de statut
    socket.on('get_status', () => {
      const status = {
        server_time: new Date().toISOString(),
        uptime: process.uptime(),
        connected_clients: activeClients.size,
        your_cameras: Array.from(clientInfo.cameras),
        websocket_status: 'connected'
      };
      socket.emit('status_response', status);
    });

    // Ping/Pong pour maintenir la connexion
    socket.on('ping', () => {
      socket.emit('pong', { timestamp: new Date().toISOString() });
    });

    // Gérer la déconnexion
    socket.on('disconnect', (reason) => {
      console.log(`📡 Client déconnecté: ${clientId}`, { reason });
      activeClients.delete(clientId);
      
      // Émettre la mise à jour du nombre de clients
      io.emit('client_count', { count: activeClients.size });
    });

    // Gérer les erreurs de connexion
    socket.on('error', (error) => {
      console.error(`Erreur WebSocket pour le client ${clientId}:`, error);
    });
  });

  // Émettre périodiquement le statut système
  setInterval(() => {
    const systemStatus = {
      timestamp: new Date().toISOString(),
      connected_clients: activeClients.size,
      memory_usage: process.memoryUsage(),
      uptime: process.uptime()
    };
    
    io.emit('system_heartbeat', systemStatus);
  }, 30000); // Toutes les 30 secondes

  // Vérifier les connexions inactives
  setInterval(() => {
    const now = new Date();
    for (const [clientId, clientInfo] of activeClients) {
      const timeSinceLastActivity = now - clientInfo.lastActivity;
      if (timeSinceLastActivity > 600000) { // 10 minutes d'inactivité
        const socket = io.sockets.sockets.get(clientId);
        if (socket) {
          socket.disconnect(true);
          console.log(`Déconnexion du client inactif: ${clientId}`);
        }
      }
    }
  }, 60000); // Vérifier toutes les minutes

  return io;
}

module.exports = { setupWebSocket };