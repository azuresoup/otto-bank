'use strict';
const $ = s => document.querySelector(s);
const cv = $('#c'), ctx = cv.getContext('2d');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.random() * a.length | 0];
const VIEW_TOP = -165, VIEW_H = 1105;

/* ---------- спрайты ---------- */
const clean = s => s.replace(/stroke-width="3" stroke-linejoin="round" stroke-linecap="round" stroke-width="([\d.]+)"/g, 'stroke-width="$1" stroke-linejoin="round" stroke-linecap="round"');
const cache = {};
function sprite(key, make, box, rs = 1.6) {
  if (cache[key]) return cache[key];
  const [x, y, w, h] = box, im = new Image();
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * rs}" height="${h * rs}" viewBox="${x} ${y} ${w} ${h}" font-family="Trebuchet MS,Segoe UI,sans-serif">${clean(make())}</svg>`);
  im.onerror = () => console.error('sprite failed: ' + key);
  return (cache[key] = { im, box });
}
function draw(sp, x, y, o = {}) {
  if (!sp.im.complete || !sp.im.naturalWidth) return;
  const [bx, by, bw, bh] = sp.box, k = o.k ?? 1;
  ctx.save(); ctx.translate(x, y); if (o.rot) { ctx.translate(0, o.piv ?? 0); ctx.rotate(o.rot); ctx.translate(0, -(o.piv ?? 0)); }
  ctx.scale((o.flip ? -k : k) * (o.sx ?? 1), k * (o.sy ?? 1)); if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.drawImage(sp.im, bx, by, bw, bh); ctx.restore();
}
const obj = (name, ...a) => sprite(name + a.join(), () => art[name](...a), [-240, -400, 480, 430], 1.4);
const STEPS = [0, .55, 1, .55, 0, -.55, -1, -.55];
const mgr = o => sprite('m' + JSON.stringify(o), () => manager(o), [-190, -410, 380, 420], 1.4);
let look = { hat: '#d8322f', coat: '#2f7d6b', pants: '#4b3a63', hair: 'flora', deco: 'flower' };
try { look = { ...look, ...JSON.parse(localStorage.ottoLook || '{}') }; } catch { }
const gnm = o => { const p = { ...look, wings: G.wings, ...o }; return sprite('g' + JSON.stringify(p), () => gnome(p), [-100, -180, 200, 190], 2); };

const bgCanvas = document.createElement('canvas'), BG = { x: -20, y: -165, w: 3010, h: 1105, k: 1.25 };
function buildBg() {
  const im = new Image();
  im.onload = () => { bgCanvas.width = BG.w * BG.k; bgCanvas.height = BG.h * BG.k; bgCanvas.getContext('2d').drawImage(im, 0, 0, bgCanvas.width, bgCanvas.height); };
  im.onerror = () => console.error('bg failed');
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${BG.w * BG.k}" height="${BG.h * BG.k}" viewBox="${BG.x} ${BG.y} ${BG.w} ${BG.h}" font-family="Trebuchet MS,Segoe UI,sans-serif">${clean(backgroundSVG())}</svg>`);
}
const moleImg = new Image(); moleImg.src = 'mole.png';

/* ---------- звук ---------- */
let ac, master, muted = false;
function audioOn() { if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ac.destination); music(); }
function tone(f, d, type = 'square', v = .15, to = f, delay = 0) {
  if (!ac) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d);
}
function noise(d, v = .3, freq = 1200) {
  if (!ac) return; const n = ac.sampleRate * d, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); f.frequency.value = freq; g.gain.value = v; s.buffer = b; s.connect(f).connect(g).connect(master); s.start();
}
const sfx = {
  jump: () => tone(280, .14, 'square', .07, 520), pick: () => { tone(660, .08, 'square', .09); tone(990, .12, 'square', .09, 990, .08); },
  done: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .2, 'square', .1, f, i * .1)), alert: () => { tone(880, .1, 'sawtooth', .16); tone(1200, .25, 'sawtooth', .16, 1200, .1); },
  no: () => tone(180, .15, 'square', .08, 120), flush: () => noise(1.4, .4, 700), boom: () => { noise(1.6, 1, 500); tone(120, 1, 'sine', .6, 30); }, shot: () => { noise(.25, .6, 2500); tone(300, .12, 'square', .2, 60); },
  slip: () => tone(900, .5, 'sine', .2, 150), thud: () => { noise(.2, .6, 300); tone(90, .2, 'sine', .5, 40); }, shred: () => noise(1.2, .3, 4000), click: () => tone(1500, .03, 'square', .1),
  bark: () => { for (let i = 0; i < 6; i++) tone(230 + Math.random() * 190, .08, 'sawtooth', .045, 190, i * .11); }, roar: () => { tone(140, .9, 'sawtooth', .35, 50); noise(.9, .4, 600); },
  angel: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 1.2, 'triangle', .13, f, i * .12)),
};
function music() { // «Jingle Bells» в миноре, чтобы красться
  const m = [63, 63, 63, 0, 63, 63, 63, 0, 63, 67, 60, 62, 63, 0, 0, 0, 65, 65, 65, 65, 65, 63, 63, 63, 63, 62, 62, 63, 62, 0, 67, 0];
  let i = 0, next = ac.currentTime + .1; const hz = n => 440 * 2 ** ((n - 69) / 12);
  setInterval(() => { while (next < ac.currentTime + .3 && ac.state === 'running') {
    const d = next - ac.currentTime, fast = M.state === 'chase' || M.state === 'shoot', n = m[i % 32];
    if (playing && !G.over) { if (n) tone(hz(n), .16, 'triangle', .07, hz(n), d); if (i % 2 === 0) tone(hz([48, 43][(i >> 1) % 2]), .12, 'triangle', .08, hz(48), d); }
    next += fast ? .13 : .22; i++; } }, 80);
}

/* ---------- состояние ---------- */
const HIDES = [
  { x: 740, f: 1, ex: 740, ey: -205, t: 'за стойку' }, { x: 1200, f: 1, ex: 1200, ey: -110, t: 'за фикус' }, { x: 1575, f: 1, ex: 1566, ey: -80, t: 'в шкафчик под раковиной' },
  { x: 2195, f: 1, ex: 2150, ey: -85, t: 'в ящик комода' }, { x: 2640, f: 1, ex: 2600, ey: -130, t: 'за принтер' },
  { x: 875, f: 2, ex: 875, ey: -90, t: 'в щель у холодильника' }, { x: 1545, f: 2, ex: 1545, ey: -110, t: 'в шубы' }, { x: 1800, f: 2, ex: 1800, ey: -90, t: 'за штору' },
  { x: 1960, f: 2, ex: 1960, ey: -60, t: 'под стол' }, { x: 2500, f: 2, ex: 2490, ey: -110, t: 'за кресло' },
];
const PLATFORMS = [
  [1, 626, 854, 194], [1, 2070, 2230, 178], [1, 2370, 2560, 152], [1, 1522, 1678, 180], [1, 2568, 2712, 168], [1, 60, 240, 110], [1, 1886, 1994, 100],
  [2, 564, 636, 96], [2, 632, 842, 184], [2, 1081, 1289, 133], [2, 1602, 1698, 88], [2, 1860, 2200, 156], [2, 2541, 2759, 142], [2, 2330, 2454, 132],
];
const STAIRS = [1400, 2860];
const G = {}, M = {}, W = {};
let playing = false, paused = false, waiters = [], keys = {}, cam = 0, camT = null, fade = 0, shake = 0, clock = 0, parts = [], bullets = [], holes = [], extras = [];

