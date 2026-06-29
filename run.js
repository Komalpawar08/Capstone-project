import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('======================================================');
console.log('          BIZPILOT AI - DASHBOARD RUNNER              ');
console.log('======================================================');
console.log('[Runner] Starting BizPilot AI services...');

// Helper to spawn a process and prefix its logs
function runService(name, command, args, cwd, color) {
  const child = spawn(command, args, {
    cwd,
    shell: true
  });

  child.stdout.on('data', (data) => {
    const lines = data.toString().trim().split('\n');
    lines.forEach(line => {
      if (line.trim()) {
        console.log(`${color}[${name}]${RESET} ${line}`);
      }
    });
  });

  child.stderr.on('data', (data) => {
    const lines = data.toString().trim().split('\n');
    lines.forEach(line => {
      if (line.trim()) {
        console.error(`${RED}[${name} ERROR]${RESET} ${line}`);
      }
    });
  });

  child.on('close', (code) => {
    console.log(`[Runner] ${name} process exited with code ${code}`);
    process.exit(code);
  });

  return child;
}

// Colors for terminal logs
const RESET = '\x1b[0m';
const RED = '\x1b[31m';
const GREEN = '\x1b[32m';
const BLUE = '\x1b[34m';
const PURPLE = '\x1b[35m';

// Start Backend (Port 3001)
const backendDir = path.join(__dirname, 'backend');
console.log('[Runner] Starting Backend Server...');
const backendProcess = runService('Backend', 'npm', ['run', 'dev'], backendDir, GREEN);

// Start Frontend (Port 3000)
const frontendDir = path.join(__dirname, 'frontend');
console.log('[Runner] Starting Frontend Dev Server...');
const frontendProcess = runService('Frontend', 'npm', ['run', 'dev'], frontendDir, BLUE);

// Handle termination signals
process.on('SIGINT', () => {
  console.log('\n[Runner] Shutting down all processes...');
  backendProcess.kill();
  frontendProcess.kill();
  process.exit(0);
});
