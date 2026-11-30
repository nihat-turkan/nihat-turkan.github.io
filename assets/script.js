// =====================================================================
//  Benimle koş · Nihat Türkan
//  Vaat: "Gerçek bir yarı maratonumda yanımda ol. Hızlanırsan beni
//         yakalarsın ama az görürsün; yavaşlarsan geride kalırsın ama
//         sana daha fazlasını anlatırım."
//
//  RECIPROCITY: site kaydırma hızını tempo olarak okur; koşucu, pist,
//               şerit ve mesajlarla cevap verir. Hayalet Nihat'ı geçince
//               ya da geride kalınca site konuşur.
//               → readPace(), setPace(), updateRace(), say()
//  TEMPORALITY: 11 Ekim 2026'daki gerçek yarışımın zamanı (Strava
//               split'leri) 40 kat hızlanıp sitenin zamanına dönüşür.
//               Yavaş geçen süre derin notları açar. Site bir sonraki
//               ziyarette notları ve en iyi süreni hatırlar.
//               → ghostKmAt(), updateDeepNotes(), loadMemory()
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

  // --- Hayalet yarış (Strava · 11 Ekim 2026 · 21.12 km · 1:47:14) ---
  RACE: {
    km: 21.119,
    // her kilometrenin süresi (saniye); sonuncusu son 119 m
    splits: [282, 296, 288, 303, 320, 304, 298, 293, 306, 301, 301,
             324, 308, 340, 331, 306, 269, 282, 293, 337, 319, 33],
    total: 6434,
  },
  TIME_SCALE: 40,           // sitede 1 saniye = yarışta 40 saniye
  START_SCROLL_PX: 8,       // yarış ilk bu kadar kaydırınca başlar
  SHORTCUT_KM: 3,           // bir karede bundan fazla ilerlersen kestirme sayılır
  GHOST_PX_PER_SEC: 1.2,    // stadyumda 1 sn fark = kaç piksel aralık
  ANNOUNCE_HOLD_MS: 3500,   // yarış mesajı en az bu kadar ekranda kalır

  // Hayalet o kilometreye girince söylenenler (gerçek split'lerden)
  GHOST_LINES: {
    5:  '5. km: 5:20. Genel olarak iyi hissediyordum.',
    12: '12. km: yokuş başlıyor, 5:24\'e düştüm.',
    14: '14. km yarışın en yavaş kilometresiydi: 5:40.',
    17: '17. km en hızlı kilometrem oldu: 4:29.',
    18: '17. km\'den sonra yorgunluk başladı, bacaklarım ağırlaştı.',
    20: '20. km: 5:37. Bacaklar ağır ama finiş yakın.',
  },

  // --- Derin notlar ---
  DWELL_SECONDS: 4,         // bir notu açmak için gereken yavaş süre
  DWELL_RATE: { walk: 1, jog: 0.5, sprint: 0 }, // tempo başına sayaç hızı (sprint = durur)
  VISIBLE_RATIO: 0.6,       // notun ne kadarı ekranda olunca sayılır

  // --- Koşucu animasyonu (GSAP) ---
  STRIDE_SECONDS: 0.9,      // bir tam adım döngüsünün süresi (timeScale 1 iken)
  RUNNER_SPEED: { walk: 0.55, jog: 1.2, sprint: 2.4 }, // adım hızı çarpanı
  RUNNER_LEAN: { walk: 2, jog: 7, sprint: 14 },        // öne eğilme (derece)
  DUST_EVERY: { walk: 0, jog: 0.35, sprint: 0.09 },    // kaç saniyede bir toz (0 = yok)

  // --- Sahne hızları (piksel/sn) ---
  TRACK_SPEED: { walk: 60, jog: 320, sprint: 900 },    // pist çizgilerinin kayma hızı
  TICKER_SPEED: { walk: 30, jog: 110, sprint: 320 },   // sarı şeridin kayma hızı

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
const ghostMini   = $('#ghost-mini');
const track       = $('.track');
const paceName    = $('#pace-name');
const paceFill    = $('#pace-fill');
const paceMessage = $('#pace-message');
const timeLabel   = $('#time-together');
const barGap      = $('#bar-gap');
const notesLabel  = $('#notes-count');
const finishMsg   = $('#finish-message');
const finishSec   = $('#finish');
const returning   = $('#returning');
const lanes       = $('.lanes');
const speedLines  = $('.speed-lines');
const ticker      = $('#ticker');
const dust        = $('.dust');
const youWrap     = $('.you-wrap');
const ghostWrap   = $('#ghost-wrap');
const stadium     = $('.stadium');
const splitsList  = $('#splits');
const watch = {
  clock: $('#w-clock'), state: $('#w-state'), name: $('#w-pace-name'),
  you: $('#w-you'), ghost: $('#w-ghost'), ghostPace: $('#w-ghost-pace'), gap: $('#w-gap'),
};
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
  seconds: 0,             // sitede geçen gerçek süre
  paceTime: { walk: 0, jog: 0, sprint: 0 },
  progress: {},           // her derin notun sayacı (sn)
  opened: new Set(),      // açılan notların kimlikleri

  // yarış
  started: false,
  raceClock: 0,           // yarış saati (saniye, TIME_SCALE ile hızlanmış)
  youKm: 0,
  ghostKm: 0,
  ghostSplit: 0,          // hayaletin bulunduğu km (0'dan başlar)
  leader: null,           // 'you' | 'ghost'
  finishTime: null,       // finişe vardığındaki yarış saati
  shortcut: false,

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
      best: memory.best,
    }));
  } catch (e) { /* gizli pencerede kayıt olmayabilir, sorun değil */ }
}
const previous = loadMemory();
const memory = { visits: previous ? previous.visits + 1 : 1, best: previous ? previous.best || null : null };

