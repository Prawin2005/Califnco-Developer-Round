const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const envFile = path.join(__dirname, '.env');
const extraEnv = {
  GENERIC_TIMEZONE: 'Asia/Kolkata',
  TZ: 'Asia/Kolkata',
  N8N_BLOCK_ENV_ACCESS_IN_NODE: 'false',
  N8N_PORT: '5678',
};

if (fs.existsSync(envFile)) {
  const lines = fs.readFileSync(envFile, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    const val = m[2].replace(/^['"]|['"]$/g, '').trim();
    if (val) extraEnv[m[1]] = val;
  }
}

console.log('Starting local n8n on http://localhost:5678...');
const child = spawn('n8n.cmd', ['start'], {
  env: { ...process.env, ...extraEnv },
  shell: true,
  stdio: 'inherit',
});

child.on('exit', (code) => process.exit(code ?? 0));
