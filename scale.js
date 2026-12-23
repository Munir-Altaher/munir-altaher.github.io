// Scales the top bar to the screen width (1440px wide is 100%), so it is the
// same size here as on the project pages. Loaded in <head> to avoid a jump.
(function () {
  function fit() {
    const w = window.innerWidth;
    const z = w >= 900 ? Math.max(0.62, Math.min(2.6, w / 1440)) : 1;
    document.documentElement.style.setProperty('--z', z);
  }
  fit();
  window.addEventListener('resize', fit);
})();
