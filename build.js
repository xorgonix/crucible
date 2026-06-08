
const fs = require('fs');
const path = require('path');

const OUTFILE = 'crucible_combined.html';
const OUTPUT_DIR = path.join(__dirname, 'output');

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const outputPath = path.join(OUTPUT_DIR, OUTFILE);

// File patterns to collect
const patterns = {
  js: ['*.js'],
  json: ['*.json'],
  css: ['*.css'],
  html: ['*.html'],
  csv: ['*.csv']
};

function getFiles(dir, pattern) {
  const files = [];
  const items = fs.readdirSync(dir);
  
  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory() && !item.startsWith('.') && item !== 'node_modules') {
      files.push(...getFiles(fullPath, pattern));
    } else if (stat.isFile() && item.match(pattern)) {
      files.push(fullPath);
    }
  }
  
  return files;
}

function collectAllFiles() {
  const allFiles = [];
  
  for (const [type, extPatterns] of Object.entries(patterns)) {
    for (const pattern of extPatterns) {
      const regex = new RegExp(pattern.replace('*', '(.*)'));
      const files = getFiles(__dirname, regex);
      allFiles.push(...files);
    }
  }
  
  // Remove duplicates and sort
  return [...new Set(allFiles)].sort();
}

function build() {
  console.log('🔨 Building Crucible combined file...\n');
  
  const allFiles = collectAllFiles();
  
  if (allFiles.length === 0) {
    console.log('⚠️  No files found to process');
    return;
  }
  
  console.log(`📁 Found ${allFiles.length} files to process:`);
  
  // Group files by type
  const grouped = {
    css: [],
    html: [],
    js: [],
    json: [],
    csv: []
  };
  
  for (const file of allFiles) {
    const ext = path.extname(file).slice(1).toLowerCase();
    if (grouped[ext]) {
      grouped[ext].push(file);
    }
  }
  
  // Write output
  let output = '';
  
  // Process in order: CSS, HTML, JS, JSON, CSV
  const order = ['css', 'html', 'js', 'json', 'csv'];
  
  for (const type of order) {
    const files = grouped[type];
    if (files.length === 0) continue;
    
    console.log(`\n📄 ${type.toUpperCase()} files (${files.length}):`);
    
    for (const file of files) {
      const relativePath = path.relative(__dirname, file);
      const content = fs.readFileSync(file, 'utf8');
      
      output += `\n--- ${relativePath} ---\n`;
      output += content;
      output += '\n';
      
      console.log(`   ✓ ${relativePath}`);
    }
  }
  
  // Write the combined file
  fs.writeFileSync(outputPath, output, 'utf8');
  
  const stats = fs.statSync(outputPath);
  console.log(`\n✅ Build complete!`);
  console.log(`📦 Output: ${outputPath}`);
  console.log(`📊 Size: ${stats.size.toLocaleString()} bytes`);
}

// Run the build
build();


