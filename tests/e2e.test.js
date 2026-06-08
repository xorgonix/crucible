
const puppeteer = require('puppeteer');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json',
};

const LLM_BASE = 'http://127.0.0.1:1234/v1';
const LLM_MODEL = 'gemma-4-12b-it';

// ── tiny static server ──────────────────────────────────────────────
let server;
function startServer() {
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
let browser, page, PORT;
const BASE = () => `http://127.0.0.1:${PORT}`;
let llmAvailable = false;

async function checkLLM() {
  return new Promise(resolve => {
    http.get(`${LLM_BASE}/models`, { timeout: 3000 }, res => {
      let body = '';
      res.on('data', d => body += d);
      res.on('end', () => {
        try {
          const data = JSON.parse(body);
          llmAvailable = data.data?.some(m => m.id?.includes('gemma')) || data.data?.length > 0;
        } catch { llmAvailable = false; }
        resolve();
      });
    }).on('error', () => { llmAvailable = false; resolve(); });
  });
}

// ── visual test runner panel ────────────────────────────────────────
async function injectPanel() {
  await page.evaluate(() => {
    const panel = document.createElement('div');
    panel.id = 'test-panel';
    panel.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#0f172a;color:#e2e8f0;font-family:monospace;font-size:13px;padding:0;border-bottom:2px solid #334155;max-height:36px;overflow:hidden;transition:max-height .2s ease;cursor:pointer;';
    panel.innerHTML = '<div id="test-panel-header" style="padding:8px 16px;font-weight:bold;color:#10b981;display:flex;justify-content:space-between;align-items:center;"><span>Crucible E2E Tests</span><span style="font-size:11px;color:#64748b;">click to toggle</span></div><div id="test-panel-body" style="padding:0 16px 8px;max-height:40vh;overflow-y:auto;display:none;"></div>';
    panel.addEventListener('click', (e) => {
      if (e.target.closest('#test-panel-body')) return;
      const body = document.getElementById('test-panel-body');
      const isOpen = body.style.display !== 'none';
      body.style.display = isOpen ? 'none' : 'block';
      panel.style.maxHeight = isOpen ? '36px' : '50vh';
    });
    document.body.prepend(panel);
  });
}

async function setPanel(html) {
  await page.evaluate((h) => {
    const p = document.getElementById('test-panel-body');
    if (p) p.innerHTML = h;
    const hdr = document.querySelector('#test-panel-header span:first-child');
    if (hdr && h.includes('Done')) {
      const color = h.includes('failed') ? '#f87171' : '#4ade80';
      hdr.innerHTML = h.match(/<div[^>]*>/)?.[0] || `<span style="color:${color}">Done</span>`;
    }
  }, html);
}

async function logToPanel(name, status, detail) {
  await page.evaluate((n, s, d) => {
    const p = document.getElementById('test-panel-body');
    if (!p) return;
    const color = s === 'running' ? '#facc15' : s === 'pass' ? '#4ade80' : s === 'fail' ? '#f87171' : '#94a3b8';
    const icon = s === 'running' ? '⏳' : s === 'pass' ? '✓' : s === 'fail' ? '✗' : '○';
    // update the current step line
    const lines = p.querySelectorAll('.test-line');
    const existing = p.querySelector(`[data-test="${n}"]`);
    if (existing) {
      existing.querySelector('.test-status').innerHTML = `<span style="color:${color}">${icon}</span>`;
      if (d) existing.querySelector('.test-detail').textContent = d;
    } else {
      const line = document.createElement('div');
      line.className = 'test-line';
      line.dataset.test = n;
      line.style.cssText = 'display:flex;align-items:baseline;gap:8px;padding:2px 0;';
      line.innerHTML = `<span class="test-status"><span style="color:${color}">${icon}</span></span><span style="color:#e2e8f0;font-weight:500">${n}</span><span class="test-detail" style="color:#64748b;font-size:12px;margin-left:auto">${d || ''}</span>`;
      p.appendChild(line);
    }
    p.scrollTop = p.scrollHeight;
  }, name, status, detail);
}

async function setPanelHeader(text) {
  await page.evaluate((t) => {
    const hdr = document.getElementById('test-panel-header');
    if (hdr) hdr.querySelector('span').textContent = t;
  }, text);
}

// ── pre-seed IndexedDB ──────────────────────────────────────────────
async function seedProviders() {
  await page.evaluate((model) => {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('CrucibleDB', 1);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const d = req.result;
        const tx = d.transaction('settings', 'readwrite');
        tx.objectStore('settings').put({
          key: 'providers',
          value: {
            remote_openai: {
              name: 'LM Studio', base_url: 'http://127.0.0.1:1234/v1',
              api_key: '', model: model,
              defaults: { temperature: 0.2, max_tokens: 4000 },
            },
            laptop_local: {
              name: 'LM Studio (Local)', base_url: 'http://127.0.0.1:1234/v1',
              api_key: '', model: model,
              defaults: { temperature: 0.2, max_tokens: 4000 },
            },
            structurer_local: {
              name: 'Structurer', base_url: 'http://127.0.0.1:1234/v1',
              api_key: '', model: model,
              defaults: { temperature: 0, max_tokens: 4000 },
            },
          },
        });
        tx.objectStore('settings').put({
          key: 'routing',
          value: { route12: 'remote_openai', route36: 'remote_openai', structurer: '' },
        });
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      };
    });
  }, LLM_MODEL);
}

