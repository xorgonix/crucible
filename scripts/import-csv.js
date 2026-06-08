
#!/usr/bin/env node
// Usage: node scripts/import-csv.js <path-to-csv> [--dry-run]
//
// CSV columns are mapped to project fields:
//   title, name        → project title
//   client             → client_name
//   description, brief, message, raw_message → raw_message
//   notes              → live_notes
//   phone_notes        → phone_notes
//
// All other columns are stored as extra notes.

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, '..', 'data', 'crucible.db');
const DRY_RUN = process.argv.includes('--dry-run');

function parseCSV(text) {
  const result = [];
  let row = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (inQuotes && text[i + 1] === '"') { current += '"'; i++; }
      else { inQuotes = !inQuotes; }
    } else if (c === ',' && !inQuotes) {
      row.push(current);
      current = '';
    } else if ((c === '\n' || c === '\r') && !inQuotes) {
      row.push(current);
      current = '';
      if (row.length > 0 && row.some(c => c.trim())) result.push(row);
      row = [];
      if (c === '\r' && text[i + 1] === '\n') i++;
    } else {
      current += c;
    }
  }
  row.push(current);
  if (row.length > 0 && row.some(c => c.trim())) result.push(row);
  return result;
}

function generateId() {
  return 'proj_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

function mapRowToProject(headers, row) {
  const obj = {};
  headers.forEach((h, i) => { obj[h.toLowerCase().trim()] = (row[i] || '').trim(); });

  const title = obj.title || obj.name || obj.project || 'Untitled Project';
  const client_name = obj.client || obj.client_name || obj.customer || '';
  const raw_message = obj.description || obj.brief || obj.message || obj.raw_message || obj.details || '';
  const live_notes = obj.notes || obj.live_notes || '';
  const phone_notes = obj.phone_notes || obj.phone || '';

  // any extra columns become notes
  const knownKeys = new Set(['title', 'name', 'project', 'client', 'client_name', 'customer',
    'description', 'brief', 'message', 'raw_message', 'details', 'notes', 'live_notes',
    'phone_notes', 'phone']);
  const extras = Object.entries(obj).filter(([k]) => !knownKeys.has(k) && v => v);
  const extraNotes = extras.map(([k, v]) => `${k}: ${v}`).join('\n');

  const now = new Date().toISOString();
  return {
    project_id: generateId(),
    title,
    client_name,
    raw_message,
    live_notes: [live_notes, extraNotes].filter(Boolean).join('\n'),
    phone_notes,
    template_id: 'default',
    stage_outputs: {
      stage_1: { stage_id: 1, status: 'empty', current: null, history: [], human_edits: [], stage_notes: '', time_to_accept_seconds: null },
      stage_2: { stage_id: 2, status: 'empty', current: null, history: [], human_edits: [], stage_notes: '', time_to_accept_seconds: null },
      stage_3: { stage_id: 3, status: 'empty', current: null, history: [], human_edits: [], stage_notes: '', time_to_accept_seconds: null },
      stage_4: { stage_id: 4, status: 'empty', current: null, history: [], human_edits: [], stage_notes: '', time_to_accept_seconds: null },
      stage_5: { stage_id: 5, status: 'empty', current: null, history: [], human_edits: [], stage_notes: '', time_to_accept_seconds: null },
      stage_6: { stage_id: 6, status: 'empty', current: null, history: [], human_edits: [], stage_notes: '', time_to_accept_seconds: null },
      stage_7: { stage_id: 7, status: 'empty', current: null, history: [], human_edits: [], stage_notes: '', time_to_accept_seconds: null },
      stage_8: { stage_id: 8, status: 'empty', current: null, history: [], human_edits: [], stage_notes: '', time_to_accept_seconds: null },
      stage_9: { stage_id: 9, status: 'empty', current: null, history: [], human_edits: [], stage_notes: '', time_to_accept_seconds: null },
      stage_10: { stage_id: 10, status: 'empty', current: null, history: [], human_edits: [], stage_notes: '', time_to_accept_seconds: null },
    },
    notes: [],
    metadata: { created_at: now, updated_at: now, version: '1.2' },
  };
}

// ── main ────────────────────────────────────────────────────────────
const csvPath = process.argv[2];
if (!csvPath) {
  console.log('Usage: node scripts/import-csv.js <file.csv> [--dry-run]');
  console.log('\nExample CSV:');
  console.log('title,client,description');
  console.log('"Finance Tracker","Acme Corp","Build a personal finance app"');
  console.log('"Task Manager","Widget Inc","Team task tracking system"');
  process.exit(1);
}

if (!fs.existsSync(csvPath)) {
  console.error(`File not found: ${csvPath}`);
  process.exit(1);
}

const raw = fs.readFileSync(csvPath, 'utf-8');
const rows = [...parseCSV(raw)];
if (rows.length < 2) {
  console.error('CSV has no data rows (needs header + at least 1 row)');
  process.exit(1);
}

const headers = rows[0];
const projects = rows.slice(1)
  .filter(row => row.some(cell => cell.trim()))
  .map(row => mapRowToProject(headers, row));

console.log(`\n  CSV: ${csvPath}`);
console.log(`  Rows: ${projects.length}`);
console.log(`  Columns: ${headers.join(', ')}`);

if (DRY_RUN) {
  console.log('\n  --dry-run: showing first 3 projects:\n');
  projects.slice(0, 3).forEach((p, i) => {
    console.log(`  ${i + 1}. ${p.title} — ${p.client_name}`);
    console.log(`     ${p.raw_message.slice(0, 80)}${p.raw_message.length > 80 ? '...' : ''}`);
  });
  if (projects.length > 3) console.log(`  ... and ${projects.length - 3} more`);
  process.exit(0);
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

const insert = db.prepare('INSERT OR REPLACE INTO projects (project_id, data, updated_at) VALUES (?, ?, ?)');
const tx = db.transaction(() => {
  for (const p of projects) {
    insert.run(p.project_id, JSON.stringify(p), p.metadata.updated_at);
  }
});
tx();

console.log(`\n  ✓ Imported ${projects.length} projects into ${DB_PATH}\n`);
db.close();


