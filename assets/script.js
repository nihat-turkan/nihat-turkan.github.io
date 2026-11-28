// =====================================================================
//  Benimle koş · Nihat Türkan
//  Vaat: "Hızlı gidersen kısa anlatırım. Yavaşlarsan daha fazlasını."
//
//  RECIPROCITY: site ziyaretçinin kaydırma hızını tempo olarak okur ve
//               koşucu + mesajla cevap verir.            → readPace(), say()
//  TEMPORALITY: yavaş tempoda geçen süre derin notları açar; site bir
//               sonraki ziyarette açılan notları hatırlar. → updateDeepNotes(), memory
//  BİRLİKTE:    sprint atan ziyaretçinin sayacı durur. Cevap zamana bağlı.
// =====================================================================

// ---------------------------------------------------------------------
//  DESIGN: bütün kurallar ve sayılar burada. Canlı değişiklik için
//  sadece bu nesneyi değiştir.
// ---------------------------------------------------------------------
const DESIGN = {
  // Tempo eşikleri (saniyede kaç piksel kaydırma)
  WALK_MAX: 400,           // bunun altı = WALK (okuyor ya da duruyor)
  JOG_MAX: 1500,           // WALK_MAX ile bunun arası = JOG, üstü = SPRINT

  SMOOTHING_SECONDS: 0.25, // hız ölçümünü yumuşatma süresi (büyürse site daha geç tepki verir)
  SPRINT_HOLD_SECONDS: 1.2,// sprint algılanınca en az bu kadar sprint sayılır
  NAV_IGNORE_SECONDS: 1.2, // menüden atlarken oluşan hızlı kaydırma tempo sayılmaz

  // Derin notlar
  DWELL_SECONDS: 4,        // bir notu açmak için gereken yavaş süre
  DWELL_RATE: { walk: 1, jog: 0.5, sprint: 0 }, // tempo başına sayaç hızı (sprint = durur)
  VISIBLE_RATIO: 0.6,      // notun ne kadarı ekranda olunca sayılır

  // Koşucunun adım hızı (GSAP timeScale)
  RUNNER_SPEED: { walk: 0.6, jog: 1.3, sprint: 2.8 },
  STRIDE_SECONDS: 0.45,    // bir adımın süresi (timeScale 1 iken)

  // Finiş: süresinin bu oranından fazlası sprint ise "sprintçi" sayılır
  SPRINTER_SHARE: 0.4,

  // Geri dönen ziyaretçi: önceki ziyaret en az bu kadar sürdüyse hatırlanır
  RETURN_MIN_SECONDS: 10,

  // Tempo değişince söylenen cümleler
  MESSAGES: {
    walk:   'Acele yok, buradayım.',
    jog:    'Güzel tempo. Böyle gidersen perde arkasını da görürsün.',
    sprint: 'Çok hızlısın! Yavaşla ki anlatayım.',
  },
};

// ---------------------------------------------------------------------
//  Sayfadaki elemanlar
// ---------------------------------------------------------------------
const body        = document.body;
const runner      = document.getElementById('runner');
const track       = document.querySelector('.track');
const paceName    = document.getElementById('pace-name');
const paceFill    = document.getElementById('pace-fill');
const paceMessage = document.getElementById('pace-message');
const timeLabel   = document.getElementById('time-together');
const notesLabel  = document.getElementById('notes-count');
const finishMsg   = document.getElementById('finish-message');
const returning   = document.getElementById('returning');
const paceButtons = document.querySelectorAll('[data-set-pace]');
const deepNotes   = document.querySelectorAll('[data-deep]');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------------
//  Durum (state)
// ---------------------------------------------------------------------
const state = {
  pace: 'walk',          // şu anki tempo: walk | jog | sprint
  manualPace: 'auto',    // düğmeyle seçilen tempo (auto = kaydırmadan ölç)
  speed: 0,              // yumuşatılmış kaydırma hızı (px/sn)
  lastY: window.scrollY,
  sprintUntil: 0,
  ignoreUntil: 0,
  seconds: 0,            // birlikte geçen süre
  paceTime: { walk: 0, jog: 0, sprint: 0 },
  progress: {},          // her derin notun sayacı (sn)
  opened: new Set(),     // açılan notların kimlikleri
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
    }));
  } catch (e) { /* gizli pencerede kayıt olmayabilir, sorun değil */ }
}
const previous = loadMemory();
const memory = { visits: previous ? previous.visits + 1 : 1 };

// ---------------------------------------------------------------------
//  Koşucu animasyonu (GSAP)
// ---------------------------------------------------------------------
let stride = null;   // adım döngüsü
let moveRunner;      // koşucuyu pistte ilerleten fonksiyon