const STOPS = [
  { r: 'kitchen', x: 1185, f: 2, dir: 1, sit: true, pose: 'phone', t: 11, n: 'обед на кухне', say: ['Да, я знаю, что у вас обеденный перерыв. Сообщите срочно, пожалуйста...', 'Я понимаю, что вы в отпуске, но вы же с ноутбуком?', 'Нет, это не срочно. Просто нужно вчера.'] },
  { r: 'meet', x: 2180, f: 2, dir: -1, sit: true, pose: 'point', t: 16, n: 'созвон в переговорке', say: ['Коллеги, меня слышно? А видно?', 'Давайте созвонимся, чтобы назначить созвон.', 'Команда с радостью поработает первого января!'] },
  { r: 'boss', x: 2715, f: 2, dir: -1, sit: true, pose: 'phone', t: 9, n: 'важные дела в кабинете', say: ['Это не правка, это уточнение.', 'Бюджета нет, но есть интересный опыт!'] },
  { r: 'open', x: 2590, f: 1, dir: -1, pose: 'point', t: 9, n: 'проверка опенспейса', say: ['Ты сейчас занят? А если подумать?', 'Почему ты в туалете был уже четыре минуты?'] },
  { r: 'wc', x: 1660, f: 1, dir: -1, pose: 'idle', t: 7, n: 'припудрить нос', say: ['Кто тут самая эффективная? Я тут самая эффективная.', 'Штрафы сами себя не выпишут.'] },
  { r: 'hall', x: 1290, f: 1, dir: -1, pose: 'phone', t: 8, n: 'обход холла', say: ['Почему ёлка стоит без дела?', 'Крот молодец. Крот не просит отпуск.'] },
];
const SPOT = ['ГНОМ В ОФИСЕ?!', 'А ПРОПУСК У ТЕБЯ ЕСТЬ?!', 'ТЫ ПОЧЕМУ НЕ РАБОТАЕШЬ?!', 'СТОЯТЬ! У НАС СОЗВОН!'];
const LOST = ['Показалось. Надо меньше работать. Шучу.', 'Ушёл. Запишу ему прогул.', 'Ладно, поставлю ему задачу в календарь.'];

const TASKS = [
  { id: 'fridge', n: 'Обед с запашком', hint: 'Её обед лежит в холодильнике. Холодильник работает от провода...',
    step: () => W.cut ? ['Готово, осталось дождаться, пока она почует.', 1090, 2] : has('scissors') ? ['Перережь провод справа от холодильника на кухне.', 1088, 2] : ['Ножницы лежат в комоде в опенспейсе.', 2115, 1] },
  { id: 'flood', n: 'Большой потоп', hint: 'Унитаз и полотенце созданы друг для друга.',
    step: () => W.clog ? ['Теперь смывай!', 1940, 1] : has('towel') ? ['Засунь полотенце в унитаз.', 1940, 1] : ['Полотенца лежат в корзине в туалете.', 1790, 1] },
  { id: 'slip', n: 'Мокрый пол', hint: 'Кафель в туалете подозрительно сухой. А на кухне есть вода.',
    step: () => W.puddle ? ['Лужа готова, жди.', 1715, 1] : has('bottle') ? ['Разлей воду на кафель в туалете, где мигает капля.', 1715, 1] : ['Бутылка на кухонной столешнице: прыгай с табуретки.', 790, 2] },
  { id: 'docs', n: 'Утечка документов', hint: 'Код от сейфа знает работяга. Точнее, его телефон.',
    step: () => has('docs') ? ['Неси документы в шреддер в опенспейсе.', 2765, 1] : W.knowCode ? ['Сейф в кабинете менеджерки. Код был в телефоне.', 2392, 2] : has('phone') ? ['Открой телефон: нажми на него в инвентаре.', null] : ['Телефон торчит из кармана работяги.', 2310, 1] },
  { id: 'ficus', n: 'Бодрый фикус', hint: 'Кофе отсюда нельзя пить. Но можно поливать.',
    step: () => has('coffee') ? ['Вылей кофе в фикус в холле.', 1200, 1] : has('coin') ? ['Брось монетку в кофейный автомат.', 1010, 1] : ['Под кофейным автоматом что-то блестит.', 960, 1] },
  { id: 'dark', n: 'Технические неполадки', hint: 'На созвоне важен свет. А выключатель почему-то снаружи.',
    step: () => ['Когда она сядет на созвон, залезь на коробку в коридоре и щёлкни выключателем.', 1705, 2] },
];
const has = i => G.inv.includes(i);

function reset() {
  Object.assign(G, { x: 300, f: 1, y: 0, vy: 0, dir: 1, inv: [], hidden: null, cut: false, stair: 0, walk: 0, safeT: 0, say: '', sayT: 0, wings: false, vis: true, rot: 0, k: 1, over: false, time: 0, coyote: 0, drop: 0 });
  Object.assign(M, { x: 1185, f: 2, dir: -1, state: 'act', stop: 0, t: 11, walk: 0, say: '', sayT: 0, nextSay: 1, det: 0, catches: 0, queue: [], pose: 'phone', mood: 'calm', sit: true, stair: 0, rot: 0, vis: true, seen: null, lostT: 0, y: 0 });
  Object.assign(W, { cut: false, stink: false, thrown: false, clog: false, flood: false, puddle: false, monster: false, monsterK: 1, dark: false, safe: false, phoneTaken: false, comode: false, coin: true, bottle: true, syrok: true, scissors: true, knowCode: false, done: {}, fairy: false, fairyDone: false, fridgeOpen: false, hole: false });
  waiters = []; parts = []; bullets = []; holes = []; extras = []; fade = 0; shake = 0; camT = null; hintFor = null; hud();
}

/* ---------- сценарии ---------- */
const tween = (d, fn = () => { }) => new Promise(res => waiters.push({ t: 0, d, fn, res }));
const wait = d => tween(d);
const say = (o, s, t = 2.8) => { o.say = s; o.sayT = t; if (o === M) sfx.bark(); };
const fadeTo = (v, d = .35) => { const a = fade; return tween(d, p => fade = a + (v - a) * p); };
function burst(x, y, n, col, sp = 300, g = 700, r = 7) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = sp * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - sp * .4, g, r: r * (.5 + Math.random()), c: Array.isArray(col) ? pick(col) : col, t: .7 + Math.random() * .8 }); } }
async function cutscene(fn) {
  G.cut = true; M.state = 'cut'; M.det = 0; bullets = [];
  await fn(); camT = null; G.cut = false; G.vis = true; G.rot = 0; G.k = 1; G.safeT = 2; Object.assign(M, { state: 'walk', stair: 0, seen: null, pose: 'idle', mood: 'calm', sit: false, rot: 0, y: 0, vis: true });
}
async function moveM(x, sp = 300) { M.dir = Math.sign(x - M.x) || M.dir; const a = M.x, d = Math.abs(x - a) / sp; M.pose = M.pose === 'phone' ? 'idle' : M.pose; await tween(Math.max(.05, d), p => { M.x = a + (x - a) * p; M.walk += .16; }); M.walk = 0; }

