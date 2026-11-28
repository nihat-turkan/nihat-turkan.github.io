// =====================================================================
//  Benimle koş · Nihat Türkan
//  Vaat: "Hızlı gidersen kısa anlatırım. Yavaşlarsan daha fazlasını."
//
//  RECIPROCITY: site ziyaretçinin kaydırma hızını tempo olarak okur ve
//               koşucu, pist, kayan şerit ve mesajla cevap verir.
//               → readPace(), setPace(), say()
//  TEMPORALITY: yavaş tempoda geçen süre derin notları açar; site bir
//               sonraki ziyarette açılan notları hatırlar; finişte bu
//               ziyaretin "koşu özeti" çıkar.
//               → updateDeepNotes(), loadMemory(), updateResult()
//  BİRLİKTE:    sprint atan ziyaretçinin sayacı durur. Cevap zamana bağlı.
// =====================================================================

// ---------------------------------------------------------------------
//  DESIGN: bütün kurallar ve sayılar burada. Canlı değişiklik için
//  sadece bu nesneyi değiştir.
// ---------------------------------------------------------------------
const DESIGN = {
  // --- Tempo eşikleri (saniyede kaç piksel kaydırma) ---
  WALK_MAX: 400,            // bunun altı = WALK (okuyor ya da duruyor)
  JOG_MAX: 1500,            // WALK_MAX ile bunun arası = JOG, üstü = SPRINT

  SMOOTHING_SECONDS: 0.25,  // hız ölçümünü yumuşatma süresi (büyürse site daha geç tepki verir)
  SPRINT_HOLD_SECONDS: 1.2, // sprint algılanınca en az bu kadar sprint sayılır
  NAV_IGNORE_SECONDS: 1.2,  // menüden atlarken oluşan hızlı kaydırma tempo sayılmaz

  // --- Derin notlar ---
  DWELL_SECONDS: 4,         // bir notu açmak için gereken yavaş süre
  DWELL_RATE: { walk: 1, jog: 0.5, sprint: 0 }, // tempo başına sayaç hızı (sprint = durur)
  VISIBLE_RATIO: 0.6,       // notun ne kadarı ekranda olunca sayılır

  // --- Koşucu (GSAP) ---
  STRIDE_SECONDS: 0.9,      // bir tam adım döngüsünün süresi (timeScale 1 iken)
  RUNNER_SPEED: { walk: 0.55, jog: 1.2, sprint: 2.4 }, // adım hızı çarpanı
  RUNNER_LEAN: { walk: 2, jog: 7, sprint: 14 },        // öne eğilme (derece)
  DUST_EVERY: { walk: 0, jog: 0.35, sprint: 0.09 },    // kaç saniyede bir toz (0 = yok)

  // --- Sahne hızları (piksel/sn) ---
  TRACK_SPEED: { walk: 60, jog: 320, sprint: 900 },    // pist çizgilerinin kayma hızı
  TICKER_SPEED: { walk: 30, jog: 110, sprint: 320 },   // sarı şeridin kayma hızı

  // --- Spor saati: kaydırma hızını dakika/km'ye çevir ---
  PACE_SLOWEST: 10,         // hiç kaydırmazken 10:00 /km
  PACE_FASTEST: 3,          // en hızlıda 3:00 /km
  SPEED_FOR_FASTEST: 2200,  // bu hızda (px/sn) en hızlı pace'e ulaşılır
  PACE_MANUAL: { walk: 9.5, jog: 5.5, sprint: 3.4 },   // düğmeyle seçince

  // --- Finiş ---
  SPRINTER_SHARE: 0.4,      // sürenin bu oranından fazlası sprint ise "sprintçi"
  CONFETTI_COUNT: 60,
  RETURN_MIN_SECONDS: 10,   // önceki ziyaret en az bu kadar sürdüyse hatırlanır

  // --- Tempo değişince söylenen cümleler ---
  MESSAGES: {
    walk:   'Acele yok, buradayım.',
    jog:    'Güzel tempo. Böyle gidersen perde arkasını da görürsün.',
    sprint: 'Çok hızlısın! Yavaşla ki anlatayım.',
  },
};

