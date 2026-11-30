import { copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const candidates = [
  resolve('node_modules/pdfjs-dist/build/pdf.worker.min.mjs'),
  resolve('node_modules/pdfjs-dist/build/pdf.worker.mjs'),
];

const src = candidates.find((p) => existsSync(p));
if (!src) {
  console.warn('[copy-pdf-worker] Could not find pdf.worker in node_modules/pdfjs-dist/build');
  process.exit(0);
}

mkdirSync(resolve('public/assets'), { recursive: true });
copyFileSync(src, resolve('public/assets/pdf.worker.mjs'));
console.log('[copy-pdf-worker] Copied', src, '-> public/assets/pdf.worker.mjs');
