import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareAndroidProject } from './prepare-android-project.mjs';

/**
 * Generates a clean Capacitor Android project and applies SharpOS defaults.
 * Run from the repository root after installing dependencies and building web assets.
 */
export function generateAndroidProject({
  androidDirectory = resolve(process.cwd(), 'android'),
  run = spawnSync,
  platform = process.platform,
  prepare = prepareAndroidProject,
} = {}) {
  const command = platform === 'win32' ? 'npx.cmd' : 'npx';
  const result = run(command, ['cap', 'add', 'android'], { stdio: 'inherit' });

  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Capacitor Android project generation failed with exit code ${result.status ?? 'unknown'}.`);
  }

  return prepare(androidDirectory);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const androidDirectory = process.argv[2] ? resolve(process.argv[2]) : resolve(process.cwd(), 'android');
  const result = generateAndroidProject({ androidDirectory });
  process.stdout.write(`Generated and prepared Android project: ${JSON.stringify(result)}\\n`);
}