// ---------------------------------------------------------------------
//  Sayfadaki elemanlar
// ---------------------------------------------------------------------
const $  = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const body        = document.body;
const runner      = $('#runner');
const track       = $('.track');
const paceName    = $('#pace-name');
const paceFill    = $('#pace-fill');
const paceMessage = $('#pace-message');
const timeLabel   = $('#time-together');
const notesLabel  = $('#notes-count');
const finishMsg   = $('#finish-message');
const returning   = $('#returning');
const lanes       = $('.lanes');
const speedLines  = $('.speed-lines');
const ticker      = $('#ticker');
const dust        = $('.dust');
const runnerWrap  = $('.runner-wrap');
const watch = { name: $('#w-pace-name'), pace: $('#w-pace'), dist: $('#w-dist'), time: $('#w-time') };
const paceButtons = $$('[data-set-pace]');
const deepNotes   = $$('[data-deep]');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasGsap = !!window.gsap;
const animate = hasGsap && !reduceMotion;   // süslü animasyonlar sadece bu durumda

// ---------------------------------------------------------------------
//  Durum (state)
// ---------------------------------------------------------------------
const state = {
  pace: 'walk',           // şu anki tempo: walk | jog | sprint
  manualPace: 'auto',     // düğmeyle seçilen tempo (auto = kaydırmadan ölç)
  speed: 0,               // yumuşatılmış kaydırma hızı (px/sn)
  lastY: window.scrollY,
  sprintUntil: 0,
  ignoreUntil: 0,
  seconds: 0,             // birlikte geçen süre
  km: 0,                  // birlikte "koşulan" mesafe
  minPerKm: DESIGN.PACE_SLOWEST,
  paceTime: { walk: 0, jog: 0, sprint: 0 },
  progress: {},           // her derin notun sayacı (sn)
  opened: new Set(),      // açılan notların kimlikleri
  trackX: 0,
  tickerX: 0,
  dustTimer: 0,
  finished: false,
};

// ---------------------------------------------------------------------
//  Hafıza (Temporality): bir önceki ziyareti hatırla
// ---------------------------------------------------------------------
const MEMORY_KEY = 'nt-benimle-kos';
function loadMemory() {
  try { return JSON.parse(localStorage.getItem(MEMORY_KEY)) || null; }
  catch (e) { return null; }
}
function saveMemory() {
  try {
    localStorage.setItem(MEMORY_KEY, JSON.stringify({
      visits: memory.visits,
      opened: [...state.opened],
      seconds: Math.round(state.seconds),
      km: Number(state.km.toFixed(2)),
    }));
  } catch (e) { /* gizli pencerede kayıt olmayabilir, sorun değil */ }
}
const previous = loadMemory();
const memory = { visits: previous ? previous.visits + 1 : 1 };

// ---------------------------------------------------------------------
//  Koşucular (GSAP): büyük koşucu + alttaki küçük koşucu
//  Hepsi tek bir "stride" zaman çizelgesinde; timeScale = adım hızı
// ---------------------------------------------------------------------
let stride = null;
let moveRunner;