function complete(id) {
  if (W.done[id]) return; W.done[id] = true; sfx.done(); toast('Пакость засчитана: ' + TASKS.find(t => t.id === id).n);
  if (hintFor === id) hintFor = null;
  const n = Object.keys(W.done).length;
  if (n === 1) { W.fairy = true; setTimeout(() => playing && toast('В подъезд прилетела Лиззи. Кажется, она чего-то хочет.'), 3200); }
  hud();
}
const EVENTS = {
  fridge: { x: 1100, f: 2, run: async () => {
    M.dir = -1; M.pose = 'idle'; say(M, 'Чем это так пахнет?..', 2); await wait(1.8);
    W.fridgeOpen = true; sfx.click(); M.mood = 'rage'; M.pose = 'scream'; say(M, 'МОЙ САЛАТ!!! КТО ВЫРУБИЛ ХОЛОДИЛЬНИК?!', 3); shake = 10; await wait(1.8);
    for (let i = 0; i < 5; i++) { burst(1060, F2 - 200, 7, ['#a8b84a', '#d8322f', '#f7941d', '#fff'], 420); sfx.thud(); await wait(.28); }
    W.thrown = true; W.fridgeOpen = false; complete('fridge'); say(M, 'Всех оштрафую. И холодильник тоже.', 2.4); await wait(2.3); } },
  flood: { x: 1850, f: 1, run: async () => {
    M.dir = 1; M.mood = 'sees'; M.pose = 'scream'; say(M, 'ПОЧЕМУ ТУТ МОРЕ?!', 2.2); sfx.flush();
    for (let i = 0; i < 6; i++) { burst(1940, F1 - 110, 10, ['#6fc3ee', '#b9e4f8'], 480); await wait(.3); }
    M.mood = 'rage'; say(M, 'Сантехника! Нет, не после праздников! СЕЙЧАС!', 2.8); complete('flood'); await wait(2.6); } },
  slip: { x: 1715, f: 1, run: async () => {
    const d = M.dir; M.mood = 'sees'; M.pose = 'scream'; sfx.slip(); say(M, 'ОЙ-ЁЙ-ЁЙ', 1.2);
    await tween(.6, p => { M.rot = -d * 1.57 * p; M.y = Math.sin(p * 3.14) * 110; }); M.y = 0; sfx.thud(); shake = 16; burst(M.x, F1 - 20, 16, ['#6fc3ee', '#fff'], 380);
    complete('slip'); await wait(1.3); say(M, 'Оформите это как производственную травму... мою премию не трогать...', 3); await wait(2.8);
    W.puddle = false; await tween(.5, p => M.rot = -d * 1.57 * (1 - p)); } },
  docs: { x: 2700, f: 1, run: async () => {
    M.dir = 1; M.mood = 'sees'; M.pose = 'idle'; say(M, 'Это что за конфетти?', 1.8); await wait(1.7); M.mood = 'rage'; M.pose = 'scream'; shake = 8;
    say(M, 'МОЁ ТЗ! СЕМНАДЦАТЬ ВЕРСИЙ! СЕМНАДЦАТЬ!!!', 3); for (let i = 0; i < 4; i++) { burst(2765, F1 - 130, 14, ['#fff', '#fff3a6', '#ddd'], 420, 300); await wait(.5); } complete('docs'); await wait(1.4); } },
  ficus: { x: 1330, f: 1, run: async () => {
    M.dir = -1; M.pose = 'idle'; say(M, 'А фикус-то подрос. Молодец, перерабатывает.', 2.2); await wait(2.1); sfx.roar(); shake = 18;
    await tween(.5, p => W.monsterK = 1 + p * .35); M.mood = 'sees'; M.pose = 'scream'; say(M, 'ААААА! ОН ТРЕБУЕТ ОТПУСК!', 2.4); await wait(1);
    complete('ficus'); await moveM(2000, 560); W.monsterK = 1; M.pose = 'idle'; say(M, 'Уволю. Всю флору уволю.', 2); await wait(1.6); } },
  dark: { x: 2180, f: 2, run: async () => {
    W.dark = true; sfx.click(); M.sit = true; M.mood = 'sees'; M.pose = 'scream'; await wait(.7); say(M, 'АЛЛО?! Меня видно?! Почему меня НЕ ВИДНО?!', 2.8); await wait(2.6);
    M.sit = false; shake = 12; sfx.thud(); say(M, 'АЙ! СТОЛ!', 1.4); await wait(1.3); sfx.thud(); shake = 12; say(M, 'Заказчик отключился?! ВЕРНИТЕСЬ, МЫ СДЕЛАЕМ БЕСПЛАТНО!', 3); await wait(2.8);
    W.dark = false; sfx.click(); complete('dark'); M.mood = 'rage'; await wait(1); } },
};
function lure(id) { if (!M.queue.includes(id) && !W.done[id]) M.queue.push(id); if (M.state === 'act') M.state = 'walk'; }
async function runEvent(id) {
  const e = EVENTS[id]; M.sit = false;
  await cutscene(async () => { camT = e.x; G.hidden || (G.vis = true); await wait(.35); await e.run(); });
  M.stop = (M.stop + 1) % STOPS.length; if (id === 'dark') M.stop = 2;
  if (TASKS.every(t => W.done[t.id])) finale();
}

const toPorch = async drop => {
  Object.assign(G, { x: 300, f: 1, y: 0, vy: 0, hidden: null, rot: 0, k: 1, vis: true, dir: 1 }); camT = 300; await fadeTo(0);
  if (drop) { await tween(.7, p => { G.y = 380 * (1 - p * p); G.rot = (1 - p) * 9; }); G.y = 0; G.rot = 0; sfx.thud(); burst(300, F1 - 10, 14, ['#fff', '#d9eaf5'], 260); await wait(.4); }
};
async function caught() {
  const n = ++M.catches;
  await cutscene(async () => {
    camT = M.x; M.mood = 'rage'; M.pose = 'point'; M.sit = false; G.hidden = null; sfx.alert(); say(M, 'ПОПАЛСЯ!', 1.2);
    const hold = () => { G.x = M.x + M.dir * 98; G.y = 170; }; G.rot = .3; hold(); await wait(1); await fadeTo(1);
    const way = n === 2 ? 'fridge' : W.flood ? 'window' : n % 3 === 2 ? 'fridge' : 'toilet';
    if (way === 'toilet') {
      Object.assign(M, { x: 1830, f: 1, dir: 1 }); G.f = 1; hold(); cam = camT = 1800; await fadeTo(0); say(M, 'У нас открытая дверь. И открытый унитаз.', 2.2); await wait(1.7);
      const x0 = G.x; sfx.flush(); await tween(1.3, p => { G.x = x0 + (1940 - x0) * Math.min(1, p * 2); G.y = 170 - 70 * p; G.rot = p * 16; G.k = 1 - p * .85; if (Math.random() < .4) burst(1940, F1 - 105, 2, '#6fc3ee', 260); });
      G.vis = false; await wait(.4); await fadeTo(1); await toPorch(true); say(G, 'Буль.', 1.8);
    } else if (way === 'window') {
      Object.assign(M, { x: 740, f: 2, dir: -1 }); G.f = 2; hold(); cam = camT = 700; await fadeTo(0); say(M, 'Унитаз занят. Значит, через окно.', 2.2); await wait(1.8); sfx.slip();
      const x0 = G.x; await tween(.8, p => { G.x = x0 - 700 * p; G.y = 170 + 260 * Math.sin(p * 2.4); G.rot = -p * 14; }); await fadeTo(1); await toPorch(true); say(G, 'Мягкая посадка.', 1.8);
    } else {
      Object.assign(M, { x: 1100, f: 2, dir: -1 }); G.f = 2; hold(); cam = camT = 1000; await fadeTo(0); say(M, 'Остынь и подумай о своём поведении.', 2.2); await wait(1.6);
      W.fridgeOpen = true; sfx.click(); await tween(.5, p => { G.x = 1002 - 16 * p; G.y = 170 - 110 * p; G.rot = 0; }); G.vis = false; W.fridgeOpen = false; sfx.thud(); shake = 8; await wait(.4);
      M.pose = 'idle'; M.mood = 'calm'; await moveM(1330, 330); M.vis = false; await wait(.5);
      const j = { n: 'jonathan', x: 1130, y: F2 - 420, glow: true, a: 1 }; extras.push(j); sfx.angel(); await tween(1.5, p => j.y = F2 - 420 * (1 - p) - Math.sin(p * 9) * 8); j.say = 'Не бойся, малышка. Джонатан здесь.'; await wait(1.8);
      W.fridgeOpen = true; sfx.click(); G.vis = true; G.x = 1002; G.y = 40; say(G, 'Дж-дж-джонатан!', 1.6); await wait(1.4); j.say = ''; W.fridgeOpen = false;
      await tween(1.4, p => { G.x = 1002 + Math.min(1, p * 3) * 215; G.y = 40 + 150 * Math.min(1, p * 3) + 420 * Math.max(0, p - .33); j.y = F2 - 420 * Math.max(0, p - .33); });
      await fadeTo(1); extras = []; Object.assign(M, { vis: true, x: 1300 }); await toPorch(false); say(G, 'Спасибо, Джонатан.', 2);
    }
    if (n === 2) toast('Она достала пистолет. Стреляет ужасно, но лучше беги.');
  });
  M.stop = (M.stop + 1) % STOPS.length;
}
async function finale() {
  G.over = true; G.hidden = null;
  await cutscene(async () => {
    G.over = true; await wait(1.2); await fadeTo(1); W.night = true;
    Object.assign(M, { x: 2770, f: 2, dir: -1, pose: 'rpg', mood: 'rage', sit: false }); Object.assign(G, { x: 2355, f: 2, y: 0, dir: 1, vis: true }); cam = camT = 2640; await fadeTo(0);
    say(M, 'ВСЁ! ХВАТИТ! ОПТИМИЗИРУЮ ВСЕХ!!!', 2.6); await wait(2.6); say(G, 'Ты её задом наперёд держишь...', 2.2); await wait(2.1); say(M, 'Я ВСЕГДА ВСЁ ДЕРЖУ ПРАВИЛЬ', .9); await wait(.8);
    const r = { n: 'rocket', x: 2860, y: F2 - 262 }; extras.push(r); sfx.shot(); await tween(.35, p => r.x = 2860 + 90 * p); extras = []; W.hole = true; sfx.boom(); shake = 40;
    burst(2880, F2 - 200, 70, ['#f28c28', '#ffd34d', '#d8322f', '#5b4a60', '#fff'], 900, 900, 14); M.mood = 'sees'; M.pose = 'scream'; await wait(.9);
    say(M, 'Это... не баг... это фича...', 1.8); await wait(1.5); await tween(.7, p => M.rot = -1.57 * p); sfx.thud(); shake = 14; M.out = true; await wait(1); say(G, 'С Новым годом!', 4); sfx.angel();
  });
  G.cut = true; M.state = 'cut'; M.rot = -1.57; M.pose = 'idle'; M.mood = 'calm'; camT = 2640; G.dir = 1;
  const t = Math.round(G.time); let best = +localStorage.ottoBest || 0, rec = !best || t < best; if (rec) localStorage.ottoBest = best = t;
  await wait(1.2);
  $('#end').innerHTML = `<div class="card">Удачного нового года, Риточбка! Желаю тебе в новом году покрепче нервы, попроще поиск работы, и побольше зп! Разъеби отто банк!!!!!!!!!
    <small>Время: ${fmt(t)}. ${rec ? 'Это рекорд!' : 'Рекорд: ' + fmt(best) + '.'} Поймали раз: ${M.catches}.${G.wings ? '' : ' Лиззи осталась без сырка.'}</small></div><button class="big" id="again">Ещё раз</button>`;
  $('#end').hidden = false; $('#again').onclick = () => { $('#end').hidden = true; M.out = false; W.night = false; playing = false; $('#menu').hidden = false; reset(); };
  fireworks = true;
}
let fireworks = false;

