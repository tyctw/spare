import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const scheduler = stripTypeScriptTypes(read('../src/lib/homeServices.ts').replace('export function', 'function'));
const bootstrap = read('../public/bootstrap.js');

// Exercise the actual script insertion points without contacting any provider.
function setup(exchange = Promise.resolve(false)) {
  let now = 0;
  const timers = new Map();
  const scripts = [];
  const document = Object.assign(new EventTarget(), {
    hidden: false,
    getElementById: () => null,
    createElement: () => ({}),
    head: { appendChild: script => scripts.push(new URL(script.src).hostname) },
  });
  const window = Object.assign(new EventTarget(), {
    frames: { googlefcPresent: true },
    __lineLoginExchangePromise: exchange,
    clearTimeout: id => timers.delete(id),
    setTimeout(fn, delay) {
      const id = Symbol();
      timers.set(id, { fn, due: now + delay });
      return id;
    },
  });
  const whenQuiet = runInNewContext(
    bootstrap + '\n' + scheduler + '\ncreateHomeServiceScheduler()',
    { window, document, performance: { now: () => now }, Promise },
  );
  window.dispatchEvent(new CustomEvent('admission-third-party-ready', { detail: { whenQuiet } }));
  const menu = open => window.dispatchEvent(new CustomEvent('admission-menu-change', { detail: open }));
  function advance(ms) {
    now += ms;
    for (const [id, timer] of timers) {
      if (timer.due <= now) {
        timers.delete(id);
        timer.fn();
      }
    }
  }
  return { window, document, scripts, menu, advance };
}

const nextTurn = () => new Promise(resolve => setImmediate(resolve));

test('late membership response waits for the last close and loads each ad script only once', async () => {
  const { window, scripts, menu, advance } = setup();
  await nextTurn();
  advance(5_000);
  assert.deepEqual(scripts, ['www.googletagmanager.com']);
  menu(true);
  window.loadAdmissionAds();
  advance(6_000);
  menu(false);
  advance(1_600);
  menu(true);
  window.loadAdmissionAds();
  advance(500);
  menu(false);
  window.dispatchEvent(new Event('pointerdown'));
  advance(1_799);
  assert.equal(scripts.length, 1);
  advance(1);
  window.loadAdmissionAds();
  assert.deepEqual(scripts, ['www.googletagmanager.com', 'pagead2.googlesyndication.com', 'fundingchoicesmessages.google.com']);
});

test('a late LINE exchange respects the menu and queued ads recheck membership', async () => {
  const { promise, resolve } = Promise.withResolvers();
  const { window, scripts, menu, advance } = setup(promise);
  advance(5_000);
  menu(true);
  resolve(true);
  await nextTurn();
  window.loadAdmissionAds();
  menu(false);
  window.disableAdmissionAds();
  advance(1_799);
  assert.deepEqual(scripts, []);
  advance(1);
  assert.deepEqual(scripts, ['www.googletagmanager.com']);
});

test('hidden pages and a back-forward cache restore defer the pending work', async () => {
  const { window, document, scripts, advance } = setup();
  await nextTurn();
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  advance(6_000);
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
  advance(4_999);
  assert.deepEqual(scripts, []);
  advance(1);
  assert.deepEqual(scripts, ['www.googletagmanager.com']);
});
