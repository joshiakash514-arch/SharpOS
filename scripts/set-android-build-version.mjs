import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export async function setAndroidBuildVersion(appGradlePath, versionCode, versionName) {
  const numericCode = Number(versionCode);
  if (!Number.isSafeInteger(numericCode) || numericCode < 1) {
    throw new TypeError('Android versionCode must be a positive safe integer.');
  }
  if (typeof versionName !== 'string' || !/^[0-9A-Za-z][0-9A-Za-z.+-]{0,49}$/.test(versionName)) {
    throw new TypeError('Android versionName must be 1-50 safe version characters.');
  }

  const path = resolve(appGradlePath);
  const source = await readFile(path, 'utf8');
  const codeMatches = [...source.matchAll(/^\s*versionCode\s+\d+\s*$/gm)];
  const nameMatches = [...source.matchAll(/^\s*versionName\s+["'][^"']+["']\s*$/gm)];

  if (codeMatches.length !== 1 || nameMatches.length !== 1) {
    throw new Error(
      `Expected exactly one versionCode and versionName declaration; found ${codeMatches.length} and ${nameMatches.length}.`,
    );
  }

  const updated = source
    .replace(/^\s*versionCode\s+\d+\s*$/m, `        versionCode ${numericCode}`)
    .replace(/^\s*versionName\s+["'][^"']+["']\s*$/m, `        versionName "${versionName}"`);

  await writeFile(path, updated);
  return Object.freeze({ versionCode: numericCode, versionName });
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const [, , appGradlePath, versionCode, versionName] = process.argv;
  if (!appGradlePath || !versionCode || !versionName) {
    throw new Error('Usage: node scripts/set-android-build-version.mjs <app/build.gradle> <versionCode> <versionName>');
  }
  const result = await setAndroidBuildVersion(appGradlePath, versionCode, versionName);
  process.stdout.write(`Configured Android build version: ${JSON.stringify(result)}\n`);
}