// ---------------------------------------------------------------------
//  Zaman biçimleri
// ---------------------------------------------------------------------
function formatTime(s) {                       // 3:07 (bir saati geçerse 1:03:07)
  if (s >= 3600) return formatClock(s);
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}
function formatClock(s) {                      // 1:47:14
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

// ---------------------------------------------------------------------
//  Hayalet yarış: gerçek split'lerden konum ve zaman
// ---------------------------------------------------------------------
const SPLIT_LEN = DESIGN.RACE.splits.map((_, i, a) =>
  i < a.length - 1 ? 1 : DESIGN.RACE.km - (a.length - 1));     // son parça 0.119 km

// Yarış saatinde t saniyede hayalet kaçıncı km'de?
function ghostKmAt(t) {
  let km = 0;
  for (let i = 0; i < DESIGN.RACE.splits.length; i++) {
    const s = DESIGN.RACE.splits[i];
    if (t < s) return { km: km + SPLIT_LEN[i] * (t / s), split: i };
    t -= s; km += SPLIT_LEN[i];
  }
  return { km: DESIGN.RACE.km, split: DESIGN.RACE.splits.length - 1 };
}
// Hayalet bu km'ye kaçıncı saniyede vardı?
function ghostTimeAt(km) {
  let t = 0;
  for (let i = 0; i < DESIGN.RACE.splits.length; i++) {
    if (km <= SPLIT_LEN[i]) return t + DESIGN.RACE.splits[i] * (km / SPLIT_LEN[i]);
    km -= SPLIT_LEN[i]; t += DESIGN.RACE.splits[i];
  }
  return DESIGN.RACE.total;
}

// Sayfadaki konumu km'ye çevir: hero = 0 km, Finish bölümü = 21.1 km
let finishScroll = 1;
function measure() {
  finishScroll = Math.max(1, finishSec.offsetTop - window.innerHeight * 0.6);
  // Her bölümün arkasındaki dev "KM" yazısı gerçek km'sini göstersin
  $$('.km-mark').forEach((mark) => {
    const sec = mark.parentElement;
    const km = Math.min(1, Math.max(0, (sec.offsetTop - window.innerHeight * 0.6) / finishScroll)) * DESIGN.RACE.km;
    mark.textContent = `KM ${km.toFixed(1)}`;
  });
  // Alttaki pistte bölüm işaretleri
  track.querySelectorAll('.km-tick').forEach((t) => t.remove());
  $$('main > section').forEach((sec) => {
    if (sec.id === 'start') return;
    const frac = Math.min(1, Math.max(0, (sec.offsetTop - window.innerHeight * 0.6) / finishScroll));
    const tick = document.createElement('span');
    tick.className = 'km-tick';
    tick.style.left = `calc(${frac} * (100% - 70px))`;
    tick.textContent = { about: 'ABOUT', race: 'YARIŞ', projects: 'PROJECTS' }[sec.id] || '';
    track.appendChild(tick);
  });
}

// Split grafiği
function buildSplits() {
  const full = DESIGN.RACE.splits.slice(0, -1);              // son 119 m hariç 21 çubuk
  const min = Math.min(...full), max = Math.max(...full);
  full.forEach((s, i) => {
    const li = document.createElement('li');
    const h = 35 + ((max - s) / (max - min)) * 60;           // hızlı = uzun
    li.innerHTML = `<span class="t">${formatTime(s)}</span><span class="bar" style="--h:${h}%"></span><span class="k">${i + 1}</span>`;
    li.setAttribute('aria-label', `${i + 1}. km: ${formatTime(s)}`);
    if (s <= 285) li.classList.add('fast');
    if (s >= 330) li.classList.add('slow');
    splitsList.appendChild(li);
  });
}
buildSplits();

// ---------------------------------------------------------------------
//  Koşucular (GSAP): sen + hayalet Nihat (stadyumda) ve küçükler (pistte)
// ---------------------------------------------------------------------
const ghostSvg = $('#big-runner').cloneNode(true);
ghostSvg.removeAttribute('id');
ghostWrap.appendChild(ghostSvg);

let youStride = null, ghostStride = null;
let moveRunner, moveGhostMini, moveGhostBig;

// Bir koşucunun eklemli adım döngüsü
function makeStride(svg) {
  const q = gsap.utils.selector(svg);
  const C = DESIGN.STRIDE_SECONDS, ease = 'sine.inOut';
  gsap.set(q('.thigh-front, .thigh-back'), { svgOrigin: '56 84' });   // kalça
  gsap.set(q('.shin'), { svgOrigin: '56 116' });                      // diz
  gsap.set(q('.arm-front, .arm-back'), { svgOrigin: '62 42' });       // omuz
  // Bir bacağın döngüsü: itiş → diz yukarı → uzanma → basma → itiş
  const THIGH = [30, 5, -45, -10, 30];
  const SHIN  = [15, 105, 20, 5, 15];
  const half  = (a) => [a[2], a[3], a[0], a[1], a[2]];               // yarım döngü kaydır
  return gsap.timeline({ repeat: -1, defaults: { duration: C, ease: 'none' } })
    .to(q('.thigh-front'),       { keyframes: { rotation: THIGH, easeEach: ease } }, 0)
    .to(q('.thigh-front .shin'), { keyframes: { rotation: SHIN,  easeEach: ease } }, 0)
    .to(q('.thigh-back'),        { keyframes: { rotation: half(THIGH), easeEach: ease } }, 0)
    .to(q('.thigh-back .shin'),  { keyframes: { rotation: half(SHIN),  easeEach: ease } }, 0)
    .to(q('.arm-front'), { keyframes: { rotation: [-40, 0, 40, 0, -40], easeEach: ease } }, 0)
    .to(q('.arm-back'),  { keyframes: { rotation: [40, 0, -40, 0, 40], easeEach: ease } }, 0)
    .to(q('.body'),      { keyframes: { y: [0, -6, 0, -6, 0], easeEach: ease } }, 0);
}
function makeMiniStride(svg) {
  const q = gsap.utils.selector(svg);
  const lines = q('line');          // 0 gövde, 1-2 kollar, 3-4 bacaklar
  const ease = 'sine.inOut';
  return gsap.timeline({ repeat: -1, defaults: { duration: DESIGN.STRIDE_SECONDS, ease: 'none' } })
    .to(lines[3], { keyframes: { rotation: [-28, 28, -28], easeEach: ease }, svgOrigin: '18 28' }, 0)
    .to(lines[4], { keyframes: { rotation: [28, -28, 28],  easeEach: ease }, svgOrigin: '18 28' }, 0)
    .to(lines[1], { keyframes: { rotation: [30, -30, 30],  easeEach: ease }, svgOrigin: '20 16' }, 0)
    .to(lines[2], { keyframes: { rotation: [-30, 30, -30], easeEach: ease }, svgOrigin: '20 16' }, 0);
}

if (animate) {
  youStride   = gsap.timeline({ repeat: -1 }).add(makeStride($('#big-runner')), 0).add(makeMiniStride(runner), 0);
  ghostStride = gsap.timeline({ repeat: -1 }).add(makeStride(ghostSvg), 0).add(makeMiniStride(ghostMini), 0);
  youStride.timeScale(DESIGN.RUNNER_SPEED.walk);
  ghostStride.timeScale(0.3).pause();         // yarış başlayana kadar bekler
  gsap.set(youWrap, { rotation: DESIGN.RUNNER_LEAN.walk, transformOrigin: '50% 100%' });
  gsap.set(ghostWrap, { rotation: 6, transformOrigin: '50% 100%' });
  moveRunner    = gsap.quickTo(runner, 'x', { duration: 0.5, ease: 'power2.out' });
  moveGhostMini = gsap.quickTo(ghostMini, 'x', { duration: 0.5, ease: 'power2.out' });
  moveGhostBig  = gsap.quickTo(ghostWrap, 'x', { duration: 0.8, ease: 'power2.out' });
} else {
  // Hareket azaltılmışsa ya da GSAP yüklenemediyse: sadece yer değiştirir
  moveRunner    = (x) => { runner.style.transform = `translateX(${x}px)`; };
  moveGhostMini = (x) => { ghostMini.style.transform = `translateX(${x}px)`; };
  moveGhostBig  = (x) => { ghostWrap.style.transform = `translateX(${x}px)`; };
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
    .from('.promise, .how li', { y: 24, opacity: 0, duration: 0.6, stagger: 0.08 }, '-=0.5')
    .from('.watch', { y: 30, opacity: 0, duration: 0.7 }, '-=0.6')
    .from('.you-wrap', { xPercent: -300, duration: 1.4, ease: 'power3.out' }, 0.2)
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
    // Split çubukları ve gelişim çubukları büyüyerek gelsin
    gsap.from('#splits .bar', { scaleY: 0, transformOrigin: '50% 100%', duration: 0.8, stagger: 0.03, ease: 'power3.out',
      scrollTrigger: { trigger: '#splits', start: 'top 85%', once: true } });
    gsap.from('.p-bar', { scaleX: 0, duration: 1.2, stagger: 0.2, ease: 'power3.out',
      scrollTrigger: { trigger: '.progress', start: 'top 85%', once: true } });
  }
}

