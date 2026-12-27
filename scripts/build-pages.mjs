import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';

await new Promise((resolve, reject) => {
  const build = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', 'docs'], {
    stdio: 'inherit',
  });
  build.on('error', reject);
  build.on('exit', (code) => code === 0 ? resolve() : reject(new Error(`Build failed with code ${code}`)));
});
await writeFile('docs/.nojekyll', '');
