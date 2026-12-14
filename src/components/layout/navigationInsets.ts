// AdSense can attach a fixed anchor beside <body> or inside it. Only observe
// those outer containers. The ad, its iframe and its settings stay untouched.
export function watchNavigationInsets() {
  const body = document.body;
  const anchors = new Set<Element>();
  let frame: number | undefined;

  function setInset(name: string, size: number) {
    const value = size ? Math.ceil(size) + 'px' : '';
    if (body.style.getPropertyValue(name) !== value) body.style.setProperty(name, value);
  }

  function measure() {
    frame = undefined;
    let top = 0;
    let bottom = 0;
    const height = window.innerHeight;
    for (const anchor of anchors) {
      if (!anchor.matches('[data-anchor-status], [data-anchor-shown]')) continue;
      const style = getComputedStyle(anchor);
      if (style.position !== 'fixed' || style.visibility === 'hidden' || style.opacity === '0') continue;
      const rect = anchor.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || rect.right <= 0 || rect.left >= window.innerWidth) continue;
      // The collapse handle can extend outside the frame.
      const handle = anchor.querySelector('.grippy-host') ? 32 : 0;
      if (rect.top <= 1 && rect.bottom > 0) top = Math.max(top, rect.bottom + handle);
      else if (rect.bottom >= height - 1 && rect.top < height) bottom = Math.max(bottom, height - rect.top + handle);
    }
    setInset('--navigation-top', top);
    setInset('--navigation-bottom', bottom);
  }

  function schedule() {
    if (frame === undefined) frame = window.requestAnimationFrame(measure);
  }

  const resize = new ResizeObserver(schedule);
  const attributes = new MutationObserver(schedule);
  function collect() {
    const next = [...document.documentElement.children, ...body.children].filter(el => el.tagName === 'INS');
    if (anchors.size === next.length && next.every(el => anchors.has(el))) return;
    for (const el of anchors) el.removeEventListener('transitionend', schedule);
    anchors.clear();
    resize.disconnect();
    attributes.disconnect();
    for (const el of next) {
      anchors.add(el);
      resize.observe(el);
      attributes.observe(el, {
        childList: true,
        attributeFilter: ['style', 'class', 'hidden', 'data-anchor-status', 'data-anchor-shown'],
      });
      el.addEventListener('transitionend', schedule);
    }
    schedule();
  }

  const children = new MutationObserver(collect);
  children.observe(document.documentElement, { childList: true });
  children.observe(body, { childList: true });
  collect();
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  return () => {
    children.disconnect();
    resize.disconnect();
    attributes.disconnect();
    for (const el of anchors) el.removeEventListener('transitionend', schedule);
    window.removeEventListener('resize', schedule);
    window.removeEventListener('pageshow', schedule);
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    setInset('--navigation-top', 0);
    setInset('--navigation-bottom', 0);
  };
}
