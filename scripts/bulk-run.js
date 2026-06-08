
#!/usr/bin/env node
// Bulk import CSV and run through Crucible pipeline in the browser
// Usage: node scripts/bulk-run.js <file.csv> [--stages=1-3] [--dry-run]

const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer');

const ROOT = path.join(__dirname, '..');
const LLM_BASE = 'http://127.0.0.1:1234/v1';

// ── parse args ──────────────────────────────────────────────────────
const csvPath = process.argv[2];
const stagesArg = process.argv.find(a => a.startsWith('--stages='));
const STAGES = stagesArg ? stagesArg.split('=')[1].split('-').map(Number) : [1, 2, 3];
const DRY_RUN = process.argv.includes('--dry-run');

if (!csvPath) {
  console.log('Usage: node scripts/bulk-run.js <file.csv> [--stages=1-3] [--dry-run]');
  console.log('\nOptions:');
  console.log('  --stages=1-3    Run stages 1 through 3 (default)');
  console.log('  --stages=1-2    Run stages 1 and 2 only');
  console.log('  --stages=1-6    Run stages 1 through 6');
  console.log('  --stages=1-10   Run all 10 stages');
  console.log('  --dry-run       Show CSV parsing without running');
  process.exit(1);
}

// ── CSV parser ──────────────────────────────────────────────────────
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
      row.push(current); current = '';
    } else if ((c === '\n' || c === '\r') && !inQuotes) {
      row.push(current); current = '';
      if (row.length > 0 && row.some(c => c.trim())) result.push(row);
      row = [];
      if (c === '\r' && text[i + 1] === '\n') i++;
    } else { current += c; }
  }
  row.push(current);
  if (row.length > 0 && row.some(c => c.trim())) result.push(row);
  return result;
}

function mapRow(headers, row) {
  const obj = {};
  headers.forEach((h, i) => { obj[h.toLowerCase().trim()] = (row[i] || '').trim(); });
  return {
    title: obj.title || obj.name || obj.project || 'Untitled Project',
    client_name: obj.client || obj.client_name || obj.customer || '',
    raw_message: obj.description || obj.brief || obj.message || obj.raw_message || obj.details || '',
    live_notes: obj.notes || obj.live_notes || '',
    phone_notes: obj.phone_notes || obj.phone || '',
  };
}

// ── static server ───────────────────────────────────────────────────
let server;
function startServer() {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
  return new Promise(resolve => {
    server = http.createServer((req, res) => {
      const fp = path.join(ROOT, req.url === '/' ? 'index.html' : req.url);
      fs.readFile(fp, (err, data) => {
        if (err) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'text/plain' });
        res.end(data);
      });
    }).listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}
function stopServer() { server.close(); }

// ── helpers ─────────────────────────────────────────────────────────
function log(msg) { process.stdout.write(msg); }
function logln(msg) { console.log(msg); }

async function waitForElement(page, selector, timeout = 30000) {
  await page.waitForFunction(
    (sel) => document.querySelector(sel),
    { timeout },
    selector
  );
}

async function runStageInBrowser(page, stageId, provider) {
  // select stage in UI
  await page.evaluate((id) => { currentStageId = id; renderApp(); }, stageId);
  await new Promise(r => setTimeout(r, 400));

  // run stage
  const result = await page.evaluate(async (id, prov) => {
    try {
      const r = await runStage(currentProject, id, prov, '');
      currentProject.stage_outputs[`stage_${id}`] = r;
      await db.saveProject(currentProject);
      return { status: r.status, latency: r.current?.latency_ms };
    } catch (e) { return { status: 'error', error: e.message }; }
  }, stageId, provider);

  return result;
}

async function approveStage(page, stageId) {
  await page.evaluate((id) => {
    const stage = currentProject.stage_outputs[`stage_${id}`];
    if (stage && stage.status === 'draft') {
      stage.status = 'approved';
      stage.time_to_accept_seconds = 5000;
      invalidateDownstream(currentProject, id);
      db.saveProject(currentProject);
    }
  }, stageId);
}