// ── keypress gate (terminal input) ──────────────────────────────────

function waitForTerminalInput(testName) {
  return new Promise(resolve => {
    process.stdout.write(`\n  ⏸ Press ENTER to run: ${testName}`);
    const onData = () => {
      process.stdin.removeListener('data', onData);
      process.stdout.write('\r');
      resolve();
    };
    process.stdin.resume();
    process.stdin.on('data', onData);
  });
}

// ── tests ───────────────────────────────────────────────────────────
const results = [];

async function runTest(name, fn) {
  await waitForTerminalInput(name);
  console.log(`▶ Running: ${name}`);
  await logToPanel(name, 'running');
  const start = Date.now();
  try {
    await fn();
    const ms = Date.now() - start;
    results.push({ pass: true, name });
    await logToPanel(name, 'pass', `${ms}ms`);
    console.log(`  ✓ ${name} (${ms}ms)`);
  } catch (err) {
    const ms = Date.now() - start;
    results.push({ pass: false, name });
    await logToPanel(name, 'fail', err.message?.slice(0, 80));
    console.error(`  ✗ ${name} (${ms}ms): ${err.message}`);
  }
}

async function testAppLoads() {
  await page.goto(BASE(), { waitUntil: 'networkidle2' });
  const app = await page.$('#app');
  if (!app) throw new Error('#app not found');
}

async function testCreateProject() {
  await page.click('#btn-new-project-empty, #btn-new-project');
  await page.waitForFunction(() => currentScreen === 'project-setup');
  await page.type('#setup-title', 'E2E Test Project');
  await page.type('#setup-client', 'Test Client Inc');
  await page.type('#setup-raw', 'I want to build a personal finance tracker app that helps freelancers track income, expenses, and invoices. It should generate monthly reports and integrate with bank APIs.');
  await page.type('#setup-live-notes', 'Client is a solo developer, budget is limited, needs something simple. Prefers web-based. Has used Mint before but wants more control.');
  await page.type('#setup-notes', 'Call on 2025-06-01: discussed MVP scope. Client wants invoice tracking as highest priority.');
  await page.click('#btn-save-setup');
  await page.waitForFunction(() => !document.querySelector('.toast') || true, { timeout: 4000 });
  const saved = await page.evaluate(() => currentProject.title);
  if (saved !== 'E2E Test Project') throw new Error('Title not saved');
}

async function testPipelineScreen() {
  await page.click('#btn-setup-to-pipeline');
  await page.waitForFunction(() => currentScreen === 'stage-runner');
  await new Promise(r => setTimeout(r, 300));
  const stages = await page.evaluate(() => STAGE_DEFS.length);
  if (stages !== 10) throw new Error(`Expected 10 stages, got ${stages}`);
}

async function testRunStage1() {
  if (!llmAvailable) throw new Error('LM Studio not reachable');
  console.log('    → Selecting Stage 1 in UI...');
  await page.evaluate(() => { currentStageId = 1; renderApp(); });
  await new Promise(r => setTimeout(r, 500));
  console.log('    → Calling LLM for Stage 1...');
  const result = await page.evaluate(async () => {
    try {
      const r = await runStage(currentProject, 1, 'remote_openai', '');
      currentProject.stage_outputs.stage_1 = r;
      await db.saveProject(currentProject);
      return { status: r.status, latency: r.current?.latency_ms };
    } catch (e) { throw e; }
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 800));
  if (result.status !== 'draft') throw new Error(`Status: ${result.status}`);
  await logToPanel('Stage 1', 'pass', `${result.latency}ms`);
}