// ---------------------------------------------------------------------
//  RECIPROCITY: tempoyu oku
// ---------------------------------------------------------------------
function readPace(now, dt) {
  // 1) Ham hız: bu karede kaç piksel kaydı?
  const y = window.scrollY;
  const moved = Math.abs(y - state.lastY);
  let raw = moved / dt;
  state.lastY = y;
  if (!state.started && moved >= DESIGN.START_SCROLL_PX) startRace();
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
  if (performance.now() > sayHoldUntil) say(DESIGN.MESSAGES[pace]);   // önemli bir mesaj okunurken araya girme
  if (youStride) {
    gsap.to(youStride, { timeScale: DESIGN.RUNNER_SPEED[pace], duration: 0.5 });
    gsap.to(youWrap, { rotation: DESIGN.RUNNER_LEAN[pace], duration: 0.6, ease: 'power2.out' });
  }
}

let sayHoldUntil = 0;
function say(text) { paceMessage.textContent = text; }
// Yarış mesajları: birkaç saniye tempo mesajlarının altında kalmasın
function announce(text) { say(text); sayHoldUntil = performance.now() + DESIGN.ANNOUNCE_HOLD_MS; }

// ---------------------------------------------------------------------
//  Hayalet yarışı
// ---------------------------------------------------------------------
function startRace() {
  state.started = true;
  $('#start-cue').classList.add('is-gone');
  watch.state.textContent = '· yarış sürüyor';
  announce('Start! Hayalet Nihat 11 Ekim\'deki temposuyla koşmaya başladı.');
  if (ghostStride) ghostStride.play();
}

