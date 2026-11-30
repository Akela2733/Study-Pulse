import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { zipSync, strToU8 } from 'fflate';

const extensionDirectory = resolve('dist');
const outputDirectory = resolve('public/branding');
const outputPath = resolve(outputDirectory, 'studypulse-extension.zip');
const files = {};

async function addDirectory(directory) {
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const filePath = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      await addDirectory(filePath);
      continue;
    }

    const archivePath = relative(extensionDirectory, filePath).split(sep).join('/');
    files[archivePath] = await readFile(filePath);
  }
}

if (!(await readdir(extensionDirectory)).includes('manifest.json')) {
  throw new Error('Build the browser extension before packaging it (missing dist/manifest.json).');
}

await addDirectory(extensionDirectory);
files['README.txt'] = strToU8(
  'StudyPulse browser extension\n\n'
  + '1. Extract this ZIP file.\n'
  + '2. Open chrome://extensions in Google Chrome, or edge://extensions in Microsoft Edge.\n'
  + '3. Turn on Developer mode.\n'
  + '4. Select Load unpacked and choose the extracted folder containing manifest.json.\n',
);

await mkdir(outputDirectory, { recursive: true });
await writeFile(outputPath, zipSync(files, { level: 6 }));
console.log(`Created browser extension package: ${outputPath}`);