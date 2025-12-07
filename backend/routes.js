const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const fs = require('fs');
const path = require('path');
const { db, runQuery, getQuery, allQuery } = require('./database');

function setupRoutes(io) {
  const router = express.Router();

  // ==================== CAMERAS ====================
  router.get('/cameras', async (req, res) => {
    try {
      const cameras = await allQuery('SELECT * FROM cameras ORDER BY priority, name');
      res.json(cameras);
    } catch (error) {
      console.error('Error fetching cameras:', error);
      res.status(500).json({ error: 'Erreur lors de la récupération des caméras' });
    }
  });

  router.get('/cameras/:id', 
    param('id').isString().notEmpty(),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      try {
        const camera = await getQuery('SELECT * FROM cameras WHERE id = ?', [req.params.id]);
        if (!camera) {
          return res.status(404).json({ error: 'Caméra non trouvée' });
        }
        res.json(camera);
      } catch (error) {
        console.error('Error fetching camera:', error);
        res.status(500).json({ error: 'Erreur serveur' });
      }
    }
  );

  router.post('/cameras',
    body('id').isString().notEmpty(),
    body('name').isString().notEmpty(),
    body('url').isString().notEmpty(),
    body('type').isIn(['rtsp', 'http']),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      try {
        const { id, name, url, type, http_url, location, priority, enabled } = req.body;
        
        await runQuery(
          `INSERT OR REPLACE INTO cameras 
           (id, name, url, type, http_url, location, priority, enabled, updated_at) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
          [id, name, url, type, http_url || '', location || '', priority || 1, enabled !== false]
        );

        // Notifier via WebSocket
        io.emit('camera_updated', { id, action: 'created' });
        
        res.json({ 
          success: true, 
          message: 'Caméra enregistrée avec succès',
          camera: { id, name, url, type, status: 'offline' }
        });
      } catch (error) {
        console.error('Error saving camera:', error);
        res.status(500).json({ error: 'Erreur lors de l\'enregistrement de la caméra' });
      }
    }
  );

  router.put('/cameras/:id', 
    param('id').isString().notEmpty(),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      try {
        const { id } = req.params;
        const updates = req.body;
        
        // Construire dynamiquement la requête
        const fields = [];
        const values = [];
        
        for (const [key, value] of Object.entries(updates)) {
          if (key !== 'id') {
            fields.push(`${key} = ?`);
            values.push(value);
          }
        }
        
        if (fields.length === 0) {
          return res.status(400).json({ error: 'Aucune donnée à mettre à jour' });
        }
        
        fields.push('updated_at = CURRENT_TIMESTAMP');
        values.push(id);
        
        const sql = `UPDATE cameras SET ${fields.join(', ')} WHERE id = ?`;
        await runQuery(sql, values);

        // Notifier via WebSocket
        io.emit('camera_updated', { id, action: 'updated' });
        
        res.json({ success: true, message: 'Caméra mise à jour avec succès' });
      } catch (error) {
        console.error('Error updating camera:', error);
        res.status(500).json({ error: 'Erreur lors de la mise à jour de la caméra' });
      }
    }
  );

  router.delete('/cameras/:id', 
    param('id').isString().notEmpty(),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      try {
        const { id } = req.params;
        await runQuery('DELETE FROM cameras WHERE id = ?', [id]);

        // Notifier via WebSocket
        io.emit('camera_updated', { id, action: 'deleted' });
        
        res.json({ success: true, message: 'Caméra supprimée avec succès' });
      } catch (error) {
        console.error('Error deleting camera:', error);
        res.status(500).json({ error: 'Erreur lors de la suppression de la caméra' });
      }
    }
  );

  // ==================== INCIDENTS ====================
  router.get('/incidents', async (req, res) => {
    try {
      const { 
        limit = 50, 
        offset = 0, 
        status, 
        camera_id,
        start_date,
        end_date,
        min_danger_level,
        sort_by = 'timestamp',
        sort_order = 'DESC'
      } = req.query;

      let query = `
        SELECT i.*, c.name as camera_name, c.location 
        FROM incidents i
        LEFT JOIN cameras c ON i.camera_id = c.id
        WHERE 1=1
      `;
      const params = [];

      if (status) {
        query += ' AND i.status = ?';
        params.push(status);
      }

      if (camera_id) {
        query += ' AND i.camera_id = ?';
        params.push(camera_id);
      }

      if (start_date) {
        query += ' AND i.timestamp >= ?';
        params.push(start_date);
      }

      if (end_date) {
        query += ' AND i.timestamp <= ?';
        params.push(end_date);
      }

      if (min_danger_level) {
        query += ' AND i.danger_level >= ?';
        params.push(parseInt(min_danger_level));
      }

      query += ` ORDER BY i.${sort_by} ${sort_order} LIMIT ? OFFSET ?`;
      params.push(parseInt(limit), parseInt(offset));

      const incidents = await allQuery(query, params);
      
      // Compter le total pour la pagination
      const countQuery = query.replace(/SELECT i\.\*, c\.name as camera_name, c\.location/, 'SELECT COUNT(*) as total');
      const countResult = await getQuery(countQuery.split('LIMIT')[0], params.slice(0, -2));
      
      res.json({
        incidents,
        pagination: {
          total: countResult.total,
          limit: parseInt(limit),
          offset: parseInt(offset),
          hasMore: countResult.total > parseInt(offset) + parseInt(limit)
        }
      });
    } catch (error) {
      console.error('Error fetching incidents:', error);
      res.status(500).json({ error: 'Erreur lors de la récupération des incidents' });
    }
  });

  router.get('/incidents/:id', 
    param('id').isInt(),
    async (req, res) => {
      try {
        const incident = await getQuery(`
          SELECT i.*, c.name as camera_name, c.location, c.url as camera_url
          FROM incidents i
          LEFT JOIN cameras c ON i.camera_id = c.id
          WHERE i.id = ?
        `, [req.params.id]);

        if (!incident) {
          return res.status(404).json({ error: 'Incident non trouvé' });
        }

        // Récupérer les détections associées
        const detections = await allQuery(
          'SELECT * FROM detections WHERE incident_id = ? ORDER BY timestamp',
          [req.params.id]
        );

        // Récupérer les alertes associées
        const alerts = await allQuery(
          'SELECT * FROM alerts WHERE incident_id = ? ORDER BY timestamp',
          [req.params.id]
        );

        res.json({
          ...incident,
          detections,
          alerts
        });
      } catch (error) {
        console.error('Error fetching incident:', error);
        res.status(500).json({ error: 'Erreur serveur' });
      }
    }
  );

  router.post('/alerts', async (req, res) => {
    try {
      const {
        incident_id,
        camera_id,
        timestamp = new Date().toISOString(),
        objects_detected = [],
        danger_level = 1,
        video_path,
        screenshot_paths = [],
        gemini_analysis,
        metadata = {}
      } = req.body;

      // Générer un ID d'incident unique
      const generatedIncidentId = `inc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const result = await runQuery(
        `INSERT INTO incidents 
         (incident_id, camera_id, timestamp, objects_detected, danger_level, 
          video_path, screenshot_paths, gemini_analysis, metadata, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          generatedIncidentId,
          camera_id,
          timestamp,
          JSON.stringify(objects_detected),
          Math.min(Math.max(danger_level, 1), 10),
          video_path || '',
          JSON.stringify(screenshot_paths),
          gemini_analysis || '',
          JSON.stringify(metadata),
          'active'
        ]
      );

      const incidentId = result.id;

      // Créer l'alerte
      await runQuery(
        'INSERT INTO alerts (incident_id, type, message, severity) VALUES (?, ?, ?, ?)',
        [
          incidentId,
          'danger_detected',
          `Incident détecté sur la caméra ${camera_id}`,
          danger_level >= 7 ? 'critical' : danger_level >= 4 ? 'high' : 'medium'
        ]
      );

      // Enregistrer les détections si fournies
      if (objects_detected && objects_detected.length > 0) {
        const detectionPromises = objects_detected.map((det, index) => 
          runQuery(
            'INSERT INTO detections (incident_id, camera_id, timestamp, class_name, confidence, bbox, frame_index) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [
              incidentId,
              camera_id,
              timestamp,
              det.class_name || det.class,
              det.confidence || 0.5,
              JSON.stringify(det.bbox || []),
              index
            ]
          )
        );
        await Promise.all(detectionPromises);
      }

      // Broadcast via WebSocket
      const incidentData = {
        id: incidentId,
        incident_id: generatedIncidentId,
        camera_id,
        timestamp,
        objects_detected,
        danger_level,
        video_path,
        screenshot_paths,
        gemini_analysis
      };

      io.emit('new_incident', incidentData);
      io.to(`camera_${camera_id}`).emit('camera_alert', incidentData);

      res.json({
        success: true,
        message: 'Alerte enregistrée avec succès',
        incident_id: incidentId,
        generated_incident_id: generatedIncidentId,
        timestamp
      });
    } catch (error) {
      console.error('Error saving alert:', error);
      res.status(500).json({ 
        error: 'Erreur lors de l\'enregistrement de l\'alerte',
        details: error.message 
      });
    }
  });

  router.put('/incidents/:id/status',
    param('id').isInt(),
    body('status').isIn(['active', 'resolved', 'false_alarm', 'investigating']),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      try {
        const { id } = req.params;
        const { status, notes } = req.body;
        
        await runQuery(
          'UPDATE incidents SET status = ?, end_time = CURRENT_TIMESTAMP, duration = CAST((julianday(CURRENT_TIMESTAMP) - julianday(timestamp)) * 86400 AS INTEGER) WHERE id = ?',
          [status, id]
        );

        // Enregistrer l'action dans les logs
        await runQuery(
          'INSERT INTO system_logs (level, module, message, data) VALUES (?, ?, ?, ?)',
          ['info', 'incidents', `Incident ${id} mis à jour: ${status}`, JSON.stringify({ notes })]
        );

        io.emit('incident_updated', { id, status, updated_at: new Date().toISOString() });
        
        res.json({ success: true, message: `Incident marqué comme ${status}` });
      } catch (error) {
        console.error('Error updating incident:', error);
        res.status(500).json({ error: 'Erreur lors de la mise à jour de l\'incident' });
      }
    }
  );

  // ==================== STATISTIQUES ====================
  router.get('/incidents/stats', async (req, res) => {
    try {
      const { period = 'day', camera_id } = req.query;
      console.log('--- /incidents/stats route hit ---');
      console.log('Received period:', period);
      
      let interval;
      switch (period) {
        case 'hour': 
          interval = '1 hour'; 
          console.log('Period resolved to: hour');
          break;
        case 'day': 
          interval = '1 day'; 
          console.log('Period resolved to: day');
          break;
        case 'week': 
          interval = '7 days'; 
          console.log('Period resolved to: week');
          break;
        case 'month': 
          interval = '30 days'; 
          console.log('Period resolved to: month');
          break;
        case 'last_30_days': 
          interval = '30 days'; 
          console.log('Period resolved to: last_30_days');
          break; // Explicitly handle this
        default: 
          interval = '1 day'; // Default to day if invalid period
          console.log('Invalid period received, defaulting to: day');
      }

      const cameraFilter = camera_id ? 'AND camera_id = ?' : '';
      const params = camera_id ? [camera_id] : [];

      const stats = await allQuery(`
        SELECT 
          DATE(timestamp) as date,
          COUNT(*) as total_incidents,
          AVG(danger_level) as avg_danger_level,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_incidents,
          SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved_incidents,
          GROUP_CONCAT(DISTINCT camera_id) as cameras_involved
        FROM incidents 
        WHERE timestamp >= datetime('now', '-${interval}')
        ${cameraFilter}
        GROUP BY DATE(timestamp)
        ORDER BY date DESC
      `, params);

      const totalStats = await getQuery(`
        SELECT 
          COUNT(*) as total,
          AVG(danger_level) as avg_danger,
          MAX(danger_level) as max_danger,
          MIN(danger_level) as min_danger,
          COUNT(DISTINCT camera_id) as cameras_involved
        FROM incidents
        WHERE timestamp >= datetime('now', '-${interval}')
        ${cameraFilter}
      `, params);

      const hourlyDistribution = await allQuery(`
        SELECT 
          strftime('%H', timestamp) as hour,
          COUNT(*) as count
        FROM incidents
        WHERE timestamp >= datetime('now', '-${interval}')
        ${cameraFilter}
        GROUP BY hour
        ORDER BY hour
      `, params);

      const classDistribution = await allQuery(`
        SELECT 
          json_extract(value, '$.class_name') as class_name,
          COUNT(*) as count
        FROM incidents,
        json_each(objects_detected)
        WHERE timestamp >= datetime('now', '-${interval}')
        ${cameraFilter}
        GROUP BY class_name
        ORDER BY count DESC
        LIMIT 10
      `, params);

      res.json({
        period_stats: stats,
        total_stats: totalStats,
        hourly_distribution: hourlyDistribution,
        class_distribution: classDistribution,
        period: interval,
        generated_at: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
      res.status(500).json({ error: 'Erreur lors de la récupération des statistiques' });
    }
  });

  // ==================== STREAMING ====================
  router.post('/stream/frame', async (req, res) => {
    try {
      const { frame, detections = [], timestamp, camera_id, stats = {} } = req.body;

      if (!frame || !camera_id) {
        return res.status(400).json({ error: 'Données de frame incomplètes' });
      }

      // Mettre à jour le statut de la caméra
      await runQuery(
        'UPDATE cameras SET status = ?, last_ping = CURRENT_TIMESTAMP WHERE id = ?',
        ['online', camera_id]
      );

      // Préparer les données pour le broadcast
      const frameData = {
        camera_id,
        timestamp: timestamp || new Date().toISOString(),
        detections: Array.isArray(detections) ? detections : [],
        stats: {
          fps: stats.fps || 0,
          latency: stats.latency || 0,
          objects: detections.length,
          ...stats
        }
      };

      // Broadcast via WebSocket
      io.emit('frame_update', frameData);
      io.to(`camera_${camera_id}`).emit('camera_frame', frameData);

      res.json({ 
        success: true, 
        received: true,
        timestamp: frameData.timestamp,
        objects_detected: detections.length
      });
    } catch (error) {
      console.error('Error processing frame:', error);
      res.status(500).json({ error: 'Erreur lors du traitement du frame' });
    }
  });

  router.post('/stream/snapshot', async (req, res) => {
    try {
      const { camera_id, image_base64, timestamp } = req.body;

      if (!image_base64 || !camera_id) {
        return res.status(400).json({ error: 'Données d\'image manquantes' });
      }

      // Sauvegarder l'image
      const snapshotsDir = path.join(__dirname, '../storage/snapshots');
      if (!fs.existsSync(snapshotsDir)) {
        fs.mkdirSync(snapshotsDir, { recursive: true });
      }

      const filename = `snapshot_${camera_id}_${Date.now()}.jpg`;
      const filepath = path.join(snapshotsDir, filename);

      // Convertir base64 en image
      const base64Data = image_base64.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');
      
      fs.writeFileSync(filepath, buffer);

      // Enregistrer dans la base de données
      await runQuery(
        'INSERT INTO system_logs (level, module, message, data) VALUES (?, ?, ?, ?)',
        ['info', 'snapshots', `Snapshot capturé: ${filename}`, JSON.stringify({ camera_id, filepath })]
      );

      // Broadcast via WebSocket
      io.to(`camera_${camera_id}`).emit('snapshot_captured', {
        camera_id,
        filename,
        filepath: `/storage/snapshots/${filename}`,
        timestamp: timestamp || new Date().toISOString()
      });

      res.json({
        success: true,
        message: 'Snapshot capturé avec succès',
        filename,
        filepath: `/storage/snapshots/${filename}`
      });
    } catch (error) {
      console.error('Error saving snapshot:', error);
      res.status(500).json({ error: 'Erreur lors de la capture du snapshot' });
    }
  });

  // ==================== SYSTÈME ====================
  router.get('/system/info', async (req, res) => {
    try {
      const systemInfo = {
        node_version: process.version,
        platform: process.platform,
        arch: process.arch,
        memory: process.memoryUsage(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        database_size: 0,
        storage_usage: {}
      };

      // Calculer la taille de la base de données
      const dbStats = fs.statSync(path.join(__dirname, '../storage/database/sipip.db'));
      systemInfo.database_size = dbStats.size;

      // Calculer l'utilisation du stockage
      const storageDir = path.join(__dirname, '../storage');
      const calculateSize = (dir) => {
        let size = 0;
        if (fs.existsSync(dir)) {
          const files = fs.readdirSync(dir, { withFileTypes: true });
          for (const file of files) {
            const filePath = path.join(dir, file.name);
            if (file.isDirectory()) {
              size += calculateSize(filePath);
            } else {
              size += fs.statSync(filePath).size;
            }
          }
        }
        return size;
      };

      systemInfo.storage_usage = {
        videos: calculateSize(path.join(storageDir, 'videos')),
        snapshots: calculateSize(path.join(storageDir, 'snapshots')),
        logs: calculateSize(path.join(storageDir, 'logs')),
        database: calculateSize(path.join(storageDir, 'database'))
      };

      // Statistiques des incidents
      const incidentStats = await getQuery(`
        SELECT 
          COUNT(*) as total_incidents,
          COUNT(CASE WHEN status = 'active' THEN 1 END) as active_incidents,
          COUNT(DISTINCT camera_id) as cameras_with_incidents,
          AVG(danger_level) as avg_danger_level
        FROM incidents
        WHERE timestamp >= datetime('now', '-7 days')
      `);

      // Statistiques des caméras
      const cameraStats = await getQuery(`
        SELECT 
          COUNT(*) as total_cameras,
          COUNT(CASE WHEN status = 'online' THEN 1 END) as online_cameras,
          COUNT(CASE WHEN enabled = 1 THEN 1 END) as enabled_cameras
        FROM cameras
      `);

      res.json({
        system: systemInfo,
        statistics: {
          incidents: incidentStats,
          cameras: cameraStats,
          websocket_clients: io.engine.clientsCount
        },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error getting system info:', error);
      res.status(500).json({ error: 'Erreur lors de la récupération des informations système' });
    }
  });

  router.get('/system/logs', async (req, res) => {
    try {
      const { level, module, limit = 100, offset = 0 } = req.query;
      
      let query = 'SELECT * FROM system_logs WHERE 1=1';
      const params = [];

      if (level) {
        query += ' AND level = ?';
        params.push(level);
      }

      if (module) {
        query += ' AND module = ?';
        params.push(module);
      }

      query += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const logs = await allQuery(query, params);
      res.json(logs);
    } catch (error) {
      console.error('Error fetching logs:', error);
      res.status(500).json({ error: 'Erreur lors de la récupération des logs' });
    }
  });


  router.post('/system/backup', async (req, res) => {
    try {
      const { type = 'database' } = req.body;
      
      if (type === 'database') {
        const backupPath = await require('./database').backupDatabase();
        res.json({
          success: true,
          message: 'Sauvegarde de la base de données créée',
          backup_path: backupPath
        });
      } else {
        res.status(400).json({ error: 'Type de sauvegarde non supporté' });
      }
    } catch (error) {
      console.error('Error creating backup:', error);
      res.status(500).json({ error: 'Erreur lors de la création de la sauvegarde' });
    }
  });

  // ==================== AI ====================
  router.post('/ai/chat', async (req, res) => {
    try {
      const { message, history } = req.body;
      if (!message) {
        return res.status(400).json({ error: 'Message is required' });
      }
      
      // Simulate a more realistic AI response based on the message content
      let response = "";
      
      if (message.toLowerCase().includes('incident') || message.toLowerCase().includes('security')) {
        response = "Based on the security data I have access to, there have been several incidents detected in the past 24 hours. The most critical one was at Gate A7 involving an unauthorized vehicle on the tarmac. Would you like me to provide more details about this incident or check the status of other security concerns?";
      } else if (message.toLowerCase().includes('camera') || message.toLowerCase().includes('feed')) {
        response = "I can access live feeds from all airport cameras. Currently, all 12 cameras are operational. Cameras 3 and 7 have detected higher than usual activity today. Would you like me to pull up those specific feeds or check another area?";
      } else if (message.toLowerCase().includes('help')) {
        response = "I can help you with:\n- Checking incident reports\n- Monitoring camera feeds\n- Providing security analytics\n- Generating reports\n\nWhat would you like assistance with specifically?";
      } else {
        // Default response for general queries
        response = `I understand you're asking about "${message}". As your AI security assistant, I can help analyze incidents, monitor camera feeds, and provide security insights. Could you be more specific about what information you need?`;
      }
      
      // Add a slight delay to simulate processing time
      setTimeout(() => {
        res.json({ 
          success: true, 
          response: response 
        });
      }, 500);
    } catch (error) {
      console.error('Error in AI chat:', error);
      res.status(500).json({ error: 'Erreur lors du traitement de la requête AI' });
    }
  });

  // ==================== RECHERCHE AVANCÉE ====================
  router.post('/incidents/search', async (req, res) => {
    try {
      const {
        query: searchQuery,
        camera_ids = [],
        date_range,
        danger_level_range,
        object_types = [],
        limit = 50,
        offset = 0
      } = req.body;

      let sql = `
        SELECT i.*, c.name as camera_name, c.location 
        FROM incidents i
        LEFT JOIN cameras c ON i.camera_id = c.id
        WHERE 1=1
      `;
      const params = [];

      // Recherche textuelle
      if (searchQuery) {
        sql += ' AND (i.incident_id LIKE ? OR i.gemini_analysis LIKE ? OR c.name LIKE ?)';
        const likeQuery = `%${searchQuery}%`;
        params.push(likeQuery, likeQuery, likeQuery);
      }

      // Filtre par caméras
      if (camera_ids.length > 0) {
        sql += ` AND i.camera_id IN (${camera_ids.map(() => '?').join(',')})`;
        params.push(...camera_ids);
      }

      // Filtre par date
      if (date_range && date_range.start && date_range.end) {
        sql += ' AND i.timestamp BETWEEN ? AND ?';
        params.push(date_range.start, date_range.end);
      }

      // Filtre par niveau de danger
      if (danger_level_range && danger_level_range.min && danger_level_range.max) {
        sql += ' AND i.danger_level BETWEEN ? AND ?';
        params.push(danger_level_range.min, danger_level_range.max);
      }

      // Filtre par type d'objet
      if (object_types.length > 0) {
        const objectConditions = object_types.map(() => 'i.objects_detected LIKE ?');
        sql += ` AND (${objectConditions.join(' OR ')})`;
        object_types.forEach(obj => params.push(`%"${obj}"%`));
      }

      sql += ' ORDER BY i.timestamp DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const incidents = await allQuery(sql, params);
      const total = await getQuery(
        sql.replace(/SELECT i\.\*, c\.name as camera_name, c\.location/, 'SELECT COUNT(*) as total').split('LIMIT')[0],
        params.slice(0, -2)
      );

      res.json({
        incidents,
        pagination: {
          total: total.total,
          limit: parseInt(limit),
          offset: parseInt(offset)
        }
      });
    } catch (error) {
      console.error('Error searching incidents:', error);
      res.status(500).json({ error: 'Erreur lors de la recherche' });
    }
  });

  // ==================== USERS ====================
  router.get('/users', async (req, res) => {
    try {
      const users = await allQuery('SELECT id, username, email, role FROM users'); // Exclude password hash
      res.json(users);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ error: 'Erreur lors de la récupération des utilisateurs' });
    }
  });

  router.get('/users/:id', 
    param('id').isString().notEmpty(),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      try {
        const user = await getQuery('SELECT id, username, email, role FROM users WHERE id = ?', [req.params.id]);
        if (!user) {
          return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }
        res.json(user);
      } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ error: 'Erreur serveur' });
      }
    }
  );

  router.post('/users', 
    body('username').isString().notEmpty(),
    body('email').isEmail().notEmpty(),
    body('password').isString().isLength({ min: 6 }),
    body('role').isIn(['admin', 'user']),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      try {
        const { username, email, password, role } = req.body;
        // In a real app, you would hash the password here
        const result = await runQuery(
          'INSERT INTO users (id, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
          [`user_${Date.now()}`, username, email, password, role] // Storing plain password for now, hash in real app
        );
        res.json({ success: true, message: 'Utilisateur créé avec succès', id: result.lastID });
      } catch (error) {
        console.error('Error creating user:', error);
        res.status(500).json({ error: 'Erreur lors de la création de l\'utilisateur' });
      }
    }
  );

  router.put('/users/:id', 
    param('id').isString().notEmpty(),
    body('username').isString().notEmpty().optional(),
    body('email').isEmail().notEmpty().optional(),
    body('role').isIn(['admin', 'user']).optional(),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      try {
        const { id } = req.params;
        const { username, email, role } = req.body;
        const fields = [];
        const values = [];
        if (username) { fields.push('username = ?'); values.push(username); }
        if (email) { fields.push('email = ?'); values.push(email); }
        if (role) { fields.push('role = ?'); values.push(role); }

        if (fields.length === 0) {
          return res.status(400).json({ error: 'Aucune donnée à mettre à jour' });
        }
        values.push(id);
        await runQuery(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
        res.json({ success: true, message: 'Utilisateur mis à jour avec succès' });
      } catch (error) {
        console.error('Error updating user:', error);
        res.status(500).json({ error: 'Erreur lors de la mise à jour de l\'utilisateur' });
      }
    }
  );

  router.delete('/users/:id', 
    param('id').isString().notEmpty(),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      try {
        const { id } = req.params;
        await runQuery('DELETE FROM users WHERE id = ?', [id]);
        res.json({ success: true, message: 'Utilisateur supprimé avec succès' });
      } catch (error) {
        console.error('Error deleting user:', error);
        res.status(500).json({ error: 'Erreur lors de la suppression de l\'utilisateur' });
      }
    }
  );

  // ==================== SETTINGS ====================
  router.get('/settings/system', async (req, res) => {
    try {
      // Placeholder for fetching system settings from DB or config
      const systemSettings = [
        { setting_key: 'app_name', setting_value: 'SIPIP', type: 'string', description: 'Application Name' },
        { setting_key: 'version', setting_value: '1.0.0', type: 'string', description: 'Application Version' },
        { setting_key: 'alert_threshold', setting_value: '5', type: 'number', description: 'Global Alert Threshold' },
        { setting_key: 'notification_email', setting_value: 'admin@example.com', type: 'string', description: 'Notification Email Address' },
        { setting_key: 'enable_ai_features', setting_value: 'true', type: 'boolean', description: 'Enable AI-powered features' },
      ];
      res.json(systemSettings);
    } catch (error) {
      console.error('Error fetching system settings:', error);
      res.status(500).json({ error: 'Erreur lors de la récupération des paramètres système' });
    }
  });

  router.put('/settings/system', async (req, res) => {
    try {
      const { key, value } = req.body;
      // Placeholder for updating system settings in DB or config
      console.log(`Updating system setting "${key}" to "${value}"`);
      // In a real application, you would update the configuration in the database
      // For now, we'll just return the updated setting in a structure the frontend expects
      res.json({ success: true, message: 'Paramètre système mis à jour avec succès', setting: { setting_key: key, setting_value: value, type: 'string', description: `Updated ${key}` } });
    } catch (error) {
      console.error('Error updating system settings:', error);
      res.status(500).json({ error: 'Erreur lors de la mise à jour des paramètres système' });
    }
  });

  router.get('/settings/user/:userId', 
    param('userId').isString().notEmpty(),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      try {
        const { userId } = req.params;
        // Placeholder for fetching user-specific settings from DB
        const userSettings = [
          { setting_key: 'theme', setting_value: 'dark', type: 'string', description: 'User Interface Theme' },
          { setting_key: 'language', setting_value: 'fr', type: 'string', description: 'Preferred Language' },
          { setting_key: 'email_notifications', setting_value: 'true', type: 'boolean', description: 'Enable Email Notifications' },
          { setting_key: 'dashboard_layout', setting_value: '{"widgets": ["incidents", "cameras"]}', type: 'json', description: 'Custom Dashboard Layout' },
        ];
        res.json(userSettings);
      } catch (error) {
        console.error('Error fetching user settings:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des paramètres utilisateur' });
      }
    }
  );

  router.put('/settings/user/:userId', 
    param('userId').isString().notEmpty(),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      try {
        const { userId } = req.params;
        const { key, value } = req.body;
        // Placeholder for updating user-specific settings in DB
        console.log(`Updating setting "${key}" for user "${userId}" to "${value}"`);
        res.json({ success: true, message: 'Paramètres utilisateur mis à jour avec succès', setting: { setting_key: key, setting_value: value, type: 'string', description: `Updated ${key}` } });
      } catch (error) {
        console.error('Error updating user settings:', error);
        res.status(500).json({ error: 'Erreur lors de la mise à jour des paramètres utilisateur' });
      }
    }
  );

  return router;
}

module.exports = { setupRoutes };