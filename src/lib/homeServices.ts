type Service = () => void;

// Protect the first render and rapid menu reopenings. A membership response
// or LINE exchange can finish long after the original start timer fired.
export function createHomeServiceScheduler() {
  const pending = new Set<Service>();
  let menuOpen = false;
  let menuQuietUntil = 0;
  let readyAt = performance.now() + 5_000;
  let timer: number | undefined;

  function flush() {
    window.clearTimeout(timer);
    if (!pending.size || menuOpen || document.hidden) return;
    const remaining = Math.max(readyAt, menuQuietUntil) - performance.now();
    if (remaining > 0) {
      timer = window.setTimeout(flush, Math.ceil(remaining));
      return;
    }
    const jobs = [...pending];
    pending.clear();
    for (const job of jobs) job();
  }

  function onInteraction() {
    if (menuOpen) return;
    readyAt = performance.now() + 650;
    flush();
  }

  window.addEventListener('pointerdown', onInteraction, { passive: true });
  window.addEventListener('keydown', onInteraction);
  window.addEventListener('admission-menu-change', (event) => {
    menuOpen = (event as CustomEvent<boolean>).detail;
    if (!menuOpen) menuQuietUntil = performance.now() + 1_800;
    flush();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      readyAt = performance.now() + 5_000;
      flush();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) readyAt = Math.max(readyAt, performance.now() + 650);
    flush();
  });

  return function whenQuiet(job: Service) {
    pending.add(job);
    flush();
  };
}