if (window.gsap && !reduceMotion) {
  const hip = '18 28', shoulder = '20 16';
  stride = gsap.timeline({ repeat: -1, yoyo: true, defaults: { duration: DESIGN.STRIDE_SECONDS, ease: 'sine.inOut' } })
    .fromTo('.leg-front', { rotation: -28, svgOrigin: hip }, { rotation: 28, svgOrigin: hip }, 0)
    .fromTo('.leg-back',  { rotation: 28,  svgOrigin: hip }, { rotation: -28, svgOrigin: hip }, 0)
    .fromTo('.arm-front', { rotation: 30,  svgOrigin: shoulder }, { rotation: -30, svgOrigin: shoulder }, 0)
    .fromTo('.arm-back',  { rotation: -30, svgOrigin: shoulder }, { rotation: 30, svgOrigin: shoulder }, 0);
  stride.timeScale(DESIGN.RUNNER_SPEED.walk);
  moveRunner = gsap.quickTo(runner, 'x', { duration: 0.5, ease: 'power2.out' });
} else {
  // Hareket azaltılmışsa ya da GSAP yüklenemediyse: koşucu sadece yer değiştirir
  moveRunner = (x) => { runner.style.transform = `translateX(${x}px)`; };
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
  say(DESIGN.MESSAGES[pace]);
  if (stride) gsap.to(stride, { timeScale: DESIGN.RUNNER_SPEED[pace], duration: 0.4 });
}

function say(text) { paceMessage.textContent = text; }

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
      openNote(note);
      say('Yavaşladın, sana bir şey anlattım. +1 not');
    }
  });
}

function openNote(note) {
  const id = note.dataset.deep;
  if (state.opened.has(id)) return;
  state.opened.add(id);
  note.classList.remove('is-blocked');
  note.classList.add('is-open');
  note.querySelector('[data-state-label]').textContent = '✓ Açıldı';
  notesLabel.textContent = `${state.opened.size}/${deepNotes.length}`;
  saveMemory();
}

// Etkileşimsiz erişim: tüm notları tek düğmeyle aç
document.getElementById('open-all').addEventListener('click', () => {
  deepNotes.forEach(openNote);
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
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', () => { state.ignoreUntil = performance.now() / 1000 + DESIGN.NAV_IGNORE_SECONDS; });
});

// ---------------------------------------------------------------------
//  Finiş: nasıl koştuğuna göre mesaj
// ---------------------------------------------------------------------
function formatTime(s) {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function finishText() {
  const total = Math.max(1, state.seconds);
  const notes = state.opened.size, all = deepNotes.length;
  const time = formatTime(state.seconds);
  if (state.paceTime.sprint / total > DESIGN.SPRINTER_SHARE) {
    return `Çoğunlukla sprint attın. Sorun değil, kısa yol hemen aşağıda. Bir gün yavaş gel, ${all - notes} notum hâlâ seni bekliyor.`;
  }
  if (notes === all) {
    return `Sabırla koştun: ${time} birlikte koştuk ve ${all} notun hepsini açtın. Artık nasıl çalıştığımı biliyorsun. Bir şey denemek istersen yaz.`;
  }
  return `${time} birlikte koştuk, ${notes}/${all} not açtın. İyi tempoydu. Kalanlar için geri gelebilirsin, ben hatırlarım.`;
}

new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting) finishMsg.textContent = finishText();
}, { threshold: 0.4 }).observe(document.getElementById('finish'));

// ---------------------------------------------------------------------
//  Geri dönen ziyaretçi (Temporality)
// ---------------------------------------------------------------------
if (previous && (previous.seconds >= DESIGN.RETURN_MIN_SECONDS || (previous.opened || []).length > 0)) {
  const oldNotes = previous.opened || [];
  oldNotes.forEach((id) => {
    const note = document.querySelector(`[data-deep="${id}"]`);
    if (note) openNote(note);
  });
  returning.textContent = oldNotes.length > 0
    ? `Tekrar hoş geldin. Geçen sefer ${formatTime(previous.seconds || 0)} birlikte koştuk ve ${oldNotes.length} not açmıştın. Açtıkların açık bekliyor.`
    : `Tekrar hoş geldin. Geçen sefer ${formatTime(previous.seconds || 0)} birlikte koştuk ama hiç not açmadın. Bu sefer biraz yavaşla.`;
  returning.hidden = false;
}
saveMemory();
notesLabel.textContent = `${state.opened.size}/${deepNotes.length}`;

// ---------------------------------------------------------------------
//  Ana döngü: her karede ölç → karar ver → cevap ver
// ---------------------------------------------------------------------
let last = performance.now() / 1000;
let saveTimer = 0;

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

  // Koşucu pistte sayfanın ne kadarını geçtiysen o kadar ilerler
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const pageDone = max > 0 ? window.scrollY / max : 0;
  moveRunner(pageDone * (track.clientWidth - 90));

  updateDeepNotes(dt);

  saveTimer += dt;
  if (saveTimer > 5) { saveTimer = 0; saveMemory(); }

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
