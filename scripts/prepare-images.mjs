import sharp from 'sharp';
import { mkdir, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

async function foldersUnder(folder) {
  const entries = await readdir(folder, { withFileTypes: true });
  const children = await Promise.all(entries.filter((entry) => entry.isDirectory())
    .map((entry) => foldersUnder(path.join(folder, entry.name))));
  return [folder, ...children.flat()];
}

async function needsUpdate(source, output) {
  try { return (await stat(output)).mtimeMs < (await stat(source)).mtimeMs; }
  catch { return true; }
}

let count = 0;
for (const folder of await foldersUnder('assets/vehicles')) {
  const files = (await readdir(folder)).filter((name) => /^\d{3,}\.jpg$/i.test(name)).sort();
  const outputFolder = path.join('public', path.relative('assets', folder));
  if (files.length) await mkdir(outputFolder, { recursive: true });
  for (let index = 1; index < files.length; index++) {
    if (Number(path.parse(files[index]).name) !== Number(path.parse(files[index - 1]).name) + 1) {
      throw new Error(`Non-consecutive frame sequence in ${folder}: ${files[index]}`);
    }
  }
  let dimensions;
  for (const file of files) {
    const source = path.join(folder, file);
    const { width, height } = await sharp(source).metadata();
    if (!width || !height) throw new Error(`Invalid image dimensions: ${source}`);
    if (dimensions && (width !== dimensions.width || height !== dimensions.height)) {
      throw new Error(`Sequence dimensions differ in ${folder}: ${file}`);
    }
    dimensions = { width, height };
    const stem = path.join(outputFolder, path.parse(file).name);
    const variants = [
      ...(width > 480 ? [['small', 480, 92]] : []),
      ...(width > 1280 ? [['medium', 1280, 95]] : []),
      ...(width > 1920 ? [['large', 1920, 95]] : []),
      ['', width, 95],
    ];
    for (const [name, size, quality] of variants) {
      const output = `${stem}${name ? `.${name}` : ''}.webp`;
      if (await needsUpdate(source, output)) {
        await sharp(source).resize({ width: size, withoutEnlargement: true })
          .webp({ quality, effort: 4 }).toFile(output);
      }
    }
    count++;
  }
}

const logo = 'assets/brand/velocity-x.jpeg';
for (const width of [360, 720, 1050]) {
  const output = `public/brand/velocity-x-${width}.webp`;
  if (await needsUpdate(logo, output)) {
    await sharp(logo).resize({ width, withoutEnlargement: true }).webp({ quality: 96 }).toFile(output);
  }
}
console.log(`Checked ${count} source frames and prepared responsive WebP variants.`);