/* ---------- действия ---------- */
const give = i => { G.inv.push(i); sfx.pick(); toast('Взято: ' + ICONS[i][0]); hud(); };
const take = i => { G.inv = G.inv.filter(k => k !== i); hud(); };
const nope = s => { say(G, s, 2.4); sfx.no(); };
const SPOTS = [
  ...STAIRS.flatMap(x => [1, 2].map(f => ({ x, f, r: 60, l: () => f === 1 ? 'подняться' : 'спуститься', a: () => { G.stair = .45; G.stairTo = 3 - f; sfx.click(); } }))),
  { x: 2115, f: 1, l: () => W.scissors && 'открыть комод', a: () => { W.scissors = false; W.comode = true; give('scissors'); } },
  { x: 1088, f: 2, l: () => !W.cut && 'провод холодильника', a: () => { if (!has('scissors')) return nope('Зубами не берёт. Нужно что-то острое.'); W.cut = true; take('scissors'); sfx.click(); burst(1088, F2 - 40, 16, ['#ffd34d', '#fff'], 300); toast('Холодильник умер. Скоро салат начнёт пахнуть.'); lure('fridge'); } },
  { x: 986, f: 2, r: 70, l: () => W.syrok && 'заглянуть в холодильник', a: () => { if (!W.fairy) return nope('Тут сырок Б.Ю. Александров. Пока не хочется.'); W.syrok = false; give('syrok'); } },
  { x: 1790, f: 1, r: 50, l: () => !W.clog && !has('towel') && 'взять полотенце', a: () => give('towel') },
  { x: 1940, f: 1, l: () => !W.flood && (W.clog ? 'смыть' : has('towel') ? 'засунуть полотенце' : 'унитаз'), a: () => { if (W.clog) { W.flood = true; sfx.flush(); toast('Вода пошла. Лучше отойти и спрятаться.'); lure('flood'); } else if (has('towel')) { take('towel'); W.clog = true; sfx.pick(); say(G, 'Осталось смыть.'); } else nope('Просто так смывать скучно. Заткнуть бы его чем-нибудь.'); } },
  { x: 790, f: 2, y: 150, l: () => W.bottle && 'взять бутылку', far: 'Высоко. Надо запрыгнуть на столешницу.', a: () => { W.bottle = false; give('bottle'); } },
  { x: 1715, f: 1, r: 45, l: () => has('bottle') && !W.puddle && 'разлить воду', a: () => { take('bottle'); W.puddle = true; sfx.flush(); toast('Очень скользко. Осталось дождаться её.'); lure('slip'); } },
  { x: 2310, f: 1, l: () => !W.phoneTaken && 'вытащить телефон из кармана', a: () => { W.phoneTaken = true; give('phone'); toast('Он даже не заметил. Нажми на телефон в инвентаре.'); } },
  { x: 2392, f: 2, r: 55, l: () => !W.safe && 'открыть сейф', a: () => openSafe() },
  { x: 2765, f: 1, r: 50, l: () => !W.done.docs && !M.queue.includes('docs') && 'шреддер', a: () => { if (!has('docs')) return nope('Мне бы сюда что-нибудь важное.'); take('docs'); sfx.shred(); burst(2765, F1 - 60, 40, ['#fff', '#fff3a6'], 380, 300); toast('Документы стали снегом.'); lure('docs'); } },
  { x: 960, f: 1, r: 42, l: () => W.coin && 'что-то блестит', a: () => { W.coin = false; give('coin'); } },
  { x: 1020, f: 1, r: 48, l: () => !W.coffeeDone && !has('coffee') && !W.monster && 'купить кофе', a: () => { if (!has('coin')) return nope('Нужна монетка. Гномам в долг не наливают.'); take('coin'); sfx.click(); give('coffee'); } },
  { x: 1200, f: 1, r: 55, l: () => !W.monster && 'фикус', a: () => { if (!has('coffee')) return nope('Вялый какой-то. Взбодрить бы его.'); take('coffee'); W.monster = true; sfx.roar(); shake = 8; burst(1200, F1 - 180, 30, ['#5cb85a', '#3b8a3f'], 380); say(G, 'Ого. Хороший мальчик.'); lure('ficus'); } },
  { x: 1705, f: 2, y: 70, l: () => !W.done.dark && 'щёлкнуть выключателем', far: 'Не достаю. Надо встать на коробку.', a: () => { if (M.state === 'act' && STOPS[M.stop].r === 'meet') runEvent('dark'); else { sfx.click(); nope('В переговорке пусто. Надо ждать созвона.'); } } },
  { x: 440, f: 1, r: 70, l: () => W.fairy && !W.fairyDone && 'поговорить с Лиззи', a: async () => { if (!has('syrok')) return nope('Она хочет Б.Ю. Александрова. Он в холодильнике.'); take('syrok'); W.fairyDone = true; G.wings = true; preload(); sfx.angel(); burst(G.x, F1 - 100, 40, ['#ffd34d', '#ff9ecb', '#c9f0ff'], 360, 200); toast('Получены крылья! Летать нельзя. Зато красиво.'); } },
];
const near = () => { let b = null, bd = 1e9; for (const s of SPOTS) { if (s.f !== G.f) continue; const d = Math.abs(s.x - G.x); if (d < (s.r ?? 58) && d < bd && s.l()) { b = s; bd = d; } } return b; };
const nearHide = () => G.y < 5 ? HIDES.filter(h => h.f === G.f && Math.abs(h.x - G.x) < 52).sort((a, b) => Math.abs(a.x - G.x) - Math.abs(b.x - G.x))[0] : null;
function interact() { if (G.cut || G.hidden || G.stair) return; const s = near(); if (!s) return; if (s.y && G.y < s.y) return nope(s.far); s.a(); hud(); }
function hide() {
  if (G.cut || G.stair) return; if (G.hidden) { G.hidden = null; return; }
  if (G.y > 5) { G.drop = .25; return; } const h = nearHide(); if (!h) return;
  G.hidden = h; G.x = h.x; sfx.click(); G.busted = M.state === 'chase' && canSee(true);
}

