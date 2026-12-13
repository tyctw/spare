// Inspect local scripts and preload hints in the generated HTML. This report
// excludes requests made later by JavaScript, including third-party resources.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const routes = {
  '': 'App',
  search: 'SearchPage',
  'mock-volunteer': 'MockVolunteerPage',
  results: 'ResultsPage',
  membership: 'MembershipPage',
  'scoring-rules/taipei': 'RegionScoringRulesPage',
};

const report = [];
for (const [route, component] of Object.entries(routes)) {
  const html = readFileSync(join('dist', route, 'index.html'), 'utf8');
  const resources = Array.from(
    html.matchAll(/\b(?:src|href)="\/spare\/([^"?#]+)/g),
    match => match[1],
  ).filter(file => /\.(js|css|avif|json)$/.test(file));
  const label = '/' + route;
  assert.equal(resources.length, new Set(resources).size, label + ' 重複載入資源');
  for (const file of resources) assert.ok(existsSync(join('dist', file)), label + ' 找不到 ' + file);
  assert.ok(resources.some(file => file.startsWith('assets/' + component + '-')), label + ' 缺少頁面預載');
  assert.equal(resources.includes('data/volunteer_schools.json'), ['search', 'mock-volunteer'].includes(route));
  assert.equal(resources.filter(file => file.startsWith('images/hero/')).length, route ? 0 : 2);
  const scripts = resources.filter(file => file.endsWith('.js'));
  for (const file of scripts) {
    assert.doesNotMatch(file, /\/(exceljs|ExportModal|QRCodeModal|news-|RegionModal-)/i);
  }
  const bytes = scripts.reduce((total, file) => total + gzipSync(readFileSync(join('dist', file))).length, 0);
  report.push({ '路徑': label, 'HTML 引用的 JS 檔案數': scripts.length, 'gzip KB': (bytes / 1000).toFixed(1) });
}
console.table(report);
