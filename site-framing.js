// Measure the authored page, then scale its entire browser viewport together.
// Content, typography, breakpoints and pointer coordinates belong to the website.
const targets = [
  [],
  ['main article:last-child', 'main article:nth-child(2) h2'],
  ['main > section:last-child ol', '.network-link'],
  ['main > section:nth-child(3)', 'main > figure:first-of-type'],
  ['.network-buttons'],
  ['main > div > section:not([hidden])'],
];

export function mountSiteFraming(frame, slide) {
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  const viewport = frame.parentElement;
  const scene = viewport.closest('.frame-scene');
  let beat = 0;
  let queued = 0;
  let active = true;

  function fit() {
    if (!active || !viewport.clientWidth || !viewport.clientHeight) return;
    const phone = slide === 1 && scene.classList.contains('mobile');
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;
    // Above 814px the native desktop content reaches its authored 750px maximum.
    // A consistent phone width always selects the website's own mobile breakpoint.
    const phoneWidth = 430;
    if (phone || frame.clientWidth < 814) {
      frame.style.width = (phone ? phoneWidth : Math.max(814, width)) + 'px';
    }
    const selectors = targets[slide];
    const target = doc.querySelector(selectors[beat] || selectors[0]);
    if (!target) return;
    const margin = slide === 4 ? 54 : 14;
    const bottom = Math.ceil(target.getBoundingClientRect().bottom + win.scrollY);
    let zoom;
    if (phone) {
      // Size the handset around the original stacked topic links.
      const desired = Math.min(scene.clientWidth * .65, 390,
        (scene.clientHeight * .89 - 5) * phoneWidth / (bottom + 10));
      scene.style.setProperty('--phone-width', desired.toFixed(2) + 'px');
      zoom = viewport.clientWidth / phoneWidth;
    } else {
      zoom = Math.min(1, width / 814, (height - Math.min(margin,height*.09)) / Math.max(1,bottom));
    }
    if (zoom <= 0) return;
    frame.style.width = (phone ? phoneWidth : Math.ceil(width / zoom)) + 'px';
    frame.style.height = Math.ceil(height / zoom) + 'px';
    frame.style.transform = 'scale(' + zoom + ')';
  }

  function queue() {
    if (active && !queued) queued = requestAnimationFrame(() => {queued = 0;fit()});
  }
  function setBeat(next) {
    beat = next;
    if (win.scrollY || win.scrollX) win.scrollTo(0,0);
    fit();
  }
  const observer = new ResizeObserver(queue);
  observer.observe(viewport);
  observer.observe(doc.body);
  for (const img of doc.images) img.addEventListener('load',queue);
  doc.fonts.ready.then(queue);
  return {setBeat, dispose(){
    active=false;
    cancelAnimationFrame(queued);
    observer.disconnect();
    for (const img of doc.images) img.removeEventListener('load',queue);
  }};
}