async function testApproveStage1() {
  await page.evaluate(() => {
    currentProject.stage_outputs.stage_1.status = 'approved';
    currentProject.stage_outputs.stage_1.time_to_accept_seconds = 5000;
    invalidateDownstream(currentProject, 1);
    db.saveProject(currentProject);
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 500));
}

async function testRunStage2() {
  if (!llmAvailable) throw new Error('LM Studio not reachable');
  console.log('    → Selecting Stage 2 in UI...');
  await page.evaluate(() => { currentStageId = 2; renderApp(); });
  await new Promise(r => setTimeout(r, 500));
  console.log('    → Calling LLM for Stage 2...');
  const result = await page.evaluate(async () => {
    try {
      const r = await runStage(currentProject, 2, 'remote_openai', '');
      currentProject.stage_outputs.stage_2 = r;
      await db.saveProject(currentProject);
      return { status: r.status, latency: r.current?.latency_ms };
    } catch (e) { throw e; }
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 800));
  if (result.status !== 'draft') throw new Error(`Status: ${result.status}`);
  await logToPanel('Stage 2', 'pass', `${result.latency}ms`);
}

async function testRunStage3() {
  if (!llmAvailable) throw new Error('LM Studio not reachable');
  console.log('    → Selecting Stage 3 in UI...');
  await page.evaluate(() => { currentStageId = 3; renderApp(); });
  await new Promise(r => setTimeout(r, 500));
  console.log('    → Calling LLM for Stage 3...');
  const result = await page.evaluate(async () => {
    try {
      const r = await runStage(currentProject, 3, 'remote_openai', '');
      currentProject.stage_outputs.stage_3 = r;
      await db.saveProject(currentProject);
      return { status: r.status, latency: r.current?.latency_ms };
    } catch (e) { throw e; }
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 800));
  if (result.status !== 'draft') throw new Error(`Status: ${result.status}`);
  await logToPanel('Stage 3', 'pass', `${result.latency}ms`);
}

async function testApproveStage2() {
  await page.evaluate(() => {
    currentProject.stage_outputs.stage_2.status = 'approved';
    currentProject.stage_outputs.stage_2.time_to_accept_seconds = 5000;
    invalidateDownstream(currentProject, 2);
    db.saveProject(currentProject);
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 500));
}

async function testApproveStage3() {
  await page.evaluate(() => {
    currentProject.stage_outputs.stage_3.status = 'approved';
    currentProject.stage_outputs.stage_3.time_to_accept_seconds = 5000;
    invalidateDownstream(currentProject, 3);
    db.saveProject(currentProject);
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 500));
}

async function testRunStage4() {
  if (!llmAvailable) throw new Error('LM Studio not reachable');
  console.log('    → Selecting Stage 4 in UI...');
  await page.evaluate(() => { currentStageId = 4; renderApp(); });
  await new Promise(r => setTimeout(r, 500));
  console.log('    → Calling LLM for Stage 4...');
  const result = await page.evaluate(async () => {
    try {
      const r = await runStage(currentProject, 4, 'remote_openai', '');
      currentProject.stage_outputs.stage_4 = r;
      await db.saveProject(currentProject);
      return { status: r.status, latency: r.current?.latency_ms };
    } catch (e) { throw e; }
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 800));
  if (result.status !== 'draft') throw new Error(`Status: ${result.status}`);
  await logToPanel('Stage 4', 'pass', `${result.latency}ms`);
}

async function testApproveStage4() {
  await page.evaluate(() => {
    currentProject.stage_outputs.stage_4.status = 'approved';
    currentProject.stage_outputs.stage_4.time_to_accept_seconds = 5000;
    invalidateDownstream(currentProject, 4);
    db.saveProject(currentProject);
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 500));
}

async function testRunStage5() {
  if (!llmAvailable) throw new Error('LM Studio not reachable');
  console.log('    → Selecting Stage 5 in UI...');
  await page.evaluate(() => { currentStageId = 5; renderApp(); });
  await new Promise(r => setTimeout(r, 500));
  console.log('    → Calling LLM for Stage 5 (Data Model)...');
  const result = await page.evaluate(async () => {
    try {
      const r = await runStage(currentProject, 5, 'remote_openai', '');
      currentProject.stage_outputs.stage_5 = r;
      await db.saveProject(currentProject);
      return { status: r.status, latency: r.current?.latency_ms };
    } catch (e) { throw e; }
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 800));
  if (result.status !== 'draft') throw new Error(`Status: ${result.status}`);
  await logToPanel('Stage 5 — Data Model', 'pass', `${result.latency}ms`);
}