/* ---------- окна ---------- */
function modal(html) { paused = true; keys = {}; const m = $('#modal'); m.innerHTML = html; m.hidden = false; m.onclick = e => { if (e.target === m) closeModal(); }; }
function closeModal() { paused = false; $('#modal').hidden = true; cv.focus(); }
function openPhone() {
  W.knowCode = true; hud();
  modal(`<div class="phone"><h2>Менеджерка (не брать трубку)</h2><p>Ты где?</p><p>Почему ты в туалете уже 4 минуты</p><p>Код от сейфа <b>6767</b>. НИКОМУ НЕ ГОВОРИ</p><p>Особенно гномам</p><p>Ты прочитал и не ответил. Это штраф</p><small>Прочитано 247 дней назад</small></div><button class="big" id="cl">Закрыть</button>`); $('#cl').onclick = closeModal; $('#cl').focus();
}
let code = '';
function openSafe() {
  code = ''; modal(`<div class="safe"><output></output><div>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'С', 0, '×'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div></div>`);
  $('.safe').onclick = e => e.target.dataset.k && safeKey(e.target.dataset.k);
}
function safeKey(k) {
  const out = $('.safe output'); if (!out) return; if (k === '×') return closeModal(); if (k === 'С') code = ''; else if (code.length < 4) code += k; sfx.click(); out.textContent = code;
  if (code.length === 4) { if (code === '6767') { closeModal(); W.safe = true; give('docs'); } else { sfx.no(); out.textContent = 'НЕТ'; code = ''; } }
}
let toastT; function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 4200); }
const fmt = t => `${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')}`;
let hintFor = null, hintLevel = {};
function hud() {
  $('#inv').innerHTML = G.inv.map(i => `<button title="${ICONS[i][0]}" aria-label="${ICONS[i][0]}" data-i="${i}"><svg viewBox="0 0 64 64">${ICONS[i][1]}</svg></button>`).join('') + '<div class="empty"></div>'.repeat(Math.max(0, 8 - G.inv.length));
  $('#tasks').innerHTML = TASKS.map(t => `<button data-t="${t.id}" class="${W.done[t.id] ? 'done' : hintFor === t.id ? 'on' : ''}">${t.n}</button>`).join('');
}
$('#inv').onclick = e => { const b = e.target.closest('button'); if (!b) return; b.blur(); b.dataset.i === 'phone' ? openPhone() : toast(ICONS[b.dataset.i][0]); };
$('#tasks').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; b.blur(); const t = TASKS.find(k => k.id === b.dataset.t); if (W.done[t.id]) return toast('Это уже сделано.');
  if (hintLevel[t.id]) { hintFor = t.id; toast(t.step()[0]); } else { hintLevel[t.id] = 1; toast(t.hint + ' (Нажми ещё раз, покажу точно.)'); } hud();
};

/* ---------- менеджерка ---------- */
function canSee(any) {
  if (G.cut || G.stair || !G.vis || M.stair || M.f !== G.f || (G.hidden && !any) || G.safeT > 0) return false;
  const a = roomAt(M.x, M.f), b = roomAt(G.x, G.f); if (a !== b || b.id === 'porch') return false;
  const dx = G.x - M.x, d = Math.abs(dx); if (d < 60) return true; return Math.sign(dx) === M.dir && d < (M.state === 'act' ? 480 : 620);
}
function goTo(x, f, sp, dt) {
  if (M.stair > 0) { M.stair -= dt; if (M.stair <= 0) { M.stair = 0; M.f = M.stairTo; } return false; }
  let tx = x; if (M.f !== f) tx = STAIRS.reduce((a, s) => Math.abs(M.x - s) + Math.abs(x - s) < Math.abs(M.x - a) + Math.abs(x - a) ? s : a, STAIRS[0]);
  const d = tx - M.x; if (Math.abs(d) <= sp * dt + 1) { M.x = tx; if (M.f !== f) { M.stair = .7; M.stairTo = f; return false; } return true; }
  M.dir = Math.sign(d); M.x += M.dir * sp * dt; M.walk += sp * dt * .035; return false;
}
function updateM(dt) {
  if (M.sayT > 0 && (M.sayT -= dt) <= 0) M.say = '';
  if (M.state === 'cut') return;
  const sees = canSee();
  if (sees) M.seen = { x: G.x, f: G.f };
  if (M.state === 'walk' || M.state === 'act') {
    M.det = clamp(M.det + (sees ? dt * (Math.abs(G.x - M.x) < 220 ? 2.6 : 1.5) : -dt * .7), 0, 1);
    if (M.det >= 1) { M.state = 'alert'; M.t = 1; M.sit = false; M.mood = 'sees'; M.pose = 'point'; M.dir = Math.sign(G.x - M.x) || 1; sfx.alert(); say(M, pick(SPOT), 1.8); return; }
  }
  if (M.state === 'walk') {
    M.sit = false; M.mood = M.queue.length ? 'sees' : 'calm'; M.pose = 'idle';
    if (M.queue.length) { const e = EVENTS[M.queue[0]]; if (goTo(e.x, e.f, 270, dt)) runEvent(M.queue.shift()); return; }
    const s = STOPS[M.stop]; if (goTo(s.x, s.f, 165, dt)) { M.state = 'act'; M.t = s.t; M.nextSay = .6; M.sayI = 0; }
  } else if (M.state === 'act') {
    const s = STOPS[M.stop]; M.dir = s.dir; M.sit = !!s.sit; M.pose = s.pose; M.mood = 'calm'; M.t -= dt; M.nextSay -= dt;
    if (M.nextSay <= 0) { M.sayI = (M.sayI ?? (Math.random() * 3 | 0)) + 1; say(M, s.say[(M.sayI + (M.round || 0)) % s.say.length], 4); M.nextSay = 5.2; }
    if (M.t <= 0) { M.stop = (M.stop + 1) % STOPS.length; M.round = (M.round || 0) + 1; M.state = 'walk'; }
  } else if (M.state === 'alert') {
    M.t -= dt; if (M.t <= 0) { M.lostT = 0; if (M.catches >= 2) { M.state = 'shoot'; M.t = .5; M.shots = 4; M.pose = 'gun'; M.mood = 'rage'; say(M, 'СТОЯТЬ! СОКРАЩАТЬ БУДУ!', 2); } else M.state = 'chase'; }
  } else if (M.state === 'shoot') {
    M.t -= dt; if (sees) M.dir = Math.sign(G.x - M.x) || M.dir;
    if (M.t <= 0) {
      if (M.shots-- <= 0) { M.state = 'chase'; say(M, 'Да кто этот прицел настраивал?!', 2); return; }
      M.t = .6; sfx.shot(); shake = 6; const y = floorY(M.f), r = roomAt(M.x, M.f), bx = clamp(M.x + M.dir * (180 + Math.random() * 420), r.x1 + 25, r.x2 - 25), by = y - 215 - Math.random() * 170;
      bullets.push({ x1: M.x + M.dir * 140, y1: y - 290, x2: bx, y2: by, t: .12 }); holes.push({ x: bx, y: by }); if (holes.length > 40) holes.shift(); burst(bx, by, 7, ['#fff', '#ddd'], 200);
    }
  } else if (M.state === 'chase') {
    M.pose = 'point'; M.mood = 'rage'; M.sit = false; M.det = 1;
    if (G.hidden && G.busted) M.seen = { x: G.x, f: G.f };
    const t = M.seen || { x: M.x, f: M.f }, porch = roomAt(G.x, G.f).id === 'porch', there = goTo(Math.max(600, t.x), t.f, M.catches >= 2 ? 265 : 290, dt);
    if (!G.cut && !G.stair && !M.stair && M.f === G.f && Math.abs(M.x - G.x) < 62 && !porch && G.safeT <= 0 && (!G.hidden || G.busted)) { caught(); return; }
    if (sees || (G.hidden && G.busted)) M.lostT = 0; else { M.lostT += dt; if (there && M.lostT > .5) M.dir = Math.sin(M.lostT * 4) > 0 ? 1 : -1; if ((there && M.lostT > 2.4) || M.lostT > 7 || porch) { M.state = 'walk'; M.det = 0; say(M, porch ? 'На улицу не пойду. Там холодно и нет премии.' : pick(LOST), 2.6); G.busted = false; } }
  }
}

