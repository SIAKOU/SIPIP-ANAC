const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

// Créer les répertoires nécessaires
const storageDir = path.join(__dirname, '../storage');
const dbDir = path.join(storageDir, 'database');
const logsDir = path.join(storageDir, 'logs');
const videosDir = path.join(storageDir, 'videos');
const snapshotsDir = path.join(storageDir, 'snapshots');

[storageDir, dbDir, logsDir, videosDir, snapshotsDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`Répertoire créé: ${dir}`);
  }
});

// Chemin de la base de données
const dbPath = path.join(dbDir, 'sipip.db');
let db = null;

function setupDatabase() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Erreur de connexion à la base de données:', err.message);
        reject(err);
        return;
      }
      
      console.log(`Connexion à la base de données: ${dbPath}`);
      db.configure("busyTimeout", 30000);
      
      // Activer les clés étrangères
      db.run('PRAGMA foreign_keys = ON');
      db.run('PRAGMA journal_mode = WAL');
      db.run('PRAGMA synchronous = NORMAL');
      db.run('PRAGMA cache_size = -2000');
      
      createTables().then(resolve).catch(reject);
    });
  });
}

function createTables() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Table des utilisateurs
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          username TEXT NOT NULL UNIQUE,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          role TEXT DEFAULT 'user',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Table des caméras
      db.run(`
        CREATE TABLE IF NOT EXISTS cameras (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          type TEXT NOT NULL,
          url TEXT NOT NULL,
          http_url TEXT,
          location TEXT,
          status TEXT DEFAULT 'offline',
          priority INTEGER DEFAULT 1,
          enabled BOOLEAN DEFAULT TRUE,
          last_ping DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Table des incidents
      db.run(`
        CREATE TABLE IF NOT EXISTS incidents (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          incident_id TEXT UNIQUE NOT NULL,
          camera_id TEXT NOT NULL,
          timestamp DATETIME NOT NULL,
          end_time DATETIME,
          duration INTEGER,
          objects_detected TEXT,
          danger_level INTEGER CHECK(danger_level >= 1 AND danger_level <= 10),
          video_path TEXT,
          screenshot_paths TEXT,
          status TEXT DEFAULT 'active',
          gemini_analysis TEXT,
          metadata TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (camera_id) REFERENCES cameras (id) ON DELETE CASCADE
        )
      `);

      // Table des alertes
      db.run(`
        CREATE TABLE IF NOT EXISTS alerts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          incident_id INTEGER,
          type TEXT NOT NULL,
          message TEXT NOT NULL,
          severity TEXT CHECK(severity IN ('low', 'medium', 'high', 'critical')),
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
          acknowledged BOOLEAN DEFAULT FALSE,
          acknowledged_by TEXT,
          acknowledged_at DATETIME,
          FOREIGN KEY (incident_id) REFERENCES incidents (id) ON DELETE CASCADE
        )
      `);

      // Table des détections
      db.run(`
        CREATE TABLE IF NOT EXISTS detections (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          incident_id INTEGER,
          camera_id TEXT NOT NULL,
          timestamp DATETIME NOT NULL,
          class_name TEXT NOT NULL,
          confidence REAL NOT NULL,
          bbox TEXT NOT NULL,
          frame_index INTEGER,
          FOREIGN KEY (incident_id) REFERENCES incidents (id) ON DELETE CASCADE,
          FOREIGN KEY (camera_id) REFERENCES cameras (id) ON DELETE CASCADE
        )
      `);

      // Table des logs système
      db.run(`
        CREATE TABLE IF NOT EXISTS system_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          level TEXT NOT NULL,
          module TEXT NOT NULL,
          message TEXT NOT NULL,
          data TEXT,
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Table des configurations
      db.run(`
        CREATE TABLE IF NOT EXISTS configurations (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          description TEXT,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Table des sauvegardes
      db.run(`
        CREATE TABLE IF NOT EXISTS backups (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          filename TEXT NOT NULL,
          size INTEGER,
          type TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Créer les index pour améliorer les performances
      db.run('CREATE INDEX IF NOT EXISTS idx_incidents_camera_id ON incidents(camera_id)');
      db.run('CREATE INDEX IF NOT EXISTS idx_incidents_timestamp ON incidents(timestamp)');
      db.run('CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status)');
      db.run('CREATE INDEX IF NOT EXISTS idx_alerts_incident_id ON alerts(incident_id)');
      db.run('CREATE INDEX IF NOT EXISTS idx_alerts_timestamp ON alerts(timestamp)');
      db.run('CREATE INDEX IF NOT EXISTS idx_detections_incident_id ON detections(incident_id)');
      db.run('CREATE INDEX IF NOT EXISTS idx_detections_timestamp ON detections(timestamp)');
      db.run('CREATE INDEX IF NOT EXISTS idx_system_logs_timestamp ON system_logs(timestamp)');

      console.log('Tables créées avec succès');
      resolve();
    });
  });
}

// Fonctions utilitaires pour la base de données
function runQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function getQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function allQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

// Fonction de sauvegarde automatique
function backupDatabase() {
  const backupPath = path.join(dbDir, `backup_${Date.now()}.db`);
  return new Promise((resolve, reject) => {
    db.backup(backupPath, (err) => {
      if (err) {
        reject(err);
      } else {
        const stats = fs.statSync(backupPath);
        runQuery(
          'INSERT INTO backups (filename, size, type) VALUES (?, ?, ?)',
          [path.basename(backupPath), stats.size, 'database']
        ).then(() => resolve(backupPath)).catch(reject);
      }
    });
  });
}

// Nettoyer les vieilles sauvegardes (garder 7 jours)
function cleanupOldBackups(days = 7) {
  return new Promise((resolve, reject) => {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    
    allQuery('SELECT * FROM backups WHERE created_at < ?', [cutoffDate.toISOString()])
      .then(backups => {
        const deletePromises = backups.map(backup => {
          const filePath = path.join(dbDir, backup.filename);
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
          return runQuery('DELETE FROM backups WHERE id = ?', [backup.id]);
        });
        
        Promise.all(deletePromises)
          .then(() => resolve({ deleted: backups.length }))
          .catch(reject);
      })
      .catch(reject);
  });
}

module.exports = {
  db,
  setupDatabase,
  runQuery,
  getQuery,
  allQuery,
  backupDatabase,
  cleanupOldBackups
};