async function testApproveStage5() {
  await page.evaluate(() => {
    currentProject.stage_outputs.stage_5.status = 'approved';
    currentProject.stage_outputs.stage_5.time_to_accept_seconds = 5000;
    invalidateDownstream(currentProject, 5);
    db.saveProject(currentProject);
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 500));
}

async function testRunStage6() {
  if (!llmAvailable) throw new Error('LM Studio not reachable');
  console.log('    → Selecting Stage 6 in UI...');
  await page.evaluate(() => { currentStageId = 6; renderApp(); });
  await new Promise(r => setTimeout(r, 500));
  console.log('    → Calling LLM for Stage 6 (Screens & APIs)...');
  const result = await page.evaluate(async () => {
    try {
      const r = await runStage(currentProject, 6, 'remote_openai', '');
      currentProject.stage_outputs.stage_6 = r;
      await db.saveProject(currentProject);
      return { status: r.status, latency: r.current?.latency_ms };
    } catch (e) { throw e; }
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 800));
  if (result.status !== 'draft') throw new Error(`Status: ${result.status}`);
  await logToPanel('Stage 6 — Screens & APIs', 'pass', `${result.latency}ms`);
}

async function testApproveStage6() {
  await page.evaluate(() => {
    currentProject.stage_outputs.stage_6.status = 'approved';
    currentProject.stage_outputs.stage_6.time_to_accept_seconds = 5000;
    invalidateDownstream(currentProject, 6);
    db.saveProject(currentProject);
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 500));
}

async function testRunStage7() {
  if (!llmAvailable) throw new Error('LM Studio not reachable');
  console.log('    → Selecting Stage 7 in UI...');
  await page.evaluate(() => { currentStageId = 7; renderApp(); });
  await new Promise(r => setTimeout(r, 500));
  console.log('    → Calling LLM for Stage 7 (Risk Register)...');
  const result = await page.evaluate(async () => {
    try {
      const r = await runStage(currentProject, 7, 'remote_openai', '');
      currentProject.stage_outputs.stage_7 = r;
      await db.saveProject(currentProject);
      return { status: r.status, latency: r.current?.latency_ms };
    } catch (e) { throw e; }
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 800));
  if (result.status !== 'draft') throw new Error(`Status: ${result.status}`);
  await logToPanel('Stage 7 — Risk Register', 'pass', `${result.latency}ms`);
}

async function testApproveStage7() {
  await page.evaluate(() => {
    currentProject.stage_outputs.stage_7.status = 'approved';
    currentProject.stage_outputs.stage_7.time_to_accept_seconds = 5000;
    invalidateDownstream(currentProject, 7);
    db.saveProject(currentProject);
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 500));
}

async function testRunStage8() {
  if (!llmAvailable) throw new Error('LM Studio not reachable');
  console.log('    → Selecting Stage 8 in UI...');
  await page.evaluate(() => { currentStageId = 8; renderApp(); });
  await new Promise(r => setTimeout(r, 500));
  console.log('    → Calling LLM for Stage 8 (Execution Plan)...');
  const result = await page.evaluate(async () => {
    try {
      const r = await runStage(currentProject, 8, 'remote_openai', '');
      currentProject.stage_outputs.stage_8 = r;
      await db.saveProject(currentProject);
      return { status: r.status, latency: r.current?.latency_ms };
    } catch (e) { throw e; }
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 800));
  if (result.status !== 'draft') throw new Error(`Status: ${result.status}`);
  await logToPanel('Stage 8 — Execution Plan', 'pass', `${result.latency}ms`);
}

async function testApproveStage8() {
  await page.evaluate(() => {
    currentProject.stage_outputs.stage_8.status = 'approved';
    currentProject.stage_outputs.stage_8.time_to_accept_seconds = 5000;
    invalidateDownstream(currentProject, 8);
    db.saveProject(currentProject);
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 500));
}

