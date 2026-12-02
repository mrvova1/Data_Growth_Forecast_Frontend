import { spawnSync } from 'node:child_process';

const executable = process.platform === 'win32' ? 'vite.cmd' : 'vite';
const result = spawnSync(executable, ['build', '--mode', 'pages'], {
  stdio: 'inherit',
  env: process.env,
});

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
