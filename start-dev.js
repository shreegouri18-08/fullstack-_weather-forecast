const { execFileSync, spawn } = require('child_process');
const path = require('path');

const rootDir = __dirname;
const isWin = process.platform === 'win32';
const children = [];

function launch(name, folder, script) {
  const command = isWin ? 'cmd.exe' : 'npm';
  const args = isWin ? ['/d', '/s', '/c', `npm run ${script}`] : ['run', script];

  const child = spawn(command, args, {
    cwd: path.join(rootDir, folder),
    stdio: ['ignore', 'pipe', 'pipe']
  });

  const prefix = `[${name}] `;
  child.stdout.on('data', (chunk) => {
    process.stdout.write(
      chunk
        .toString()
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => `${prefix}${line}\n`)
        .join('')
    );
  });

  child.stderr.on('data', (chunk) => {
    process.stderr.write(
      chunk
        .toString()
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => `${prefix}${line}\n`)
        .join('')
    );
  });

  child.on('exit', (code) => {
    console.log(`${prefix}exited with code ${code ?? 0}`);
  });

  children.push(child);
  return child;
}

const shutdown = () => {
  for (const child of children) {
    if (!child.pid) continue;
    try {
      if (process.platform === 'win32') {
        execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      } else if (!child.killed) {
        child.kill('SIGTERM');
      }
    } catch {
      // process already exited
    }
  }
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

console.log('Starting Weather Forecast Backend (port 5000) and Frontend (port 3000)...');
launch('backend', 'backend', 'dev');
launch('frontend', 'frontend', 'dev');