async function testRunStage9() {
  if (!llmAvailable) throw new Error('LM Studio not reachable');
  console.log('    → Selecting Stage 9 in UI...');
  await page.evaluate(() => { currentStageId = 9; renderApp(); });
  await new Promise(r => setTimeout(r, 500));
  console.log('    → Calling LLM for Stage 9 (Execution Plan)...');
  const result = await page.evaluate(async () => {
    try {
      const r = await runStage(currentProject, 9, 'remote_openai', '');
      currentProject.stage_outputs.stage_9 = r;
      await db.saveProject(currentProject);
      return { status: r.status, latency: r.current?.latency_ms };
    } catch (e) { throw e; }
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 800));
  if (result.status !== 'draft') throw new Error(`Status: ${result.status}`);
  await logToPanel('Stage 9 — Execution Plan', 'pass', `${result.latency}ms`);
}

async function testApproveStage9() {
  await page.evaluate(() => {
    currentProject.stage_outputs.stage_9.status = 'approved';
    currentProject.stage_outputs.stage_9.time_to_accept_seconds = 5000;
    invalidateDownstream(currentProject, 9);
    db.saveProject(currentProject);
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 500));
}

async function testRunStage10() {
  if (!llmAvailable) throw new Error('LM Studio not reachable');
  console.log('    → Selecting Stage 10 in UI...');
  await page.evaluate(() => { currentStageId = 10; renderApp(); });
  await new Promise(r => setTimeout(r, 500));
  console.log('    → Calling LLM for Stage 10 (Implementation Backlog & Test Plan)...');
  const result = await page.evaluate(async () => {
    try {
      const r = await runStage(currentProject, 10, 'remote_openai', '');
      currentProject.stage_outputs.stage_10 = r;
      await db.saveProject(currentProject);
      return { status: r.status, latency: r.current?.latency_ms };
    } catch (e) { throw e; }
  });
  await page.evaluate(() => renderApp());
  await new Promise(r => setTimeout(r, 800));
  if (result.status !== 'draft') throw new Error(`Status: ${result.status}`);
  await logToPanel('Stage 10 — Implementation Backlog', 'pass', `${result.latency}ms`);
}

async function testExportMarkdown() {
  const md = await page.evaluate(() => generateMarkdownExport(currentProject, 'client'));
  if (!md.includes('E2E Test Project')) throw new Error('Missing project title');
  if (md.length < 200) throw new Error(`Too short: ${md.length} chars`);
  await logToPanel('Export Markdown', 'pass', `${md.length} chars`);
}

async function testExportBrief() {
  const brief = await page.evaluate(() => generateDiscoveryBrief(currentProject));
  if (!brief.includes('Discovery Brief')) throw new Error('Missing header');
  await logToPanel('Export Brief', 'pass', `${brief.length} chars`);
}

async function testExportJSON() {
  const json = await page.evaluate(() => JSON.stringify(currentProject, null, 2));
  const parsed = JSON.parse(json);
  if (!parsed.project_id) throw new Error('Missing project_id');
  for (let i = 1; i <= 10; i++) {
    if (!parsed.stage_outputs[`stage_${i}`]?.current?.output_json) throw new Error(`Missing stage ${i} output`);
  }
  const outDir = path.join(__dirname, 'output');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const filename = `${parsed.title.replace(/[^a-zA-Z0-9]/g, '_') || 'project'}_${Date.now()}.json`;
  fs.writeFileSync(path.join(outDir, filename), json);
  await logToPanel('Export JSON', 'pass', filename);
  console.log(`    → Saved: tests/output/${filename}`);
}

async function testExportDB() {
  const dbData = await page.evaluate(async () => {
    const project = currentProject;
    const providers = await db.getSetting('providers');
    const routing = await db.getSetting('routing');
    return JSON.stringify({ project, providers, routing, exported_at: new Date().toISOString() }, null, 2);
  });
  const outDir = path.join(__dirname, 'output');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'e2e-project-dump.json'), dbData);
  await logToPanel('Export DB', 'pass', `${(dbData.length / 1024).toFixed(1)}KB`);
}