if (animate) {
  const C = DESIGN.STRIDE_SECONDS;
  const ease = 'sine.inOut';
  const HIP = '56 84', KNEE = '56 116', SHOULDER = '62 42';

  // Kalça ve diz etrafında dönsünler
  gsap.set('.big-runner .thigh-front, .big-runner .thigh-back', { svgOrigin: HIP });
  gsap.set('.big-runner .shin', { svgOrigin: KNEE });
  gsap.set('.big-runner .arm-front, .big-runner .arm-back', { svgOrigin: SHOULDER });

  // Bir bacağın döngüsü: itiş → diz yukarı → uzanma → basma → itiş
  const THIGH = [30, 5, -45, -10, 30];
  const SHIN  = [15, 105, 20, 5, 15];
  const half  = (arr) => [arr[2], arr[3], arr[0], arr[1], arr[2]]; // yarım döngü kaydır

  stride = gsap.timeline({ repeat: -1, defaults: { duration: C, ease: 'none' } })
    .to('.big-runner .thigh-front',       { keyframes: { rotation: THIGH, easeEach: ease } }, 0)
    .to('.big-runner .thigh-front .shin', { keyframes: { rotation: SHIN,  easeEach: ease } }, 0)
    .to('.big-runner .thigh-back',        { keyframes: { rotation: half(THIGH), easeEach: ease } }, 0)
    .to('.big-runner .thigh-back .shin',  { keyframes: { rotation: half(SHIN),  easeEach: ease } }, 0)
    .to('.big-runner .arm-front', { keyframes: { rotation: [-40, 0, 40, 0, -40], easeEach: ease } }, 0)
    .to('.big-runner .arm-back',  { keyframes: { rotation: [40, 0, -40, 0, 40], easeEach: ease } }, 0)
    .to('.big-runner .body',      { keyframes: { y: [0, -6, 0, -6, 0], easeEach: ease } }, 0)
    // küçük koşucu
    .to('#runner .leg-front', { keyframes: { rotation: [-28, 28, -28], easeEach: ease }, svgOrigin: '18 28' }, 0)
    .to('#runner .leg-back',  { keyframes: { rotation: [28, -28, 28],  easeEach: ease }, svgOrigin: '18 28' }, 0)
    .to('#runner .arm-front', { keyframes: { rotation: [30, -30, 30],  easeEach: ease }, svgOrigin: '20 16' }, 0)
    .to('#runner .arm-back',  { keyframes: { rotation: [-30, 30, -30], easeEach: ease }, svgOrigin: '20 16' }, 0);

  stride.timeScale(DESIGN.RUNNER_SPEED.walk);
  gsap.set(runnerWrap, { rotation: DESIGN.RUNNER_LEAN.walk, transformOrigin: '50% 100%' });
  moveRunner = gsap.quickTo(runner, 'x', { duration: 0.5, ease: 'power2.out' });
} else {
  // Hareket azaltılmışsa ya da GSAP yüklenemediyse: koşucu sadece yer değiştirir
  moveRunner = (x) => { runner.style.transform = `translateX(${x}px)`; };
}