function updateRace(dt) {
  // Senin konumun: sayfada ne kadar ilerlediysen
  const frac = Math.min(1, Math.max(0, window.scrollY / finishScroll));
  const newKm = frac * DESIGN.RACE.km;
  if (newKm - state.youKm > DESIGN.SHORTCUT_KM && state.finishTime === null) state.shortcut = true;
  state.youKm = newKm;

  if (state.started && state.finishTime === null) state.raceClock += dt * DESIGN.TIME_SCALE;

  // Hayaletin konumu: gerçek split'lerden
  const g = ghostKmAt(state.raceClock);
  state.ghostKm = g.km;
  if (g.split !== state.ghostSplit) {
    state.ghostSplit = g.split;
    const line = DESIGN.GHOST_LINES[g.split + 1];
    if (line && state.started) announce(line);
    if (ghostStride) gsap.to(ghostStride, { timeScale: 1.5 * (300 / DESIGN.RACE.splits[g.split]), duration: 0.6 });
  }

  // Fark: sen bu km'ye geldiğinde hayalet kaç saniye önce gelmişti?
  const gap = state.started ? state.raceClock - ghostTimeAt(state.youKm) : 0;   // + geride, − önde
  const leader = !state.started ? null : gap > 0 ? 'ghost' : 'you';
  if (leader && leader !== state.leader && state.raceClock > 30 && state.finishTime === null) {
    announce(leader === 'you' ? 'Nihat\'ı geçtin! Ama hızlı gidince notlar kapalı kalıyor.' : 'Hayalet Nihat seni geçti. Acele yok, ben de 14. km\'de yavaşlamıştım.');
  }
  state.leader = leader;

  // Finiş
  if (state.finishTime === null && frac >= 1 && state.started) {
    state.finishTime = state.raceClock;
    if (!state.shortcut && (memory.best === null || state.finishTime < memory.best)) memory.best = Math.round(state.finishTime);
    saveMemory();
  }

  // Ekrana yaz
  const gapText = !state.started ? '—'
    : Math.abs(gap) < 1 ? 'Başa baş'
    : gap > 0 ? `${formatTime(gap)} geride` : `${formatTime(-gap)} önde`;
  watch.clock.textContent = formatClock(state.raceClock);
  watch.you.textContent = state.youKm.toFixed(1);
  watch.ghost.textContent = state.ghostKm.toFixed(1);
  watch.ghostPace.textContent = formatTime(DESIGN.RACE.splits[Math.min(g.split, 20)]);
  watch.gap.textContent = gapText;
  barGap.textContent = gapText;

  // Pistteki iki küçük koşucu
  const w = track.clientWidth - 70;
  moveRunner(frac * w);
  moveGhostMini((state.ghostKm / DESIGN.RACE.km) * w);

  // Stadyumda hayalet: fark kadar önde ya da arkada
  const maxPx = stadium.clientWidth * 0.35;
  moveGhostBig(Math.max(-maxPx, Math.min(maxPx, gap * DESIGN.GHOST_PX_PER_SEC)));

  // Split grafiğinde hayalet ve sen
  const bars = splitsList.children;
  for (let i = 0; i < bars.length; i++) {
    bars[i].classList.toggle('is-now', state.started && i === g.split);
    bars[i].classList.toggle('is-you', i === Math.min(bars.length - 1, Math.floor(state.youKm)));
  }
}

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
      announce('Yavaşladın, sana bir şey anlattım. +1 not');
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
    if (state.manualPace !== 'auto') {
      setPace(state.manualPace);
      if (!state.started) startRace();
    }
  });
});