// ── run ─────────────────────────────────────────────────────────────
(async () => {
  await checkLLM();
  if (!llmAvailable) {
    console.log(`⚠  LM Studio not reachable at ${LLM_BASE}`);
    console.log('  Start LM Studio with gemma-4-12b-it loaded.\n');
  } else {
    console.log(`✓  LM Studio reachable — model: ${LLM_MODEL}\n`);
  }

  const port = await startServer();
  PORT = port;

  const profileDir = path.join(ROOT, 'tests', '.chrome-profile');
  if (!fs.existsSync(profileDir)) fs.mkdirSync(profileDir, { recursive: true });

  const chromePaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA + '\\Google\\Chrome\\Application\\chrome.exe',
  ];
  const chromePath = chromePaths.find(p => fs.existsSync(p));

  browser = await puppeteer.launch({
    headless: false,
    executablePath: chromePath || undefined,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      `--user-data-dir=${profileDir}`,
      '--disable-extensions',
    ],
  });
  page = browser.pages().length ? browser.pages()[0] : await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  page.on('pageerror', err => console.error('  PAGE ERROR:', err.message));

  await page.goto(BASE(), { waitUntil: 'networkidle2' });
  await seedProviders();
  await page.evaluate(() => { window._crucibleDebug = true; window._crucibleDebugLog = []; });

  // inject the visual test panel
  await injectPanel();
  await setPanel(`<div style="font-size:11px;color:#64748b;">${llmAvailable ? 'LLM online' : 'LLM offline'} — Press ENTER to advance each test</div>`);

  // make sure stdin is in the right mode for interactive input
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(false);
    process.stdin.resume();
    process.stdin.setEncoding('utf8');
  }

  const tests = [
    ['Load app',                testAppLoads],
    ['Create project',          testCreateProject],
    ['Open pipeline',           testPipelineScreen],
    ['Run Stage 1 — Signal Extraction',   testRunStage1],
    ['Approve Stage 1',         testApproveStage1],
    ['Run Stage 2 — Intent Synthesis',    testRunStage2],
    ['Approve Stage 2',         testApproveStage2],
    ['Run Stage 3 — MVP Modules',         testRunStage3],
    ['Approve Stage 3',         testApproveStage3],
    ['Run Stage 4 — Scope & Assumptions Gate', testRunStage4],
    ['Approve Stage 4',         testApproveStage4],
    ['Run Stage 5 — Technology Stack',     testRunStage5],
    ['Approve Stage 5',         testApproveStage5],
    ['Run Stage 6 — Data Model',           testRunStage6],
    ['Approve Stage 6',         testApproveStage6],
    ['Run Stage 7 — Screens, APIs & Permissions', testRunStage7],
    ['Approve Stage 7',         testApproveStage7],
    ['Run Stage 8 — Risk Register',        testRunStage8],
    ['Approve Stage 8',         testApproveStage8],
    ['Run Stage 9 — Execution Plan',       testRunStage9],
    ['Approve Stage 9',         testApproveStage9],
    ['Run Stage 10 — Implementation Backlog & Test Plan', testRunStage10],
    ['Export Markdown',         testExportMarkdown],
    ['Export Discovery Brief',  testExportBrief],
    ['Export JSON Bundle',      testExportJSON],
    ['Export DB Dump',          testExportDB],
  ];

  for (const [name, fn] of tests) {
    await runTest(name, fn);
    await new Promise(r => setTimeout(r, 300));
  }

  // show summary in panel
  const passed = results.filter(r => r.pass).length;
  const failed = results.filter(r => !r.pass).length;
  const color = failed === 0 ? '#4ade80' : '#f87171';
  await setPanel(`<div style="font-weight:bold;color:${color};padding:8px 0;">${passed} passed, ${failed} failed — Done</div>`);
  // update header
  await page.evaluate((c, p, f) => {
    const hdr = document.getElementById('test-panel-header');
    if (hdr) hdr.querySelector('span').innerHTML = `<span style="color:${c}">${p} passed, ${f} failed</span>`;
  }, color, passed, failed);

  console.log(`\n${'='.repeat(40)}`);
  console.log(`  ${passed} passed, ${failed} failed, ${results.length} total`);
  console.log(`${'='.repeat(40)}`);

  // write debug log to file
  try {
    const debugLog = await page.evaluate(() => JSON.stringify(window._crucibleDebugLog || [], null, 2));
    const outDir = path.join(__dirname, 'output');
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'e2e-debug-log.json'), debugLog);
    console.log(`\n  Debug log saved to tests/output/e2e-debug-log.json`);
  } catch (e) {
    console.error(`  Could not save debug log: ${e.message}`);
  }

  // keep browser open — user can explore the app
  console.log(`\n  Browser is still open at http://127.0.0.1:${PORT}`);
  console.log(`  Your projects are saved. Close Chrome manually when done.\n`);
  process.on('SIGINT', async () => { await browser.close(); stopServer(); process.exit(0); });
})()