// ---------------------------------------------------------------------
//  Açılış animasyonu: başlık harf harf, sonra sahne
// ---------------------------------------------------------------------
// Başlığı kelime > harf olarak böl (kelimeler satır sonunda bölünmesin)
function splitChars(el) {
  const words = el.textContent.split(' ');
  el.textContent = '';
  words.forEach((word, i) => {
    const w = document.createElement('span');
    w.className = 'word';
    w.setAttribute('aria-hidden', 'true');
    [...word].forEach((ch) => {
      const c = document.createElement('span');
      c.className = 'char';
      c.textContent = ch;
      w.appendChild(c);
    });
    el.appendChild(w);
    if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return el.querySelectorAll('.char');
}

if (animate) {
  const chars = splitChars($('#hero-title'));
  gsap.timeline({ defaults: { ease: 'power4.out' } })
    .from(chars, { yPercent: 120, rotation: 10, opacity: 0, duration: 0.9, stagger: 0.04 })
    .from('.promise, .returning:not([hidden]), .how li', { y: 24, opacity: 0, duration: 0.6, stagger: 0.08 }, '-=0.5')
    .from('.watch', { y: 30, opacity: 0, duration: 0.7 }, '-=0.6')
    .from('.runner-wrap', { xPercent: -260, duration: 1.4, ease: 'power3.out' }, 0.2)
    .from('.track-plane', { opacity: 0, duration: 1 }, 0);

  // Bölümler kaydırınca belirsin (ScrollTrigger)
  if (window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.utils.toArray('.reveal').forEach((el) => {
      gsap.from(el, { y: 50, opacity: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    gsap.utils.toArray('.km-mark').forEach((el) => {
      gsap.fromTo(el, { yPercent: 30 }, { yPercent: -40, ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }
}

// ---------------------------------------------------------------------
//  RECIPROCITY: tempoyu oku
// ---------------------------------------------------------------------
function readPace(now, dt) {
  // 1) Ham hız: bu karede kaç piksel kaydı?
  const y = window.scrollY;
  let raw = Math.abs(y - state.lastY) / dt;
  state.lastY = y;
  if (now < state.ignoreUntil) raw = 0;               // menü atlamaları sayılmaz

  // 2) Yumuşat: ani sıçramalar tempoyu hemen değiştirmesin
  const k = 1 - Math.exp(-dt / DESIGN.SMOOTHING_SECONDS);
  state.speed += (raw - state.speed) * k;

  // 3) Düğmeyle tempo seçildiyse o geçerli
  if (state.manualPace !== 'auto') return state.manualPace;

  // 4) Eşiklerle tempoya çevir
  if (state.speed > DESIGN.JOG_MAX) state.sprintUntil = now + DESIGN.SPRINT_HOLD_SECONDS;
  if (now < state.sprintUntil) return 'sprint';
  if (state.speed > DESIGN.WALK_MAX) return 'jog';
  return 'walk';
}

// Tempo değişince site cevap verir
function setPace(pace) {
  if (pace === state.pace) return;
  state.pace = pace;
  body.dataset.pace = pace;
  paceName.textContent = pace.toUpperCase();
  watch.name.textContent = pace.toUpperCase();
  say(DESIGN.MESSAGES[pace]);
  if (stride) {
    gsap.to(stride, { timeScale: DESIGN.RUNNER_SPEED[pace], duration: 0.5 });
    gsap.to(runnerWrap, { rotation: DESIGN.RUNNER_LEAN[pace], duration: 0.6, ease: 'power2.out' });
  }
}

function say(text) { paceMessage.textContent = text; }

// ---------------------------------------------------------------------
//  Sahne: pist çizgileri, hız çizgileri, kayan şerit, toz
// ---------------------------------------------------------------------
function updateScene(dt) {
  if (!animate) return;

  state.trackX -= dt * DESIGN.TRACK_SPEED[state.pace];
  lanes.style.setProperty('--track-x', `${state.trackX}px`);
  speedLines.style.setProperty('--track-x', `${state.trackX * 1.8}px`);

  const half = ticker.scrollWidth / 2;
  state.tickerX -= dt * DESIGN.TICKER_SPEED[state.pace];
  if (-state.tickerX >= half) state.tickerX += half;
  ticker.style.transform = `translateX(${state.tickerX}px)`;

  const every = DESIGN.DUST_EVERY[state.pace];
  if (every > 0) {
    state.dustTimer += dt;
    if (state.dustTimer >= every) { state.dustTimer = 0; kickDust(); }
  }
}

function kickDust() {
  const p = document.createElement('i');
  dust.appendChild(p);
  gsap.fromTo(p,
    { x: 0, y: 0, scale: gsap.utils.random(0.6, 1.4), opacity: 0.8 },
    { x: gsap.utils.random(-140, -60), y: gsap.utils.random(-34, -8), scale: 0.2, opacity: 0,
      duration: gsap.utils.random(0.5, 0.9), ease: 'power2.out', onComplete: () => p.remove() });
}

// ---------------------------------------------------------------------
//  Spor saati: pace (dk/km), mesafe, süre
// ---------------------------------------------------------------------
function updateWatch(dt) {
  const target = state.manualPace === 'auto'
    ? DESIGN.PACE_SLOWEST - (DESIGN.PACE_SLOWEST - DESIGN.PACE_FASTEST) * Math.min(1, state.speed / DESIGN.SPEED_FOR_FASTEST)
    : DESIGN.PACE_MANUAL[state.manualPace];
  state.minPerKm += (target - state.minPerKm) * Math.min(1, dt * 4);   // rakamlar yumuşak değişsin
  state.km += dt / (state.minPerKm * 60);

  watch.pace.textContent = formatPace(state.minPerKm);
  watch.dist.textContent = state.km.toFixed(2);
  watch.time.textContent = formatTime(state.seconds);
}

// ---------------------------------------------------------------------
//  TEMPORALITY: derin notlar yavaş tempoda geçen süreyle açılır
// ---------------------------------------------------------------------
const visible = new Set();
const observer = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.intersectionRatio >= DESIGN.VISIBLE_RATIO) visible.add(e.target);
    else visible.delete(e.target);
  });
}, { threshold: [0, DESIGN.VISIBLE_RATIO, 1] });
deepNotes.forEach((note) => { state.progress[note.dataset.deep] = 0; observer.observe(note); });

function updateDeepNotes(dt) {
  visible.forEach((note) => {
    const id = note.dataset.deep;
    if (state.opened.has(id)) return;
    const label = note.querySelector('[data-state-label]');
    const rate = DESIGN.DWELL_RATE[state.pace];

    note.classList.toggle('is-blocked', rate === 0);
    if (rate === 0) { label.textContent = 'Sprint: sayaç durdu'; return; }

    state.progress[id] = Math.min(DESIGN.DWELL_SECONDS, state.progress[id] + dt * rate);
    const done = state.progress[id] / DESIGN.DWELL_SECONDS;
    note.querySelector('.deep-meter span').style.width = `${done * 100}%`;
    label.textContent = `Açılıyor… ${Math.floor(state.progress[id])}/${DESIGN.DWELL_SECONDS} sn`;

    if (done >= 1) {
      openNote(note, true);
      say('Yavaşladın, sana bir şey anlattım. +1 not');
    }
  });
}

function openNote(note, celebrate) {
  const id = note.dataset.deep;
  if (state.opened.has(id)) return;
  state.opened.add(id);
  note.classList.remove('is-blocked');
  note.classList.add('is-open');
  note.querySelector('[data-state-label]').textContent = '✓ Açıldı';
  notesLabel.textContent = `${state.opened.size}/${deepNotes.length}`;
  if (celebrate && animate) {
    gsap.from(note.querySelector('.deep-body'), { height: 0, opacity: 0, duration: 0.6, ease: 'power3.out', clearProps: 'height' });
  }
  saveMemory();
}

// Etkileşimsiz erişim: tüm notları tek düğmeyle aç
$('#open-all').addEventListener('click', () => {
  deepNotes.forEach((n) => openNote(n, false));
  say('Tüm notlar açık. Kestirme yol da bir tempo.');
});

// ---------------------------------------------------------------------
//  Alternatif giriş: tempo düğmeleri
// ---------------------------------------------------------------------
paceButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.manualPace = btn.dataset.setPace;
    paceButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    if (state.manualPace !== 'auto') setPace(state.manualPace);
  });
});

// Menüden bir bölüme atlarken oluşan hızlı kaydırmayı sprint sayma
$$('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', () => { state.ignoreUntil = performance.now() / 1000 + DESIGN.NAV_IGNORE_SECONDS; });
});

