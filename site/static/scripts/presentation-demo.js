/* The original demo scripts and their controls run unchanged. This adapter lets
   a presenter recall a cue and observe genuine keyboard, button and canvas input. */
(() => {
  const neural = document.querySelector('.network-buttons') !== null;
  const read = () => neural ? nodeCounts.slice() : currentStep;
  let previous = JSON.stringify(read());

  function notify(source) {
    const value = read();
    const next = JSON.stringify(value);
    if (next === previous) return;
    previous = next;
    window.dispatchEvent(new CustomEvent('demochange', {
      detail: neural ? {counts: value, source} : {stage: value, source},
    }));
  }

  if (neural) {
    window.presentationDemo = {
      counts: read,
      setCounts(counts) {
        if (!Array.isArray(counts) || counts.length !== 3 ||
            !counts.every(n => Number.isInteger(n) && n >= 0 && n <= maxNodes)) return;
        counts.forEach((n, i) => {
          nodeCounts[i] = n;
          buttons[i].disabled = n === maxNodes;
        });
        drawNetwork();
        notify('presenter');
      },
    };
  } else {
    window.presentationDemo = {
      stage: read,
      setStage(index) {
        if (!Number.isInteger(index)) return;
        showStep(index);
        notify('presenter');
      },
    };
  }
  document.addEventListener('keydown', () => notify('keyboard'));
  document.addEventListener('click', () => notify('pointer'));
})();
