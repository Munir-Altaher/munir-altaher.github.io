(function () {
  const page = document.querySelector('.page');
  if (!page) return;

  const home = Number(page.dataset.project);   // this page's project, 1 to 6
  const stage = page.querySelector('.stage');
  const layers = page.querySelectorAll('.layer');
  const infos = page.querySelectorAll('.info');
  const picks = page.querySelectorAll('.pick');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = home;
  let stageVisible = true;

  function play(v) {
    const p = v.play();
    if (p && p.catch) p.catch(function () {});
  }

  // Only the video on show plays. All of them stay still for visitors who
  // have reduced motion turned on.
  function syncVideos() {
    layers.forEach(function (layer, i) {
      const v = layer.querySelector('video');
      v.muted = true;
      if (i + 1 === active && stageVisible && !reduce.matches) play(v);
      else v.pause();
    });
  }

  // Pointing at a project in the list previews it in the opening video.
  function select(i) {
    if (!i || i === active) return;
    active = i;
    layers.forEach(function (el, n) { el.classList.toggle('on', n + 1 === i); });
    infos.forEach(function (el, n) {
      el.classList.toggle('on', n + 1 === i);
      el.setAttribute('aria-hidden', String(n + 1 !== i));
    });
    picks.forEach(function (el, n) { el.classList.toggle('on', n + 1 === i); });
    syncVideos();
  }

  picks.forEach(function (a) {
    const i = Number(a.dataset.i);
    a.addEventListener('mouseenter', function () { if (stageVisible) select(i); });
    a.addEventListener('focus', function () { if (stageVisible) select(i); });
  });

  // Scale the page to the screen width: 1440px wide is 100%.
  function fit() {
    const w = window.innerWidth;
    const z = w >= 900 ? Math.max(0.62, Math.min(2.6, w / 1440)) : 1;
    document.documentElement.style.setProperty('--z', z);
  }

  // Scrolling past the end of the project carries on into the home page, and
  // it only goes one way. As it reaches the top bar the menu switches to Home.
  // Once it fills the screen the project is taken away, so there is nothing
  // above it to scroll back to.
  const homePage = document.querySelector('.home');
  const links = page.querySelectorAll('.nav a');
  const projectsCurrent = links[1].getAttribute('aria-current');
  const mouse = window.matchMedia('(hover: hover)');
  let atHome = false;
  let left = false;       // the project has been taken away
  let touching = false;
  let settle = 0;

  function enterHome(yes) {
    if (yes === atHome) return;
    atHome = yes;
    if (yes) { links[0].setAttribute('aria-current', 'page'); links[1].removeAttribute('aria-current'); }
    else { links[1].setAttribute('aria-current', projectsCurrent); links[0].removeAttribute('aria-current'); }
  }

  function leaveProject() {
    const top = homePage.getBoundingClientRect().top;
    if (left || top > 1) return;
    left = true;
    document.documentElement.classList.add('left-project');
    window.scrollTo({ top: Math.max(0, -top), behavior: 'instant' });   // same view as before
    document.title = 'Munir Al Taher — Electrical Engineering Portfolio';
    // Browsers only allow this on a real website, not for files opened from a folder.
    try { history.pushState(null, '', new URL('index.html', location.href).href); } catch (e) {}
    onScroll();
  }

  // Wait for a pause before taking the project away, so a swipe is never cut short.
  function watchHome() {
    if (left) return;
    clearTimeout(settle);
    if (homePage.getBoundingClientRect().top > 1) return;
    const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    if (end && mouse.matches && !touching) leaveProject();
    else settle = setTimeout(function () { if (!touching) leaveProject(); }, 140);
  }

  window.addEventListener('touchstart', function () { touching = true; leaveProject(); }, { passive: true });
  ['touchend', 'touchcancel'].forEach(function (t) {
    window.addEventListener(t, function (e) { touching = e.touches.length > 0; watchHome(); }, { passive: true });
  });
  window.addEventListener('wheel', function (e) { if (e.deltaY < 0) leaveProject(); }, { passive: true });
  window.addEventListener('keydown', leaveProject);

  // The browser's Back button brings the project back.
  window.addEventListener('popstate', function () { if (left) location.reload(); });

  // The menus float over the page: white on dark backgrounds, black on light.
  const tones = page.querySelectorAll('.tone');
  const zones = page.querySelectorAll('.tz, .clip, .pic > .ink, [data-dark]');
  function onScroll() {
    const rects = Array.prototype.map.call(zones, function (z) {
      const picture = !z.classList.contains('tz');
      return [z.getBoundingClientRect(), picture || z.dataset.bg === 'dark', picture];
    });
    tones.forEach(function (el) {
      const r = el.getBoundingClientRect();
      const y = r.top + r.height / 2;
      let dark = false, over = false;
      rects.forEach(function (z) {
        const b = z[0];
        if (y >= b.top && y < b.bottom && r.right > b.left && r.left < b.right) { dark = z[1]; over = z[2]; }
      });
      el.classList.toggle('tk', !dark);
      el.classList.toggle('over', over);
    });
    enterHome(left || homePage.getBoundingClientRect().top < 60);
    watchHome();
    const visible = stage.getBoundingClientRect().bottom > 0;
    if (visible !== stageVisible) {
      stageVisible = visible;
      if (!visible) select(home);
      syncVideos();
    }
  }

  // Videos inside the page play while they are on screen, with a pause button.
  page.querySelectorAll('.clip').forEach(function (box) {
    const v = box.querySelector('video');
    const b = box.querySelector('.clip-b');
    let stopped = reduce.matches;
    v.muted = true;
    function label() { b.textContent = v.paused ? 'Play' : 'Pause'; }
    v.addEventListener('play', label);
    v.addEventListener('pause', label);
    b.addEventListener('click', function () {
      stopped = !v.paused;
      if (stopped) v.pause(); else play(v);
    });
    new IntersectionObserver(function (entries) {
      const e = entries[entries.length - 1];
      if (!e.isIntersecting) v.pause();
      else if (!stopped) play(v);
    }, { threshold: 0.35 }).observe(v);
  });

  // Air Brakes: the "Open the flaps" slider redraws the flight path.
  // Illustrative only: the motor burns for 2 s and the flaps open at 2.8 s.
  const range = document.getElementById('flap-range');
  if (range) {
    const path = document.getElementById('flap-path');
    const dot = document.getElementById('flap-peak');
    const out = document.getElementById('flap-out');

    const flight = function (open) {
      let t = 0, h = 0, v = 0, peak = null;
      const pts = [];
      for (let i = 0; i < 451; i++) {
        const k = 0.008 + (t >= 2.8 - 1e-6 ? 0.052 * open : 0);
        const acc = (t < 2 - 1e-6 ? 3 : -1) - (t >= 2 - 1e-6 ? k * v * Math.abs(v) : 0);
        if (t >= 2.8 - 1e-6 && i % 4 === 0) pts.push([t, h]);
        v += acc * 0.02; h += v * 0.02; t += 0.02;
        if (!peak && v <= 0) peak = [t, h];
        if (h < 0) break;
      }
      return { peak: peak, d: 'M' + pts.map(function (p) {
        return (p[0] / 9 * 1000).toFixed(1) + ',' + (440 - p[1] / 25 * 440).toFixed(1);
      }).join(' L') };
    };

    const draw = function () {
      const open = Number(range.value) / 100;
      const f = flight(open);
      path.setAttribute('d', f.d);
      dot.style.left = (f.peak[0] / 9 * 100).toFixed(2) + '%';
      dot.style.top = (100 - f.peak[1] / 25 * 100).toFixed(2) + '%';
      out.textContent = open < 0.01 ? 'Closed: it flies past the target.'
        : open < 0.44 ? 'Not open enough: still too high.'
        : open <= 0.56 ? 'Open the right amount: it peaks at the target.'
        : 'Open too far: it falls short.';
    };

    range.addEventListener('input', draw);
    draw();
  }

  fit();
  onScroll();
  syncVideos();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { fit(); onScroll(); });
  if (reduce.addEventListener) reduce.addEventListener('change', syncVideos);

  // Fetch the other opening videos once this page has finished loading.
  window.addEventListener('load', function () {
    layers.forEach(function (layer) { layer.querySelector('video').preload = 'auto'; });
  });
})();