// ---------------------------------------------------------------------
//  Finiş: şerit kopar, koşu özeti çıkar, mesaj temponu yorumlar
// ---------------------------------------------------------------------
function formatTime(s) {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}
function formatPace(minPerKm) {
  const m = Math.floor(minPerKm), s = Math.round((minPerKm - m) * 60);
  return s === 60 ? `${m + 1}:00` : `${m}:${String(s).padStart(2, '0')}`;
}

function finishText() {
  const total = Math.max(1, state.seconds);
  const notes = state.opened.size, all = deepNotes.length;
  const time = formatTime(state.seconds);
  if (state.paceTime.sprint / total > DESIGN.SPRINTER_SHARE) {
    return `Çoğunlukla sprint attın. Sorun değil, kısa yol hemen yanda. Bir gün yavaş gel, ${all - notes} notum hâlâ seni bekliyor.`;
  }
  if (notes === all) {
    return `Sabırla koştun: ${time} birlikte koştuk ve ${all} notun hepsini açtın. Artık nasıl çalıştığımı biliyorsun. Bir şey denemek istersen yaz.`;
  }
  return `${time} birlikte koştuk, ${notes}/${all} not açtın. İyi tempoydu. Kalanlar için geri gelebilirsin, ben hatırlarım.`;
}

function updateResult() {
  const total = Math.max(1, state.seconds);
  const share = (p) => Math.round((state.paceTime[p] / total) * 100);
  const w = share('walk'), j = share('jog'), s = Math.max(0, 100 - w - j);
  $('#r-time').textContent = formatTime(state.seconds);
  $('#r-dist').textContent = `${state.km.toFixed(2)} km`;
  $('#r-pace').textContent = state.km > 0.005 ? `${formatPace(state.seconds / 60 / state.km)} /km` : '–';
  $('#r-notes').textContent = `${state.opened.size}/${deepNotes.length}`;
  $('#ps-walk').style.width = `${w}%`;
  $('#ps-jog').style.width = `${j}%`;
  $('#ps-sprint').style.width = `${s}%`;
  $('#pace-split-text').textContent = `Walk ${w}% · Jog ${j}% · Sprint ${s}%`;
  finishMsg.textContent = finishText();
}