/* ---------- гном ---------- */
function updateG(dt) {
  if (G.sayT > 0 && (G.sayT -= dt) <= 0) G.say = ''; G.safeT -= dt; G.drop -= dt;
  if (G.cut) { G.moving = false; return; }
  G.time += dt;
  if (G.stair > 0) { G.stair -= dt; if (G.stair <= 0) { G.stair = 0; G.f = G.stairTo; G.y = 0; if (M.state === 'chase' && M.seen && M.f !== G.f && Math.abs(M.x - G.x) < 420) M.seen = { x: G.x, f: G.f }; } return; }
  const mv = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  if (G.hidden) { if (mv) { G.hidden = null; G.busted = false; } else return; }
  G.moving = !!mv; if (mv) { G.dir = mv; G.x += mv * 335 * dt; G.walk += dt * 13; }
  G.x = G.f === 1 ? clamp(G.x, 40, 2915) : clamp(G.x, 605, 2915);
  const old = G.y; G.vy -= 1900 * dt; G.y += G.vy * dt; let ground = 0;
  for (const [f, a, b, h] of PLATFORMS) if (f === G.f && G.x > a && G.x < b && old >= h - 1 && G.drop <= 0) ground = Math.max(ground, h);
  if (G.y <= ground) { if (G.vy < -500) burst(G.x, floorY(G.f) - ground, 4, '#ffffffaa', 90); G.y = ground; G.vy = 0; G.coyote = .1; } else G.coyote -= dt;
  if (G.jumpBuf > 0) { G.jumpBuf -= dt; if (G.coyote > 0) { G.vy = 700; G.coyote = 0; G.jumpBuf = 0; sfx.jump(); } }
}

function update(dt) {
  clock += dt; shake *= Math.exp(-dt * 6);
  for (const w of [...waiters]) { w.t += dt; w.fn(Math.min(1, w.t / w.d)); if (w.t >= w.d) { waiters.splice(waiters.indexOf(w), 1); w.res(); } }
  updateG(dt); updateM(dt);
  for (const p of parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt; } parts = parts.filter(p => p.t > 0).slice(-500);
  for (const b of bullets) b.t -= dt; bullets = bullets.filter(b => b.t > 0);
  if (fireworks && Math.random() < dt * 2.5) burst(2880 + (Math.random() - .5) * 120, F2 - 150 - Math.random() * 90, 26, [['#ffd34d', '#fff'], ['#ff9ecb', '#d8322f'], ['#5aa9e6', '#9be0c1']][Math.random() * 3 | 0], 260, 160, 5);
  const vw = innerWidth / scale(), t = clamp((camT ?? G.x + G.dir * 60) - vw / 2, -20, Math.max(-20, WORLD_W + 20 - vw)); cam += (t - cam0(vw)) * Math.min(1, dt * 5);
}
const scale = () => (innerHeight - 112) / VIEW_H;
// cam хранит центр кадра, чтобы сцены могли задавать его напрямую
const cam0 = vw => clamp(cam - vw / 2, -20, Math.max(-20, WORLD_W + 20 - vw));

/* ---------- отрисовка ---------- */
function bubbleC(x, y, s, bg = '#fffdf6') {
  ctx.font = '700 29px "Trebuchet MS",sans-serif'; const words = s.split(' '), lines = ['']; for (const w of words) { const l = lines[lines.length - 1]; if (l && ctx.measureText(l + ' ' + w).width > 430) lines.push(w); else lines[lines.length - 1] = l ? l + ' ' + w : w; }
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 40, h = lines.length * 35 + 24, vw = innerWidth / scale(), L = cam0(vw), bx = clamp(x - w / 2, L + 8, L + vw - w - 8), by = Math.max(VIEW_TOP + 8, y - h - 26);
  ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 4; const tx = clamp(x, bx + 30, bx + w - 30); ctx.beginPath(); ctx.roundRect(bx, by, w, h, 16); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(tx - 13, by + h - 2); ctx.lineTo(tx, by + h + 22); ctx.lineTo(tx + 13, by + h - 2); ctx.fill(); ctx.stroke(); ctx.fillRect(tx - 11, by + h - 5, 22, 6);
  ctx.fillStyle = INK; ctx.textAlign = 'center'; lines.forEach((l, i) => ctx.fillText(l, bx + w / 2, by + 39 + i * 35));
}
function label(x, y, s) { ctx.font = '700 25px "Trebuchet MS",sans-serif'; const w = ctx.measureText(s).width + 26; ctx.fillStyle = '#2b1d2eee'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 26, w, 37, 10); ctx.fill(); ctx.fillStyle = '#ffd34d'; ctx.textAlign = 'center'; ctx.fillText(s, x, y + 1); }
function glint(x, y) { const a = Math.max(0, Math.sin(clock * 3)); if (a < .1) return; ctx.save(); ctx.translate(x, y); ctx.rotate(clock); ctx.fillStyle = `rgba(255,250,200,${a})`; ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 4 : 20 * a; ctx.lineTo(Math.cos(i * .785) * r, Math.sin(i * .785) * r); } ctx.fill(); ctx.restore(); }

