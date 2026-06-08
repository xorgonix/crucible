
const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'data', 'crucible.db');

// ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

// init database
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    project_id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

app.use(express.json({ limit: '10mb' }));
app.use(express.static(__dirname));

// ── Projects ────────────────────────────────────────────────────────
app.get('/api/projects', (req, res) => {
  const rows = db.prepare('SELECT data FROM projects ORDER BY updated_at DESC').all();
  res.json(rows.map(r => JSON.parse(r.data)));
});

app.get('/api/projects/:id', (req, res) => {
  const row = db.prepare('SELECT data FROM projects WHERE project_id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(JSON.parse(row.data));
});

app.put('/api/projects/:id', (req, res) => {
  const project = req.body;
  project.metadata = project.metadata || {};
  project.metadata.updated_at = new Date().toISOString();
  db.prepare('INSERT OR REPLACE INTO projects (project_id, data, updated_at) VALUES (?, ?, ?)')
    .run(project.project_id, JSON.stringify(project), project.metadata.updated_at);
  res.json(project);
});

app.delete('/api/projects/:id', (req, res) => {
  db.prepare('DELETE FROM projects WHERE project_id = ?').run(req.params.id);
  res.json({ ok: true });
});

// ── Settings ────────────────────────────────────────────────────────
app.get('/api/settings/:key', (req, res) => {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(req.params.key);
  res.json(row ? JSON.parse(row.value) : null);
});

app.put('/api/settings/:key', (req, res) => {
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
    .run(req.params.key, JSON.stringify(req.body));
  res.json({ ok: true });
});

// ── Fallback ────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

function createServer(port) {
  const srv = app.listen(port, () => {
    console.log(`\n  Crucible running at http://localhost:${srv.address().port}\n`);
  });
  return srv;
}

if (require.main === module) {
  createServer(PORT);
}

module.exports = { app, createServer };


