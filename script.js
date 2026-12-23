(function () {
  const home = document.querySelector('.home');
  const strip = home && home.querySelector('.strip');
  if (!strip) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Scrolling down with a mouse wheel moves the project tiles sideways.
  // At either end of the strip, the wheel goes back to normal page scrolling.
  // On a project page this starts once the home page has filled the screen.
  let target = 0;
  let frame = 0;

  function glide() {
    const gap = target - strip.scrollLeft;
    if (Math.abs(gap) < 1) { strip.scrollLeft = target; frame = 0; return; }
    strip.scrollLeft += gap > 0 ? Math.max(1, gap * 0.2) : Math.min(-1, gap * 0.2);
    frame = requestAnimationFrame(glide);
  }

  home.addEventListener('wheel', function (e) {
    // Let sideways trackpad swipes scroll the strip on their own.
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (home.getBoundingClientRect().top > 1) return;

    const step = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; // lines → pixels
    const max = strip.scrollWidth - strip.clientWidth;
    if (!frame) target = strip.scrollLeft;
    const next = Math.max(0, Math.min(max, target + step));
    if (Math.abs(next - target) < 1 && !frame) return;

    e.preventDefault();
    target = next;
    if (reduce.matches) strip.scrollLeft = target;
    else if (!frame) frame = requestAnimationFrame(glide);
  }, { passive: false });

  // The tile videos loop silently. They load as you get near them, play while
  // they are on screen, and stay still for visitors who have reduced motion on.
  const videos = strip.querySelectorAll('video');
  const onScreen = new Set();

  function sync(v) {
    v.muted = true;
    if (onScreen.has(v) && !reduce.matches) {
      const p = v.play();
      if (p && p.catch) p.catch(function () {});
    } else {
      v.pause();
    }
  }

  const near = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.preload = 'auto';
      near.unobserve(e.target);
    });
  }, { rootMargin: '2000px' });

  const seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) onScreen.add(e.target); else onScreen.delete(e.target);
      sync(e.target);
    });
  });

  videos.forEach(function (v) { near.observe(v); seen.observe(v); });
  if (reduce.addEventListener) reduce.addEventListener('change', function () { videos.forEach(sync); });
})();