const snow = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), s: .4 + Math.random() }));
function render() {
  const dpr = Math.min(2, devicePixelRatio || 1), W0 = innerWidth, H0 = innerHeight - 112;
  if (cv.width !== (W0 * dpr | 0) || cv.height !== (H0 * dpr | 0)) { cv.width = W0 * dpr; cv.height = H0 * dpr; }
  const k = scale(), vw = W0 / k, L = cam0(vw); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H0); W.night ? (g.addColorStop(0, '#171b45'), g.addColorStop(1, '#4b3a7a')) : (g.addColorStop(0, '#8ec9ea'), g.addColorStop(1, '#dff1f8')); ctx.fillStyle = g; ctx.fillRect(0, 0, W0, H0);
  ctx.scale(k, k); ctx.translate(-L + (Math.random() - .5) * shake, -VIEW_TOP + (Math.random() - .5) * shake);
  ctx.fillStyle = W.night ? '#2c2a5c' : '#a9cfe2'; for (let i = 0; i < 26; i++) { const h = 240 + (i * 137) % 330; ctx.fillRect(i * 150 - 200 + L * .4, F1 - h - 200, 128, h + 220); }
  ctx.fillStyle = '#fff'; for (const s of snow) { s.y += .0012 * s.s; if (s.y > 1) s.y = 0; ctx.beginPath(); ctx.arc(L + ((s.x + Math.sin(clock * .5 + s.s * 9) * .01) % 1) * vw, VIEW_TOP + s.y * VIEW_H, 3 + s.s * 3, 0, 7); ctx.fill(); }
  if (bgCanvas.width > 300) ctx.drawImage(bgCanvas, BG.x, BG.y, BG.w, BG.h);
  // портрет крота
  draw(sprite('frame', () => frame(''), [-70, -84, 140, 168], 2), 1205, F1 - 326, { k: .92 }); if (moleImg.complete && moleImg.naturalWidth) ctx.drawImage(moleImg, 1205 - 45, F1 - 326 - 58, 90, 88);
  // предметы первого этажа
  draw(obj('desk'), 740, F1); draw(obj('machine'), 1010, F1); if (W.coin) { draw(obj('coin'), 955, F1); glint(955, F1 - 14); }
  draw(obj(W.monster ? 'monster' : 'ficus'), 1200, F1, { k: W.monster ? W.monsterK * (1 + Math.sin(clock * 4) * .015) : 1 });
  draw(obj('basket'), 1790, F1); if (!W.clog && !has('towel')) draw(obj('towels'), 1790, F1); draw(obj('toilet'), 1940, F1);
  if (W.clog) { ctx.fillStyle = '#ff9ecb'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(1905, F1 - 118, 56, 20, 8); ctx.fill(); ctx.stroke(); }
  if (W.flood) { ctx.fillStyle = '#6fc3eecc'; ctx.beginPath(); ctx.ellipse(1930, F1 + 4, 116, 11, 0, 0, 7); ctx.fill(); if (!paused && Math.random() < .25) parts.push({ x: 1930 + Math.random() * 30 - 15, y: F1 - 112, vx: Math.random() * 200 - 100, vy: -160, g: 700, r: 6, c: '#6fc3ee', t: .7 }); }
  if (W.puddle) draw(obj('puddle'), 1715, F1); else if (has('bottle')) { ctx.globalAlpha = .55 + Math.sin(clock * 5) * .35; ctx.strokeStyle = '#2f7fb0'; ctx.lineWidth = 5; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.ellipse(1715, F1 + 2, 84, 12, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#6fc3ee'; const dy = F1 - 60 + Math.sin(clock * 5) * 8; ctx.beginPath(); ctx.moveTo(1715, dy - 28); ctx.quadraticCurveTo(1740, dy + 6, 1715, dy + 12); ctx.quadraticCurveTo(1690, dy + 6, 1715, dy - 28); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
  draw(obj('comode', W.comode), 2150, F1); draw(obj('worker', !W.phoneTaken), 2340, F1); draw(obj('printer'), 2640, F1); draw(obj('shredder'), 2765, F1);
  // второй этаж
  draw(sprite('fridge', fridge, [-90, -370, 180, 375]), 986, F2);
  if (W.fridgeOpen) { ctx.fillStyle = W.cut ? '#c9d98a' : '#dff6ff'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.fillRect(918, F2 - 230, 136, 214); ctx.strokeRect(918, F2 - 230, 136, 214); ctx.beginPath(); ctx.moveTo(918, F2 - 160); ctx.lineTo(1054, F2 - 160); ctx.moveTo(918, F2 - 90); ctx.lineTo(1054, F2 - 90); ctx.stroke(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(1062, F2 - 36); if (W.cut) { ctx.quadraticCurveTo(1072, F2 - 6, 1078, F2 - 22); ctx.moveTo(1096, F2 - 40); ctx.quadraticCurveTo(1098, F2 - 60, 1106, F2 - 84); } else ctx.bezierCurveTo(1080, F2 + 8, 1100, F2 - 10, 1106, F2 - 84); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(1094, F2 - 108, 26, 26, 5); ctx.fill(); ctx.stroke();
  if (W.cut && !W.thrown) for (let i = 0; i < 4; i++) { const t = (clock * .5 + i * .25) % 1; ctx.strokeStyle = `rgba(120,150,30,${1 - t})`; ctx.lineWidth = 7; ctx.beginPath(); for (let q = 0; q < 7; q++) ctx.lineTo(940 + i * 32 + Math.sin(q + clock * 4) * 9, F2 - 340 + 40 - t * 70 - q * 9); ctx.stroke(); }
  if (W.thrown) draw(obj('food'), 1040, F2); if (W.bottle) draw(obj('bottle'), 800, F2 - 184);
  draw(obj('coats'), 1545, F2, { k: .92 }); draw(obj('switch', !W.dark), 1718, F2 - 190); draw(obj('curtain'), 1800, F2); draw(obj('safe', W.safe), 2392, F2); draw(obj('armchair'), 2500, F2);
  if (W.hole) draw(obj('hole'), 2880, F2 - 60);
  for (const h of holes) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(h.x, h.y, 6, 0, 7); ctx.fill(); ctx.strokeStyle = '#2b1d2e77'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(h.x, h.y, 11, 0, 7); ctx.stroke(); }
  if (W.fairy && !W.fairyDone) { const y = F1 - 50 + Math.sin(clock * 2.4) * 12; draw(obj('fairy'), 440, y, { flip: G.x < 440 }); ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(340, y - 250, 200, 78, 18); ctx.fill(); ctx.stroke(); draw(sprite('syr', syrok, [-60, -24, 120, 48], 3), 440, y - 211, { k: 1.55 }); }
  // менеджерка
  if (M.vis && !M.stair) {
    const st = M.walk && M.state !== 'act' ? STEPS[(M.walk | 0) % 8] : 0, y = floorY(M.f) - M.y;
    if (M.state === 'walk' || M.state === 'act') { const len = M.state === 'act' ? 480 : 620, r = roomAt(M.x, M.f), end = clamp(M.x + M.dir * len, r.x1, r.x2), gr = ctx.createLinearGradient(M.x, 0, M.x + M.dir * len, 0); gr.addColorStop(0, `rgba(255,${M.det > .1 ? 90 : 235},90,.34)`); gr.addColorStop(1, 'rgba(255,235,90,0)'); ctx.fillStyle = gr; const e = y - 318 + (M.sit ? 82 : 0), q = Math.abs(end - M.x) / len; ctx.beginPath(); ctx.moveTo(M.x + M.dir * 30, e); ctx.lineTo(end, e - 60 * q); ctx.lineTo(end, y); ctx.lineTo(M.x + M.dir * 90, y); ctx.fill(); }
    draw(mgr({ mood: M.mood, pose: M.pose, sit: M.sit, step: st }), M.x, y - 46 * Math.abs(Math.sin(M.rot)), { flip: M.dir < 0, rot: M.rot });
    if (M.out) for (let i = 0; i < 4; i++) { const a = clock * 3 + i * 1.57; ctx.font = '34px sans-serif'; ctx.fillStyle = '#ffd34d'; ctx.textAlign = 'center'; ctx.fillText('★', M.x - 320 + Math.cos(a) * 60, y - 100 + Math.sin(a) * 16); }
    if (M.det > .05 && M.state !== 'cut') { ctx.fillStyle = INK; ctx.fillRect(M.x - 42, y - 428 + (M.sit ? 82 : 0), 84, 16); ctx.fillStyle = M.det > .99 ? '#d8322f' : '#ffd34d'; ctx.fillRect(M.x - 38, y - 424 + (M.sit ? 82 : 0), 76 * M.det, 8); }
  }
  draw(sprite('table', table, [-130, -165, 260, 172]), 1185, F2, { k: .85 }); draw(obj('meetTable'), 2030, F2); draw(obj('bossDesk'), 2650, F2, { k: .9 });
  for (const e of extras) if (e.n === 'jonathan') { ctx.fillStyle = 'rgba(255,245,170,.35)'; ctx.beginPath(); ctx.moveTo(e.x - 40, 30); ctx.lineTo(e.x + 40, 30); ctx.lineTo(e.x + 190, F2); ctx.lineTo(e.x - 190, F2); ctx.fill(); draw(sprite('jon', art.jonathan, [-180, -310, 360, 320]), e.x, e.y); if (e.say) bubbleC(e.x, e.y - 300, e.say); }
    else { ctx.fillStyle = '#d8322f'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(e.x, e.y, 42, 13, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  // гном
  if (G.hidden) { const h = G.hidden, y = floorY(h.f) + h.ey, bl = clock % 3 < .12; ctx.fillStyle = '#1b1220'; ctx.beginPath(); ctx.ellipse(h.ex, y, 38, 24, 0, 0, 7); ctx.fill(); for (const s of [-13, 13]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(h.ex + s, y, 10, bl ? 1.5 : 11, 0, 0, 7); ctx.fill(); if (!bl) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(h.ex + s + clamp((M.x - h.ex) / 100, -4, 4), y, 4.5, 0, 7); ctx.fill(); } } }
  else if (G.vis && !G.stair) { const air = G.y > 0 && G.coyote <= 0; draw(gnm({ step: G.moving && !air ? STEPS[(G.walk | 0) % 8] : 0, air, mood: M.state === 'chase' || M.state === 'shoot' || (G.cut && G.rot) ? 'scared' : 'happy' }), G.x, floorY(G.f) - G.y, { flip: G.dir < 0, rot: G.rot, k: G.k, piv: -70 }); }
  for (const b of bullets) { ctx.strokeStyle = '#fff3a6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke(); }
  if (W.dark) { ctx.fillStyle = 'rgba(12,8,24,.93)'; ctx.fillRect(1749, F2 - 420, 562, 420); const ey = F2 - 328 + (M.sit ? 82 : 0); for (const s of [-32, -11]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(M.x + s, ey, 11, 0, 7); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(M.x + s - 3, ey + 2, 3.5, 0, 7); ctx.fill(); } }
  for (const p of parts) { ctx.globalAlpha = Math.min(1, p.t * 2); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  // подсказка-стрелка
  if (hintFor && !G.cut) { const [, hx, hf] = TASKS.find(t => t.id === hintFor).step(); if (hx != null) { const x = clamp(hx, L + 40, L + vw - 40), y = floorY(hf) - 236 + Math.sin(clock * 6) * 12; ctx.save(); ctx.translate(x, y); if (x !== hx) ctx.rotate(hx > x ? -1.57 : 1.57); ctx.fillStyle = '#d8322f'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(-28, 0); ctx.lineTo(-11, 0); ctx.lineTo(-11, -36); ctx.lineTo(11, -36); ctx.lineTo(11, 0); ctx.lineTo(28, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } }
  if (M.say && M.vis) bubbleC(M.x, floorY(M.f) - (M.rot ? 120 : 400) + (M.sit ? 82 : 0), M.say);
  if (G.say) bubbleC(G.x, floorY(G.f) - G.y - 170, G.say, '#e9ffe9');
  if (playing && !G.cut && !G.stair) { const y = floorY(G.f) - G.y - (G.say ? -30 : 196); if (G.hidden) label(G.x, floorY(G.f) + 28, 'S: вылезти'); else { const s = near(), h = nearHide(); if (s) label(G.x, G.say ? floorY(G.f) + 28 : y, 'E: ' + s.l()); if (h) label(G.x, s ? (G.say ? floorY(G.f) + 68 : y - 42) : (G.say ? floorY(G.f) + 28 : y), 'S: спрятаться ' + h.t); } }
  if (fade > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(27,18,32,${fade})`; ctx.fillRect(0, 0, cv.width, cv.height); }
}

function preload() {
  for (const s of new Set(STEPS)) for (const mood of ['happy', 'scared']) gnm({ step: s, air: false, mood }); gnm({ step: 0, air: true, mood: 'happy' }); gnm({ step: 0, air: true, mood: 'scared' });
  for (const s of new Set(STEPS)) for (const [mood, pose] of [['calm', 'idle'], ['sees', 'idle'], ['rage', 'point'], ['sees', 'scream'], ['rage', 'idle']]) mgr({ mood, pose, sit: false, step: s });
  for (const [mood, pose] of [['calm', 'phone'], ['calm', 'point'], ['sees', 'scream']]) mgr({ mood, pose, sit: true, step: 0 });
  for (const [mood, pose] of [['calm', 'phone'], ['calm', 'point'], ['sees', 'point'], ['rage', 'gun'], ['rage', 'scream'], ['rage', 'rpg']]) mgr({ mood, pose, sit: false, step: 0 });
  obj('monster'); obj('food'); obj('puddle'); obj('hole'); obj('safe', true); obj('comode', true); obj('worker', false); obj('fairy'); obj('switch', false); sprite('jon', art.jonathan, [-180, -310, 360, 320]);
}

/* ---------- меню и ввод ---------- */
const COLORS = ['#d8322f', '#f28c28', '#ffd34d', '#2f8a57', '#2f7d6b', '#3f7fd0', '#4b3a63', '#8a5bc7', '#e07aa6', '#f4eee2', '#2f2f3a'];
function menu() {
  $('#gnomePrev').innerHTML = `<svg viewBox="-75 -185 150 195">${clean(gnome(look))}</svg>`;
  const col = (k, n) => `<div><span>${n}</span>${COLORS.map(c => `<button data-k="${k}" data-v="${c}" style="background:${c};padding:0" aria-label="${n} ${c}" aria-pressed="${look[k] === c}"></button>`).join('')}</div>`;
  const opt = (k, n, a) => `<div><span>${n}</span>${a.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${look[k] === v}">${t}</button>`).join('')}</div>`;
  $('#opts').innerHTML = col('hat', 'Колпак') + col('coat', 'Кофта') + col('pants', 'Штаны') + opt('hair', 'Стиль', [['flora', 'причёска'], ['beard', 'борода']]) + opt('deco', 'На колпак', [['none', 'ничего'], ['flower', 'цветочек'], ['bow', 'бантик']]);
}
$('#opts').onclick = e => { const b = e.target.closest('button'); if (!b) return; look[b.dataset.k] = b.dataset.v; localStorage.ottoLook = JSON.stringify(look); menu(); };
$('#start').onclick = () => { audioOn(); fireworks = false; W.night = false; M.out = false; reset(); preload(); $('#menu').hidden = true; $('#start').blur(); playing = true; cam = 600; toast('Верховный гном велел сделать 6 пакостей. Заходи в офис, пока она обедает.'); };
addEventListener('keydown', e => {
  if (!$('#modal').hidden) { if (e.code === 'Escape') closeModal(); else if (/^\d$/.test(e.key)) safeKey(e.key); return; }
  if (!playing || G.over) return; if (/Arrow|Space|Tab/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true;
  if (['Space', 'KeyW', 'ArrowUp'].includes(e.code)) { if (G.hidden) G.hidden = null; G.jumpBuf = .12; }
  if (e.code === 'KeyE') interact(); if (e.code === 'KeyS' || e.code === 'ArrowDown') hide();
  if (e.code === 'KeyM') { muted = !muted; if (master) master.gain.value = muted ? 0 : .5; toast(muted ? 'Звук выключен' : 'Звук включён'); }
});
addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => keys = {});

if (matchMedia('(hover: none) and (pointer: coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)) { $('#mobile').hidden = false; $('#menu').hidden = true; }
reset(); menu(); buildBg();
let last = performance.now();
function frameLoop(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  if (playing) { if (!paused && !window.__manual) update(dt); render(); $('#time').textContent = fmt(G.time); $('#sched').textContent = M.out ? 'Она: в отключке' : M.state === 'chase' || M.state === 'shoot' ? 'Она: ЛОВИТ ТЕБЯ' : M.queue.length ? 'Она: что-то заподозрила' : (M.state === 'act' ? 'Она: ' : 'Идёт: ') + STOPS[M.stop].n; }
  requestAnimationFrame(frameLoop);
}
requestAnimationFrame(frameLoop);
