/* Технолайн — первый экран: видео заката, заголовок, который «живёт» вместе со светом, меню. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const mqMobile = matchMedia('(max-width:1023px), (max-aspect-ratio:4/5)');   // мобильная раскладка
  const mqTall = matchMedia('(max-aspect-ratio:4/5)');                          // вертикальный экран → вертикальное видео
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- видео ---------- */
  const video = $('#heroVideo');
  const replay = $('#replay');
  const hero = $('#hero'), media = $('.hero__media'), title = $('#heroTitle'), copy = $('.hero__copy');
  const T = { darkFrom: 0.6, darkTo: 1.55, outage: 2.9, glowPeak: 3.4 };   // секунды ролика
  const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const rgb = c => `rgb(${c.join(',')})`;
  const C = { t1Day: [22, 24, 30], t1Night: [255, 255, 255], t2Day: [200, 108, 20], t2Night: [246, 162, 58] };
  let tag = null;

  // пишем переменные только в заголовок и только когда значение реально поменялось — без пересчёта стилей всей страницы
  const prev = {};
  const setVar = (k, v) => { if (prev[k] !== v) { prev[k] = v; copy.style.setProperty(k, v); } };
  function paint(t) {
    // днём на светлом небе текст тёмный, в сумерках светлеет; на телефоне над текстом тёмная растяжка — он всегда светлый
    const night = mqMobile.matches ? 1 : smooth((t - T.darkFrom) / (T.darkTo - T.darkFrom));
    setVar('--t1', rgb(mix(C.t1Day, C.t1Night, night)));
    setVar('--t2', rgb(mix(C.t2Day, C.t2Night, night)));
    setVar('--sub', `rgba(${mix([28, 30, 36], [255, 255, 255], night).join(',')},${(.92 - .04 * night).toFixed(2)})`);
    setVar('--subsh', `rgba(${night > .5 ? '0,0,0' : '255,240,225'},${(.55 * Math.abs(night * 2 - 1)).toFixed(2)})`);
    // у соседей гаснет свет — слово «нет.» вспыхивает и остаётся тёплым
    let g = 0;
    if (t > T.outage + .27) g = t < T.glowPeak ? smooth((t - T.outage - .27) / (T.glowPeak - T.outage - .27)) : .35 + .65 * (1 - smooth((t - T.glowPeak) / .9));
    setVar('--glow', g.toFixed(2));
  }
  const finalState = () => paint(99);

  // на телефоне текст стоит наверху, а картинку опускаем так, чтобы крыша дома начиналась под кнопками.
  // Считаем по раскладке (offsetTop/offsetHeight), а не по экрану: анимация появления текста не сбивает расчёт.
  // Пересчитываем только при смене ширины (поворот телефона), а не когда браузер прячет адресную строку.
  let fitW = 0;
  // телефонное видео 1080×2520: сверху достроено небо (600 px), дом стоит в нижних 1920 px.
  // Ставим кадр так, чтобы крыша была под текстом, а небо доходило до верха экрана — без пустых полос.
  const SKY = 600, FW = 1080, FH = 1920;
  function fitMedia(force) {
    const still = $('#heroStill');
    if (!mqMobile.matches || !mqTall.matches) {
      fitW = 0; media.style.transform = ''; media.style.removeProperty('--fade'); root.style.removeProperty('--hero-h');
      still.style.cssText = ''; video.style.cssText = ''; return;
    }
    if (!force && innerWidth === fitW) return;
    fitW = innerWidth;
    root.style.setProperty('--hero-h', Math.max(560, innerHeight) + 'px');
    const W = hero.clientWidth, H = hero.clientHeight, s = Math.max(W / FW, H / FH);
    const top0 = (H - FH * s) / 2;
    const roof = top0 + 0.275 * FH * s;                              // верх крыши в кадре
    const textBottom = copy.offsetTop + copy.offsetHeight;
    const shift = Math.round(Math.max(0, Math.min(0.32 * H, textBottom + 26 - roof)));
    const top = Math.min(0, top0 + shift - SKY * s);
    const css = `inset:auto;left:${((W - FW * s) / 2).toFixed(1)}px;top:${top.toFixed(1)}px;width:${(FW * s).toFixed(1)}px;height:${((FH + SKY) * s).toFixed(1)}px;object-fit:fill`;
    still.style.cssText = css; video.style.cssText = css;
    media.style.transform = ''; media.style.removeProperty('--fade');
  }

  // под видео лежит картинка того же кадра и того же размера: пока видео грузится — видна она, без скачков масштаба
  const still = $('#heroStill');
  const showVideo = () => video.classList.add('is-on');
  video.addEventListener('playing', showVideo);
  function setVideo() {
    const m = mqTall.matches ? 'mobile' : 'desktop';
    if (m === tag) return; tag = m;
    video.classList.remove('is-on');
    const fallback = () => { still.src = m === 'desktop' ? FINAL : `assets/img/poster_${m}.webp?v=10`; video.classList.remove('is-on'); finalState(); };
    if (reduce) { video.removeAttribute('src'); video.innerHTML = ''; fallback(); return; }
    still.src = `assets/img/first_${m}.webp?v=10`;
    video.innerHTML = `<source src="assets/video/hero_${m}.webm?v=10" type="video/webm"><source src="assets/video/hero_${m}.mp4?v=10" type="video/mp4">`;
    video.load();
    paint(0);
    const p = video.play();
    if (p && p.catch) p.catch(fallback);   // экономия заряда на iPhone и т.п. — показываем финальный кадр
  }
  let raf = 0, heroVisible = true;
  const loop = () => { paint(video.currentTime); raf = heroVisible ? requestAnimationFrame(loop) : 0; };
  const start = () => { cancelAnimationFrame(raf); if (!video.paused && heroVisible) loop(); };
  video.addEventListener('play', () => { replay.hidden = true; start(); });
  video.addEventListener('pause', () => cancelAnimationFrame(raf));
  // в конце ролика на компьютере — плавный переход на тот же кадр в 4K (видео 1920 на Retina мылится)
  const FINAL = 'assets/img/final_desktop.webp?v=1';
  let finalImg = null;
  const preloadFinal = () => { if (tag !== 'desktop' || finalImg) return; finalImg = new Image(); finalImg.decoding = 'async'; finalImg.src = FINAL; };
  video.addEventListener('playing', () => setTimeout(preloadFinal, 600));
  const toFinal = () => {
    if (tag !== 'desktop' || !finalImg) return;
    const go = () => { still.src = FINAL; (still.decode ? still.decode() : Promise.resolve()).then(() => video.classList.remove('is-on'), () => {}); };
    finalImg.complete && finalImg.naturalWidth ? go() : finalImg.addEventListener('load', go, { once: true });
  };
  video.addEventListener('ended', () => { cancelAnimationFrame(raf); finalState(); replay.hidden = false; toFinal(); });
  video.addEventListener('error', () => { video.classList.remove('is-on'); still.src = `assets/img/poster_${tag}.webp?v=10`; finalState(); }, true);
  video.addEventListener('seeked', () => paint(video.currentTime));
  replay.addEventListener('click', () => { still.src = `assets/img/first_${tag}.webp?v=10`; video.currentTime = 0; video.play(); });
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; heroVisible ? start() : cancelAnimationFrame(raf); }).observe(hero);
  setVideo();
  const onLayout = () => { setVideo(); paint(video.currentTime || 0); fitMedia(true); };
  mqMobile.addEventListener('change', onLayout); mqTall.addEventListener('change', onLayout);
  let rT = 0; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => fitMedia(), 150); });
  addEventListener('orientationchange', () => setTimeout(() => fitMedia(true), 300));
  // картинка проявляется, когда шрифт загружен и место под неё посчитано окончательно — без прыжка после загрузки шрифта
  let ready = false;
  const reveal = () => { if (ready) return; ready = true; fitMedia(true); hero.classList.add('media-ready'); };
  fitMedia(true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reveal); else reveal();
  setTimeout(reveal, 1500);

  /* ---------- шапка ---------- */
  const hdr = $('#hdr');
  const onScroll = () => hdr.classList.toggle('is-solid', scrollY > 12);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  new IntersectionObserver(([e]) => { hdr.classList.toggle('show-cta', !e.isIntersecting); root.classList.toggle('past-hero', !e.isIntersecting); }, { rootMargin: '-80px 0px 0px 0px' })
    .observe($('#heroCta'));

  $$('[data-count]').forEach(b => { if (+b.textContent === 0) b.dataset.zero = ''; });

  /* ---------- выпадающие меню ---------- */
  let openDrop = null, hoverT = 0;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function place(drop, trigger) {
    if (drop.classList.contains('drop--wide')) return;
    const r = trigger.getBoundingClientRect(), w = drop.offsetWidth;
    if (drop.classList.contains('drop--right')) drop.style.left = Math.min(innerWidth - w - 16, r.right - w + 8) + 'px';
    else drop.style.left = Math.max(16, Math.min(innerWidth - w - 16, r.left - 14)) + 'px';
  }
  function show(name, trigger) {
    if (mqMobile.matches) return;
    const drop = $('#drop-' + name);
    if (openDrop && openDrop !== drop) hide();
    drop.hidden = false; place(drop, trigger); openDrop = drop;
    $$(`[aria-controls="drop-${name}"]`).forEach(b => b.setAttribute('aria-expanded', 'true'));
  }
  function hide() {
    if (!openDrop) return;
    $$(`[aria-controls="${openDrop.id}"]`).forEach(b => b.setAttribute('aria-expanded', 'false'));
    openDrop.hidden = true; openDrop = null;
  }
  $$('.has-drop').forEach(wrap => {
    const name = wrap.dataset.drop, btn = $('button', wrap), drop = $('#drop-' + name);
    btn.addEventListener('click', e => { e.stopPropagation(); openDrop === drop ? hide() : show(name, wrap); });
    const enter = () => { clearTimeout(hoverT); hoverT = setTimeout(() => show(name, wrap), 120); };
    const leave = () => { clearTimeout(hoverT); hoverT = setTimeout(() => { if (openDrop === drop) hide(); }, 220); };
    if (!canHover) return;
    wrap.addEventListener('mouseenter', enter); wrap.addEventListener('mouseleave', leave);
    drop.addEventListener('mouseenter', () => clearTimeout(hoverT)); drop.addEventListener('mouseleave', leave);
  });
  document.addEventListener('click', e => { if (openDrop && !openDrop.contains(e.target)) hide(); });
  addEventListener('resize', hide);

  // кнопка «Каталог» на первом экране открывает тот же каталог (на телефоне — меню)
  $('[data-open-drop="catalog"]').addEventListener('click', e => {
    e.stopPropagation();
    if (mqMobile.matches) { $('#m-drawer details').open = true; return openModal('drawer'); }
    show('catalog', $('[data-drop="catalog"]'));
    $('#drop-catalog input[name=q]').focus({ preventScroll: true });
  });

  /* ---------- модалки и мобильное меню ---------- */
  let lastFocus = null;
  function openModal(name) {
    hide(); closeFab();
    const m = $('#m-' + name); if (!m) return;
    $$('.modal:not([hidden]), .drawer:not([hidden])').forEach(x => x.hidden = true);
    lastFocus = document.activeElement; m.hidden = false; root.classList.add('locked');
    // на тач-экране не ставим курсор в поле сами — иначе клавиатура сразу закрывает половину экрана
    const f = canHover ? $('input:not([type=hidden]), button', m) : $('[data-close]', m); f && f.focus({ preventScroll: true });
  }
  function closeModal(m) { m.hidden = true; root.classList.remove('locked'); lastFocus && lastFocus.focus && lastFocus.focus(); }
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); return openModal(o.dataset.open); }
    const c = e.target.closest('[data-close]');
    if (c) return closeModal(c.closest('.modal, .drawer'));
    if (e.target.matches('.modal, .drawer')) closeModal(e.target);
  });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    hide(); closeFab();
    $$('.modal:not([hidden]), .drawer:not([hidden])').forEach(closeModal);
  });
  $$('form[data-fake]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); f.hidden = true; f.nextElementSibling.hidden = false;
  }));
  // мобильное меню берёт каталог и калькуляторы из десктопных выпадашек — один источник правды
  $('[data-clone="catalog"]').append($('#drop-catalog .mega__grid').cloneNode(true));
  $('[data-clone="calc"]').append($('#drop-calc .list').cloneNode(true));

  // город
  const setCity = c => { $$('[data-city]').forEach(x => x.textContent = c); $$('.cities button').forEach(b => b.classList.toggle('on', b.textContent === c)); };
  setCity(localStorage.getItem('city') || 'Владивосток');
  $$('.cities button').forEach(b => b.addEventListener('click', () => {
    localStorage.setItem('city', b.textContent); setCity(b.textContent); closeModal($('#m-city'));
  }));

  /* ---------- плавающая кнопка связи ---------- */
  const fabBtn = $('#fabBtn'), fabMenu = $('#fabMenu');
  function closeFab() { fabMenu.hidden = true; fabBtn.setAttribute('aria-expanded', 'false'); root.classList.remove('fab-on'); }
  // «Связаться с нами» в первом экране на телефоне открывает то же меню связи
  $('#heroTalk').addEventListener('click', e => {
    e.stopPropagation(); root.classList.add('fab-on'); fabMenu.hidden = false; fabBtn.setAttribute('aria-expanded', 'true');
  });
  fabBtn.addEventListener('click', e => {
    e.stopPropagation(); const open = fabMenu.hidden; fabMenu.hidden = !open; fabBtn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', e => { if (!e.target.closest('#fab')) closeFab(); });
})();