function breakTape() {
  if (state.finished) return;
  state.finished = true;
  if (!animate) return;
  gsap.to('.tape-left',  { rotation: 28, xPercent: -20, y: 140, opacity: 0, duration: 1.4, ease: 'power2.in' });
  gsap.to('.tape-right', { rotation: -28, xPercent: 20, y: 140, opacity: 0, duration: 1.4, ease: 'power2.in' });
  const box = $('.confetti');
  const colors = ['#d7ff3c', '#f2ede3', '#ff6a3d', '#5fb0ff', '#8fd16f'];
  for (let i = 0; i < DESIGN.CONFETTI_COUNT; i++) {
    const c = document.createElement('i');
    c.style.background = colors[i % colors.length];
    box.appendChild(c);
    gsap.fromTo(c, { x: 0, y: 0, rotation: 0, opacity: 1 }, {
      x: gsap.utils.random(-520, 520), y: gsap.utils.random(120, 520),
      rotation: gsap.utils.random(-540, 540), opacity: 0,
      duration: gsap.utils.random(1.4, 2.4), ease: 'power2.out', onComplete: () => c.remove(),
    });
  }
}

let finishVisible = false;
new IntersectionObserver((entries) => {
  finishVisible = entries[0].isIntersecting;
  if (finishVisible) { updateResult(); breakTape(); }
}, { threshold: 0.25 }).observe($('#finish'));

// ---------------------------------------------------------------------
//  Geri dönen ziyaretçi (Temporality)
// ---------------------------------------------------------------------
if (previous && (previous.seconds >= DESIGN.RETURN_MIN_SECONDS || (previous.opened || []).length > 0)) {
  const oldNotes = previous.opened || [];
  oldNotes.forEach((id) => {
    const note = document.querySelector(`[data-deep="${id}"]`);
    if (note) openNote(note, false);
  });
  returning.textContent = oldNotes.length > 0
    ? `↺ Tekrar hoş geldin. Geçen sefer ${formatTime(previous.seconds || 0)} birlikte koştuk ve ${oldNotes.length} not açmıştın. Açtıkların açık bekliyor.`
    : `↺ Tekrar hoş geldin. Geçen sefer ${formatTime(previous.seconds || 0)} birlikte koştuk ama hiç not açmadın. Bu sefer biraz yavaşla.`;
  returning.hidden = false;
}
saveMemory();
notesLabel.textContent = `${state.opened.size}/${deepNotes.length}`;

// ---------------------------------------------------------------------
//  Ana döngü: her karede ölç → karar ver → cevap ver
// ---------------------------------------------------------------------
let last = performance.now() / 1000;
let saveTimer = 0, resultTimer = 0;

function loop() {
  const now = performance.now() / 1000;
  const dt = Math.min(0.1, now - last);   // sekme gizlenince sıçramayı engelle
  last = now;

  setPace(readPace(now, dt));

  // Zaman sayaçları
  state.seconds += dt;
  state.paceTime[state.pace] += dt;
  timeLabel.textContent = formatTime(state.seconds);

  // Tempo göstergesi: hem yazı hem çubuk uzunluğu
  const level = state.manualPace === 'auto'
    ? Math.min(1, state.speed / (DESIGN.JOG_MAX * 1.3))
    : { walk: 0.2, jog: 0.55, sprint: 1 }[state.manualPace];
  paceFill.style.width = `${Math.max(8, level * 100)}%`;

  // Küçük koşucu: sayfanın ne kadarını geçtiysen pistte o kadar ilerler
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const pageDone = max > 0 ? window.scrollY / max : 0;
  moveRunner(pageDone * (track.clientWidth - 70));

  updateScene(dt);
  updateWatch(dt);
  updateDeepNotes(dt);

  resultTimer += dt;
  if (finishVisible && resultTimer > 1) { resultTimer = 0; updateResult(); }

  saveTimer += dt;
  if (saveTimer > 5) { saveTimer = 0; saveMemory(); }

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