// Menüden bir bölüme atlarken oluşan hızlı kaydırmayı sprint sayma
$$('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', () => { state.ignoreUntil = performance.now() / 1000 + DESIGN.NAV_IGNORE_SECONDS; });
});

// ---------------------------------------------------------------------
//  Finiş: şerit kopar, yarış sonucu çıkar, mesaj seni yorumlar
// ---------------------------------------------------------------------
function finishText() {
  const total = Math.max(1, state.seconds);
  const notes = state.opened.size, all = deepNotes.length;
  const mine = DESIGN.RACE.total;
  const t = state.finishTime;
  if (t === null) return 'Finişe neredeyse geldin. Son metreler…';
  if (state.shortcut) {
    return `Kestirmeden geldin, bu yarış sayılmaz 😉 Yine de ${notes}/${all} not açtın. Bir dahaki sefere baştan sona benimle koş.`;
  }
  if (t < mine) {
    return notes === all
      ? `Beni geçtin ve her şeyi gördün: ${formatClock(t)}, rekorum ${formatClock(mine)}. Belgrad'da seni yanımda isterim.`
      : `Beni geçtin: ${formatClock(t)}, benimki ${formatClock(mine)}. Ama o hızla ${all - notes} notumu göremedin. Yavaş gelirsen daha fazlasını anlatırım.`;
  }
  if (state.paceTime.sprint / total > DESIGN.SPRINTER_SHARE) {
    return `Çoğunlukla sprint attın ama yine de ${formatClock(t)}'de bitirdin. ${all - notes} notum hâlâ seni bekliyor.`;
  }
  return notes === all
    ? `${formatClock(t)}'de bitirdin, ben ${formatClock(mine)}'te. Geride kaldın ama ${all} notun hepsini açtın: sitemi gerçekten okudun.`
    : `${formatClock(t)}'de bitirdin, ben ${formatClock(mine)}'te. ${notes}/${all} not açtın. Kalanlar için geri gelebilirsin, ben hatırlarım.`;
}