// ── main ────────────────────────────────────────────────────────────
(async () => {
  // parse CSV
  const raw = fs.readFileSync(csvPath, 'utf-8');
  const rows = parseCSV(raw);
  if (rows.length < 2) { console.error('CSV needs a header + at least 1 data row'); process.exit(1); }
  const headers = rows[0];
  const projects = rows.slice(1)
    .filter(r => r.some(c => c.trim()))
    .map(r => mapRow(headers, r));

  logln(`\n  CSV: ${csvPath}`);
  logln(`  Projects: ${projects.length}`);
  logln(`  Stages: ${STAGES.join(', ')}`);
  logln(`  LLM: ${LLM_BASE}\n`);

  if (DRY_RUN) {
    projects.forEach((p, i) => logln(`  ${i + 1}. ${p.title} — ${p.client_name}`));
    process.exit(0);
  }

  // check LLM
  try {
    await new Promise((resolve, reject) => {
      http.get(`${LLM_BASE}/models`, { timeout: 3000 }, res => {
        let body = '';
        res.on('data', d => body += d);
        res.on('end', resolve);
      }).on('error', reject);
    });
    logln('  ✓ LLM reachable\n');
  } catch {
    console.error(`  ✗ LLM not reachable at ${LLM_BASE}`);
    process.exit(1);
  }

  // start server
  const port = await startServer();
  const BASE = `http://127.0.0.1:${port}`;

  // launch browser
  const profileDir = path.join(ROOT, 'tests', '.chrome-profile');
  if (!fs.existsSync(profileDir)) fs.mkdirSync(profileDir, { recursive: true });

  const chromePaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA + '\\Google\\Chrome\\Application\\chrome.exe',
  ];
  const chromePath = chromePaths.find(p => fs.existsSync(p));

  const browser = await puppeteer.launch({
    headless: false,
    executablePath: chromePath || undefined,
    args: ['--no-sandbox', '--disable-setuid-sandbox', `--user-data-dir=${profileDir}`, '--disable-extensions'],
  });
  const page = browser.pages().length ? browser.pages()[0] : await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  page.on('pageerror', err => console.error('  PAGE ERROR:', err.message));

  await page.goto(BASE, { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 500));

  const results = [];

  for (let i = 0; i < projects.length; i++) {
    const p = projects[i];
    logln(`━━━ [${i + 1}/${projects.length}] ${p.title} ━━━━━━━━━━━━━━━━━━━━━━━━━`);

    try {
      // create project via UI
      log('  Creating project... ');
      await page.evaluate(() => {
        currentProject = createEmptyProject();
        currentScreen = 'project-setup';
        renderApp();
      });
      await new Promise(r => setTimeout(r, 300));

      await page.type('#setup-title', p.title);
      await page.type('#setup-client', p.client_name);
      await page.type('#setup-raw', p.raw_message);
      if (p.live_notes) await page.type('#setup-live-notes', p.live_notes);
      if (p.phone_notes) await page.type('#setup-notes', p.phone_notes);
      await page.click('#btn-save-setup');
      await new Promise(r => setTimeout(r, 500));

      // navigate to pipeline
      await page.evaluate(() => { currentScreen = 'stage-runner'; renderApp(); });
      await new Promise(r => setTimeout(r, 300));
      logln('done');

      // run each stage
      for (const stageId of STAGES) {
        const stageName = ['Signal Extraction', 'Intent Synthesis', 'MVP Modules', 'Scope & Assumptions Gate', 'Technology Stack', 'Data Model', 'Screens, APIs & Permissions', 'Risk Register', 'Execution Plan', 'Implementation Backlog & Test Plan'][stageId - 1];
        log(`  Stage ${stageId} — ${stageName}... `);

        const provider = stageId <= 2 ? 'laptop_local' : 'laptop_local';
        const result = await runStageInBrowser(page, stageId, provider);

        if (result.status === 'draft') {
          logln(`done (${result.latency}ms)`);
          await approveStage(page, stageId);
        } else {
          logln(`FAILED: ${result.error || result.status}`);
        }
      }

      results.push({ title: p.title, status: 'ok' });
      logln(`  ✓ Done\n`);

    } catch (err) {
      results.push({ title: p.title, status: 'error', error: err.message });
      logln(`  ✗ Error: ${err.message}\n`);
    }
  }

  // summary
  logln('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  const ok = results.filter(r => r.status === 'ok').length;
  const fail = results.filter(r => r.status !== 'ok').length;
  logln(`  ${ok} succeeded, ${fail} failed, ${results.length} total`);
  logln('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  logln('  Browser stays open. Close manually when done.');
  process.on('SIGINT', async () => { await browser.close(); stopServer(); process.exit(0); });
})();


