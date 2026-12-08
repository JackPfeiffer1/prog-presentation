// Fetch only the immediately useful resources, after the current slide has painted.
// Low-priority hints leave navigation and the visible image ahead of optional preparation.
export function prepareRehearsal(closing) {
  const requested = new Set();
  let timer, idle, current = -1, generation = 0;
  function hint(url) {
    if (requested.has(url)) return;
    requested.add(url);
    const link = document.createElement('link');
    link.rel = 'prefetch'; link.href = url; link.fetchPriority = 'low';
    document.head.append(link);
  }
  const nextPages = ['index','neural','transformers','neural-visualizer','transformer-visualizer'];
  const upcoming = [
    ['vendor/new.min.css','styles/common.css','vendor/fonts/fonts.css','styles/projector.css','vendor/fonts/space-grotesk.woff2','assets/laptop-weave.png'],
    ['styles/neural.css','assets/neural-network.svg'],
    ['assets/Steve_Jobs_presents_iPhone.jpg','assets/Motorola_Q_1.jpg'],
    ['scripts/neural-visualizer.js','scripts/presentation-demo.js'],
    ['styles/transformer-visualizer.css','scripts/transformer-visualizer.js'],
  ];
  function onSlide(slide) {
    if (slide === current) return;
    current = slide;
    const run = ++generation;
    clearTimeout(timer);
    if (idle && window.cancelIdleCallback) cancelIdleCallback(idle);
    if (slide < 11) closing.discardParked();
    if (navigator.connection?.saveData || slide === 13) return;
    const work = async () => {
      if (run !== generation || document.hidden) return;
      if (slide === 0) {
        const image = document.querySelector('.photo-wall img');
        if (image && !image.complete) await image.decode().catch(()=>{});
        if (run !== generation || document.hidden) return;
      }
      if (slide < nextPages.length) hint('site/' + nextPages[slide] + '.html');
      for (const path of upcoming[slide] || []) hint('site/static/' + path);
      if (slide === 0) hint('site/static/assets/ml-banner-'+(innerWidth<=600?'mobile':'desktop')+'.jpg');
      if (slide === 6) {
        hint('assets/plans/neural-desktop.svg');
        hint('assets/plans/neural-mobile.svg');
      }
      if (slide === 11) closing.prepare();
      if (slide === 12) closing.warm(() => current === 12 && !document.hidden);
    };
    timer = setTimeout(() => {
      if (window.requestIdleCallback) idle = requestIdleCallback(work,{timeout:1800});
      else work();
    }, slide === 0 ? 1500 : 950);
  }
  return onSlide;
}