function updateResult() {
  const total = Math.max(1, state.seconds);
  const share = (p) => Math.round((state.paceTime[p] / total) * 100);
  const w = share('walk'), j = share('jog'), s = Math.max(0, 100 - w - j);
  const t = state.finishTime;
  $('#r-you').textContent = t === null ? '–' : formatClock(t);
  $('#r-gap').textContent = t === null ? '–'
    : t < DESIGN.RACE.total ? `−${formatTime(DESIGN.RACE.total - t)}` : `+${formatTime(t - DESIGN.RACE.total)}`;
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
  if (finishVisible) { updateResult(); if (state.finishTime !== null) breakTape(); }
}, { threshold: 0.25 }).observe(finishSec);

// ---------------------------------------------------------------------
//  Geri dönen ziyaretçi (Temporality)
// ---------------------------------------------------------------------
if (previous && (previous.seconds >= DESIGN.RETURN_MIN_SECONDS || (previous.opened || []).length > 0)) {
  const oldNotes = previous.opened || [];
  oldNotes.forEach((id) => {
    const note = document.querySelector(`[data-deep="${id}"]`);
    if (note) openNote(note, false);
  });
  const bestText = previous.best ? ` En iyi süren ${formatClock(previous.best)}. Bu sefer kırabilir misin?` : '';
  returning.textContent = oldNotes.length > 0
    ? `↺ Tekrar hoş geldin. Geçen sefer ${oldNotes.length} not açmıştın, açık bekliyorlar.${bestText}`
    : `↺ Tekrar hoş geldin. Geçen sefer hiç not açmadın, bu sefer biraz yavaşla.${bestText}`;
  returning.hidden = false;
}
saveMemory();
notesLabel.textContent = `${state.opened.size}/${deepNotes.length}`;

measure();
window.addEventListener('resize', measure);
window.addEventListener('load', measure);   // görseller yüklenince yükseklikler değişir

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

  updateRace(dt);
  updateScene(dt);
  updateDeepNotes(dt);

  if (finishVisible && state.finishTime !== null && !state.finished) breakTape();
  resultTimer += dt;
  if (finishVisible && resultTimer > 1) { resultTimer = 0; updateResult(); }

  saveTimer += dt;
  if (saveTimer > 5) { saveTimer = 0; saveMemory(); }

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
