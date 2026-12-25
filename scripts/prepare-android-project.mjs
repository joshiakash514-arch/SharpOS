import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';


function setAndroidStyleItem(source, styleName, itemName, value) {
  const stylePattern = new RegExp(\`(<style\\\\s+name="\${styleName}"[^>]*>)([\\\\s\\\\S]*?)(<\\\\/style>)\`);
  const match = source.match(stylePattern);
  if (!match) throw new Error(\`Expected Android theme style "\${styleName}" in styles.xml.\`);
  const itemPattern = new RegExp(\`<item\\\\s+name="\${itemName}"\\\\s*>[\\\\s\\\\S]*?<\\\\/item>\`, 'g');
  const items = match[2].match(itemPattern) || [];
  if (items.length > 1) throw new Error(\`Expected one Android theme item "\${itemName}" in "\${styleName}".\`);
  const item = \`        <item name="\${itemName}">\${value}</item>\`;
  const body = items.length === 1
    ? match[2].replace(itemPattern, item)
    : \`\${match[2].trimEnd()}\\n\${item}\\n    \`;
  return source.replace(stylePattern, \`\${match[1]}\${body}\${match[3]}\`);
}

function replaceSetting(source, current, desired, label) {
  const currentCount = source.split(current).length - 1;
  const desiredCount = source.split(desired).length - 1;

  if (desiredCount === 1 && currentCount === 0) return source;
  if (desiredCount !== 0 || currentCount !== 1) {
    throw new Error(`Expected exactly one unambiguous ${label} setting; found ${currentCount} old and ${desiredCount} desired settings.`);
  }
  return source.replace(current, desired);
}

export async function prepareAndroidProject(androidDirectory) {
  const androidRoot = resolve(androidDirectory);
  const variablesPath = resolve(androidRoot, 'variables.gradle');
  const appGradlePath = resolve(androidRoot, 'app/build.gradle');
  const manifestPath = resolve(androidRoot, 'app/src/main/AndroidManifest.xml');
  const filePathsPath = resolve(androidRoot, 'app/src/main/res/xml/file_paths.xml');
  const stylesPath = resolve(androidRoot, 'app/src/main/res/values/styles.xml');

  let variables = await readFile(variablesPath, 'utf8');
  variables = replaceSetting(variables, 'minSdkVersion = 26', 'minSdkVersion = 29', 'minimum SDK API 29');
  if (!/^\s*minSdkVersion\s*=\s*29\s*$/m.test(variables)) {
    throw new Error('Android minimum SDK must be API 29.');
  }
  if (!/^\s*targetSdkVersion\s*=\s*37\s*$/m.test(variables)) {
    throw new Error('Expected the reviewed Android 17 prerelease target SDK API 37.');
  }
  await writeFile(variablesPath, variables);

  let appGradle = await readFile(appGradlePath, 'utf8');
  const targetSdkLine = '        targetSdkVersion rootProject.ext.targetSdkVersion';
  const minSdkLine = '        minSdkVersion rootProject.ext.minSdkVersion';
  const targetCount = appGradle.split(targetSdkLine).length - 1;
  const minCount = appGradle.split(minSdkLine).length - 1;
  if (targetCount === 0 && minCount === 1) {
    appGradle = appGradle.replace(minSdkLine, `${minSdkLine}\n${targetSdkLine}`);
    await writeFile(appGradlePath, appGradle);
  } else if (targetCount !== 1 || minCount !== 1) {
    throw new Error('Expected exactly one app minimum SDK and target SDK setting.');
  }

  let manifest = await readFile(manifestPath, 'utf8');
  manifest = replaceSetting(manifest, 'android:allowBackup="true"', 'android:allowBackup="false"', 'Android automatic backup policy');
  if (/android:usesCleartextTraffic\s*=\s*"true"/.test(manifest)) {
    throw new Error('Cleartext traffic must remain disabled.');
  }
  const permissions = [...manifest.matchAll(/<uses-permission\s+android:name="([^"]+)"/g)].map((match) => match[1]);
  if (permissions.some((permission) => permission !== 'android.permission.INTERNET')) {
    throw new Error(`Unexpected Android permissions: ${permissions.join(', ')}`);
  }
  await writeFile(manifestPath, manifest);

  let styles = await readFile(stylesPath, 'utf8');
  const systemBarItems = [
    ['android:statusBarColor', '#08070b'],
    ['android:windowLightStatusBar', 'false'],
    ['android:navigationBarColor', '#08070b'],
    ['android:windowLightNavigationBar', 'false'],
    ['android:windowDrawsSystemBarBackgrounds', 'true'],
  ];
  for (const styleName of ['AppTheme.NoActionBar', 'AppTheme.NoActionBarLaunch']) {
    for (const [itemName, value] of systemBarItems) {
      styles = setAndroidStyleItem(styles, styleName, itemName, value);
    }
  }
  await writeFile(stylesPath, styles);

  const filePaths = `<?xml version="1.0" encoding="utf-8"?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
    <cache-path name="my_cache_images" path="." />
</paths>
`;
  await writeFile(filePathsPath, filePaths);

  return { minSdkVersion: 29, targetSdkVersion: 37, allowBackup: false, fileProviderPaths: ['cache-path'], systemBars: { statusBarColor: '#08070b', navigationBarColor: '#08070b', lightStatusBarIcons: false, lightNavigationBarIcons: false } };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  const androidDirectory = process.argv[2] ?? resolve(process.cwd(), 'android');
  const result = await prepareAndroidProject(androidDirectory);
  process.stdout.write(`Prepared Android project: ${JSON.stringify(result)}\n`);
}
