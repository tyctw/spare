import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { PassThrough, Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const exceljsRequire = createRequire(require.resolve('exceljs'));
const archiverRequire = createRequire(exceljsRequire.resolve('archiver'));
const zipStreamRequire = createRequire(archiverRequire.resolve('zip-stream'));
const archiverUtilsRequire = createRequire(archiverRequire.resolve('archiver-utils'));
const globRequire = createRequire(archiverUtilsRequire.resolve('glob'));
const readdirGlobRequire = createRequire(archiverRequire.resolve('readdir-glob'));
const packages = [
  ['glob', globRequire, '5.1.4'],
  ['readdir-glob', readdirGlobRequire, '2.1.7'],
];

for (const [name, dependencyRequire, version] of packages) {
  test(`${name}: patched brace-expansion, normal expansion and bounded hostile patterns`, () => {
    const minimatchRequire = createRequire(dependencyRequire.resolve('minimatch'));
    assert.equal(minimatchRequire('brace-expansion/package.json').version, version);
    const braceExpansion = minimatchRequire('brace-expansion');
    const expand = braceExpansion.expand ?? braceExpansion;
    assert.deepEqual(expand('school-{a,b}-{1..3}'), [
      'school-a-1', 'school-a-2', 'school-a-3',
      'school-b-1', 'school-b-2', 'school-b-3',
    ]);
    // Isolate hostile inputs so a future vulnerable dependency cannot hang
    // the test runner or terminate it with stack exhaustion.
    const script = `
      const braceExpansion = require(${JSON.stringify(minimatchRequire.resolve('brace-expansion'))});
      const expand = braceExpansion.expand ?? braceExpansion;
      expand('{' + '{a},'.repeat(7000) + 'b}');
      expand('{a}' + '}'.repeat(64000) + ',z}');
      expand('{'.repeat(16000) + 'a' + '}'.repeat(16000));
    `;
    execFileSync(process.execPath, ['-e', script], { timeout: 4000 });
  });
}

test('Both archive utilities resolve patched glob and can expand file patterns', () => {
  const cwd = fileURLToPath(new URL('../', import.meta.url));
  for (const dependencyRequire of [archiverRequire, zipStreamRequire]) {
    const utilityRequire = createRequire(dependencyRequire.resolve('archiver-utils'));
    assert.equal(utilityRequire('glob/package.json').version, '14.0.6');
    const matches = dependencyRequire('archiver-utils').file.expand({ cwd }, 'package*.json');
    assert.deepEqual(matches.sort(), ['package-lock.json', 'package.json']);
  }
});

test('ExcelJS can export and reload an XLSX in memory', async () => {
  const ExcelJS = require('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.addWorksheet('志願清單').addRow(['機械科', '電子科']);
  const output = await workbook.xlsx.writeBuffer();
  const restored = new ExcelJS.Workbook();
  await restored.xlsx.load(output);
  assert.equal(restored.getWorksheet('志願清單').getCell('A1').value, '機械科');
  assert.equal(restored.getWorksheet('志願清單').getCell('B1').value, '電子科');
});

test('ExcelJS streaming XLSX writer and reader work with the patched archive dependencies', async () => {
  const ExcelJS = require('exceljs');
  const stream = new PassThrough();
  const chunks = [];
  stream.on('data', chunk => chunks.push(chunk));
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({ stream });
  workbook.addWorksheet('學校比較').addRow(['普通科', 23]).commit();
  await workbook.commit();

  const restored = new ExcelJS.stream.xlsx.WorkbookReader(Readable.from(chunks), {});
  const rows = [];
  for await (const sheet of restored) {
    assert.equal(sheet.name, '學校比較');
    for await (const row of sheet) rows.push(row.values.slice(1));
  }
  assert.deepEqual(rows, [['普通科', 23]]);
});
