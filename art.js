// Рисунки для игры. Каждая функция возвращает SVG-строку.
// Точка (0,0) у персонажей и мебели: середина низа, y вверх отрицательный.
// Масштаб: 2px = 1 см. Менеджерка ~175 см, сиденье стула 45 см.
const INK = '#2b1d2e';
const S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const at = (x, y, svg, flip = false, k = 1) =>
  `<g transform="translate(${x} ${y}) scale(${flip ? -k : k} ${k})">${svg}</g>`;

// Крылья Лиззи. Те же самые она отдаёт гному.
const fairyWings = () => [-1, 1].map(k => `<g transform="scale(${k} 1)">
  <path d="M6-96C30-150 84-178 112-164C106-150 112-140 104-128C106-114 92-108 84-100C64-88 30-84 8-86Z" fill="#f59ad6" ${S} stroke-width="2.5"/>
  <path d="M8-86C44-88 78-80 86-62C78-56 80-44 68-40C58-28 44-36 36-46C24-56 14-68 8-78Z" fill="#f7b3e0" ${S} stroke-width="2.5"/>
  <path d="M12-94C44-126 76-148 104-158M40-119C62-124 84-122 100-130M28-108C48-104 66-102 82-102M62-136C66-146 72-154 78-160M14-82C40-76 60-68 78-60M38-74C48-62 56-52 62-42M26-78C32-66 36-58 40-50" fill="none" stroke="#8a3fb0" stroke-width="2" stroke-linecap="round"/></g>`).join('');

function gnome(o = {}) {
  const c = { hat: '#d8322f', coat: '#2f7d6b', pants: '#4b3a63', hair: 'flora', deco: 'none', mood: 'happy', hold: '', step: 0, air: false, wings: false, ...o };
  const s = c.step, up = c.air ? 9 : 0;
  const leg = (x, dx, dy) => `<path d="M${x}-32L${x + dx}-${12 + dy}" stroke="${INK}" stroke-width="19" stroke-linecap="round"/><path d="M${x}-32L${x + dx}-${12 + dy}" stroke="${c.pants}" stroke-width="13" stroke-linecap="round"/>
    <path transform="translate(${x + dx} ${-dy})" d="M-10 0C-13-15 8-17 12-7L13 0Z" fill="#7a4a2b" ${S}/>`;
  const wing = c.wings ? `<g transform="translate(0 18) scale(.85)">${fairyWings()}</g>` : '';
  const deco = {
    none: '',
    flower: `<g transform="translate(17 -117)">${[0, 72, 144, 216, 288].map(a =>
      `<ellipse cx="0" cy="-8" rx="6" ry="8" fill="#ff9ecb" ${S} stroke-width="2" transform="rotate(${a})"/>`).join('')}
      <circle r="5" fill="#ffd34d" ${S} stroke-width="2"/></g>`,
    bow: `<g transform="translate(16 -116) rotate(-10)"><path d="M0 0C-8-14-22-14-20 0C-22 13-8 12 0 0C8-14 22-14 20 0C22 13 8 12 0 0Z" fill="#ffd34d" ${S} stroke-width="2.5"/>
      <circle r="5" fill="#f0a92b" ${S} stroke-width="2.5"/></g>`
  }[c.deco];
  const backHair = c.hair === 'flora'
    ? `<path d="M-25-104C-42-88-42-58-35-40C-28-34-18-38-14-46L14-46C18-38 28-34 35-40C42-58 42-88 25-104Z" fill="#a8683a" ${S}/>
       <path d="M-32-80C-34-66-32-54-28-46M32-80C34-66 32-54 28-46" fill="none" stroke="#7d4826" stroke-width="2.5" stroke-linecap="round"/>` : '';
  const frontHair = c.hair === 'flora'
    ? `<path d="M-25-104C-28-92-27-84-23-77C-17-84-12-94-9-104Z" fill="#eebd6a" ${S} stroke-width="2.5"/>
       <path d="M25-104C28-92 27-84 23-77C17-84 12-94 9-104Z" fill="#eebd6a" ${S} stroke-width="2.5"/>`
    : `<path d="M-25-88C-30-62-16-38 0-32C16-38 30-62 25-88C18-76 10-74 0-76C-10-74-18-76-25-88Z" fill="#f4eee2" ${S}/>
       <path d="M-10-62C-9-54-6-48-3-44M10-62C9-54 6-48 3-44" fill="none" stroke="#c9bfae" stroke-width="2.5" stroke-linecap="round"/>`;
  const eyes = c.mood === 'scared'
    ? `<circle cx="-9" cy="-94" r="7" fill="#fff" ${S} stroke-width="2"/><circle cx="9" cy="-94" r="7" fill="#fff" ${S} stroke-width="2"/>
       <circle cx="-7" cy="-94" r="2.4" fill="${INK}"/><circle cx="11" cy="-94" r="2.4" fill="${INK}"/>`
    : `<ellipse cx="-9" cy="-94" rx="3.4" ry="4.6" fill="${INK}"/><ellipse cx="9" cy="-94" rx="3.4" ry="4.6" fill="${INK}"/>
       <circle cx="-8" cy="-96" r="1.3" fill="#fff"/><circle cx="10" cy="-96" r="1.3" fill="#fff"/>`;
  const mouth = c.mood === 'scared'
    ? `<ellipse cx="0" cy="-73" rx="5" ry="4" fill="#7a2433" ${S} stroke-width="2"/>`
    : `<path d="M-9-77C-5-69 5-69 9-77Z" fill="#7a2433" ${S} stroke-width="2"/>`;
  return `<g class="gnome">
    ${wing}${backHair}
    ${leg(-11, -s * 11 - (c.air ? 5 : 0), Math.max(0, -s) * 6 + up)}${leg(11, s * 11 + (c.air ? 5 : 0), Math.max(0, s) * 6 + up)}
    <path d="M-17-70C-29-54-30-36-27-25C-12-19 12-19 27-25C30-36 29-54 17-70Z" fill="${c.coat}" ${S}/>
    <path d="M-28-37C-10-31 10-31 28-37L28-29C10-23-10-23-28-29Z" fill="#5a3520" ${S} stroke-width="2.5"/>
    <rect x="-7" y="-37" width="14" height="12" rx="2" fill="#ffd34d" ${S} stroke-width="2.5"/>
    <path d="M-20-62C-32-58-39-48-38-40" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>
    <path d="M-20-62C-32-58-39-48-38-40" fill="none" stroke="${c.coat}" stroke-width="10" stroke-linecap="round"/>
    <circle cx="-38" cy="-36" r="7" fill="#ffd2ae" ${S} stroke-width="2.5"/>
    <path d="M20-62C32-60 40-56 44-50" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>
    <path d="M20-62C32-60 40-56 44-50" fill="none" stroke="${c.coat}" stroke-width="10" stroke-linecap="round"/>
    <circle cx="47" cy="-47" r="7" fill="#ffd2ae" ${S} stroke-width="2.5"/>
    ${c.hold ? `<g transform="translate(70 -62)">${c.hold}</g>` : ''}
    <path d="M-23-90C-36-98-38-88-24-82ZM23-90C36-98 38-88 24-82Z" fill="#ffc299" ${S} stroke-width="2.5"/>
    <ellipse cx="0" cy="-88" rx="25" ry="23" fill="#ffd2ae" ${S}/>
    <circle cx="-16" cy="-82" r="5" fill="#ff9d8a" opacity=".7"/><circle cx="16" cy="-82" r="5" fill="#ff9d8a" opacity=".7"/>
    ${c.hair === 'flora' ? mouth : ''}${frontHair}${eyes}
    <ellipse cx="0" cy="-85" rx="7.5" ry="6.5" fill="#ff9d7e" ${S} stroke-width="2.5"/>
    <path d="M-30-104C-24-128-14-150 4-168C16-178 34-172 38-158C28-160 22-154 23-144C26-130 29-116 30-104C12-112-12-112-30-104Z" fill="${c.hat}" ${S}/>
    <path d="M6-154C2-146-2-138-4-130" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".35"/>
    <circle cx="39" cy="-155" r="8" fill="#fff8ea" ${S} stroke-width="2.5"/>
    <path d="M-33-103C-34-112-26-114-20-112C-8-117 8-117 20-112C26-114 34-112 33-103C30-96 22-98 18-101C8-105-8-105-18-101C-22-98-30-96-33-103Z" fill="#fff8ea" ${S} stroke-width="2.5"/>
    ${deco}
  </g>`;
}

// mood: calm | sees | rage;  pose: phone | point | gun
function manager(o = {}) {
  const c = { mood: 'calm', pose: 'phone', step: 0, sit: false, ...o };
  const suit = '#7b2348', suitD = '#5c1735', fur = '#d79a5b', furL = '#f6dfb9', hair = '#f3cf63', hairD = '#c9992f';
  const limb = (d, w, col) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 6}" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const paw = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="${fur}" ${S}/><path d="M${x + 3} ${y - 6}l5 3M${x + 4} ${y}l6 1" ${S} stroke-width="2"/>`;
  const arms = {
    phone: { back: limb('M-22-244C-40-220-38-196-20-184', 17, suitD) + paw(-14, -182),
      front: limb('M20-242C46-222 48-232 34-268', 17, suit) + `<rect x="14" y="-304" width="13" height="40" rx="4" fill="#23232f" ${S} stroke-width="2.5" transform="rotate(12 20 -284)"/>` + paw(29, -276) },
    point: { back: limb('M-22-244C-46-232-48-206-30-188', 17, suitD) + paw(-24, -186),
      front: limb('M20-242C44-236 66-226 86-214', 17, suit) + paw(94, -210) + limb('M100-207L116-200', 5, fur) },
    gun: { back: limb('M-22-244C-52-254-62-282-54-304', 17, suitD) + paw(-52, -312),
      front: limb('M20-242C46-240 66-252 86-264', 17, suit) + `<g transform="translate(98 -272) rotate(-24)"><path d="M-6-12L42-12L42 0L10 0L6 18L-8 18Z" fill="#4a4d5c" ${S}/><path d="M12 0q8 10-3 9" fill="none" ${S} stroke-width="2.5"/></g>` + paw(94, -267) }
    ,idle: { back: limb('M-22-244C-38-222-36-196-34-172', 17, suitD) + paw(-34, -164),
      front: limb('M20-242C38-222 38-200 34-178', 17, suit) + paw(35, -168) },
    scream: { back: limb('M-22-244C-54-250-66-280-62-306', 17, suitD) + paw(-62, -314),
      front: limb('M20-242C54-248 78-274 88-300', 17, suit) + paw(92, -308) },
    rpg: { back: limb('M-22-244C-30-226-10-214 20-226', 17, suitD),
      front: `<g transform="translate(20 -262)"><path d="M-120-14L96-14L96 12L-120 12Z" fill="#4f6b3c" ${S}/><path d="M96-14L120-24L120 22L96 12Z" fill="#39502b" ${S}/><path d="M-120-14L-146-22C-172-12-172 10-146 20L-120 12Z" fill="#d8322f" ${S}/><path d="M-20 12L-24 36L-8 36L-6 12M44 12L42 34L56 34L58 12" fill="#39502b" ${S}/></g>` + limb('M20-242C34-222 48-218 62-228', 17, suit) + paw(68, -232) }
  }[c.pose];
  const eye = (x, r) => ({
    calm: `<ellipse cx="${x}" cy="-328" rx="${r}" ry="${r + 1}" fill="#fff" ${S} stroke-width="2.5"/><circle cx="${x + 2}" cy="-326" r="3.2" fill="${INK}"/>
      <path d="M${x - r - 1}-328A${r + 1} ${r + 2} 0 0 1 ${x + r + 1}-328Z" fill="#8d6bb5" ${S} stroke-width="2.5"/>`,
    sees: `<circle cx="${x}" cy="-328" r="${r + 3}" fill="#fff" ${S} stroke-width="2.5"/><circle cx="${x + 3}" cy="-324" r="2.6" fill="${INK}"/>`,
    rage: `<circle cx="${x}" cy="-328" r="${r + 2}" fill="#ffe9e0" ${S} stroke-width="2.5"/><circle cx="${x + (x > 20 ? -3 : 3)}" cy="-327" r="2.6" fill="#c3202f"/>`
  }[c.mood]);
  const brows = { calm: 'M4-343L17-345M26-345L38-342', sees: 'M2-350L16-353M27-353L40-349', rage: 'M1-346L18-336M27-336L41-345' }[c.mood];
  const mouth = c.mood === 'calm'
    ? `<path d="M24-297C38-291 52-292 62-299" fill="none" stroke="#c3224a" stroke-width="5" stroke-linecap="round"/>`
    : `<path d="M20-298C36-294 52-296 64-302C66-282 50-268 34-272C24-275 19-286 20-298Z" fill="#6d1730" ${S}/>
       <path d="M27-296l4 8 5-8ZM52-298l4 8 4-10Z" fill="#fff" ${S} stroke-width="1.5"/>
       <path d="M30-279C36-286 48-286 52-279C46-271 36-270 30-279Z" fill="#ff7d8f"/>`;
  const shoe = '<path d="M-10 0L-10-20C-2-24 6-22 8-16C14-8 24-8 26 0L6 0L-4-9L-5 0Z" fill="#1f1a2c" ' + S + ' stroke-width="2.5"/>';
  const L = (x, k, col) => `${limb(`M${x}-90L${x + k * 20} ${-15 - Math.max(0, k) * 7}`, 13, col)}<g transform="translate(${x + k * 20} ${-Math.max(0, k) * 7})">${shoe}</g>`;
  const lower = c.sit
    ? `${limb('M44-86L42-14', 13, '#c98d50')}<g transform="translate(42 0)">${shoe}</g>${limb('M56-86L60-14', 13, fur)}<g transform="translate(60 0)">${shoe}</g>
       <path d="M-36-112C-40-84-30-72-10-72L58-70C72-72 72-100 58-104L30-112Z" fill="${suitD}" ${S}/>`
    : `${L(-11, -c.step, '#c98d50')}${L(12, c.step, fur)}<path d="M-32-186C-38-150-30-110-${24 + Math.abs(c.step) * 5}-76L${26 + Math.abs(c.step) * 5}-76C32-110 38-150 32-186Z" fill="${suitD}" ${S}/>`;
  return `<g class="manager"><g transform="translate(0 ${c.sit ? 82 : 0})">
    ${arms.back}
    </g>${lower}<g transform="translate(0 ${c.sit ? 82 : 0})">
    <path d="M-28-254C-36-230-28-212-29-196C-33-186-36-180-37-172C-14-164 14-164 37-172C36-180 33-186 29-196C28-212 36-230 28-254C16-262-16-262-28-254Z" fill="${suit}" ${S}/>
    <path d="M-12-259L2-212L16-259Z" fill="#fff6e8" ${S} stroke-width="2.5"/>
    <path d="M-14-260L-20-240L-10-236L2-210L2-168M18-260L24-240L14-236L2-210" fill="none" ${S} stroke-width="2.5"/>
    <circle cx="8" cy="-196" r="3" fill="#ffd34d" ${S} stroke-width="2"/><circle cx="8" cy="-182" r="3" fill="#ffd34d" ${S} stroke-width="2"/>
    <path d="M-12-252L-18-222" stroke="#e9a72c" stroke-width="3"/>
    <rect x="-29" y="-224" width="22" height="26" rx="3" fill="#fff" ${S} stroke-width="2"/><rect x="-29" y="-224" width="22" height="8" fill="#f28c28"/><circle cx="-18" cy="-209" r="4" fill="${fur}"/>
    <path d="M2-374C-46-378-56-330-50-280C-46-262-30-258-14-264L18-280C34-312 34-364 2-374Z" fill="${hair}" ${S}/>
    <path d="M-42-318C-44-302-42-286-38-274M-30-314C-32-298-30-282-26-270" fill="none" stroke="${hairD}" stroke-width="3" stroke-linecap="round"/>
    <path d="M-10-280L-10-256C-2-248 10-248 16-256L16-280Z" fill="${fur}" ${S}/>
    <g>${[-9, -1, 7, 15].map((x, i) => `<circle cx="${x}" cy="${-256 + [0, 4, 4, 0][i]}" r="4.5" fill="#fff" ${S} stroke-width="1.8"/>`).join('')}</g>
    <path d="M-20-330C-20-362 40-366 42-332C42-326 44-322 48-320C66-320 76-312 73-303C68-292 50-288 38-286C20-268-20-276-20-330Z" fill="${fur}" ${S}/>
    <path d="M30-316C44-322 66-320 73-306C70-292 50-288 38-286C28-284 18-290 20-300C21-308 24-313 30-316Z" fill="${furL}"/>
    ${mouth}
    <path d="M62-322C72-324 82-318 78-310C75-304 66-304 62-310C59-315 58-320 62-322Z" fill="${INK}"/><ellipse cx="69" cy="-318" rx="4" ry="2" fill="#fff" opacity=".6"/>
    <g fill="${INK}"><circle cx="40" cy="-304" r="1.6"/><circle cx="47" cy="-301" r="1.6"/><circle cx="48" cy="-308" r="1.6"/></g>
    ${eye(11, 7)}${eye(32, 6.5)}
    <path d="${brows}" fill="none" ${S} stroke-width="4.5"/>
    <path d="M44-346C36-372 0-384-24-362C-30-352-30-344-28-338C-10-338 0-346 6-356C16-350 32-344 44-346Z" fill="${hair}" ${S}/>
    <path d="M-22-352C-44-352-52-326-46-300C-42-288-30-288-26-300C-22-316-14-330-12-344Z" fill="#9c6231" ${S}/>
    <circle cx="-34" cy="-293" r="4" fill="#ffd34d" ${S} stroke-width="2"/>
    ${arms.front}
    ${c.mood === 'rage' ? `<g transform="translate(-34 -386)" stroke="#d8322f" stroke-width="5" stroke-linecap="round" fill="none"><path d="M-9-3Q-3-3-3-9M3-9Q3-3 9-3M9 3Q3 3 3 9M-3 9Q-3 3-9 3"/></g>` : ''}
  </g></g>`;
}

const syrok = () => `<g><path d="M-44-14L-54-19L-54 19L-44 14M44-14L54-19L54 19L44 14" fill="#d9b45a" ${S} stroke-width="2"/>
  <rect x="-46" y="-18" width="92" height="36" rx="5" fill="#20345f" ${S} stroke-width="2.5"/><rect x="-42" y="-14" width="84" height="28" rx="3" fill="none" stroke="#d9b45a" stroke-width="1.2"/>
  <g text-anchor="middle" font-weight="700" fill="#f4dc9a" font-family="Georgia,serif"><text y="-2" font-size="10">Б.Ю.</text><text y="9" font-size="9.5">Александров</text></g></g>`;

const fridge = () => `<g>
  <rect x="-70" y="-8" width="16" height="8" fill="${INK}"/><rect x="54" y="-8" width="16" height="8" fill="${INK}"/>
  <rect x="-76" y="-356" width="152" height="348" rx="14" fill="#e9eef0" ${S}/>
  <path d="M58-350L70-350Q74-350 74-342L74-14L58-14Z" fill="#c6d2d6"/>
  <path d="M-76-236L76-236" ${S}/><path d="M-60-292L-60-252M-60-218L-60-150" ${S} stroke-width="7"/>
  <g transform="translate(8 -292) rotate(-4)"><rect x="-34" y="-28" width="68" height="46" fill="#fff3a6" ${S} stroke-width="2"/>
    <text text-anchor="middle" font-size="10" font-weight="700" fill="${INK}"><tspan x="0" y="-13">МОЙ ОБЕД!!!</tspan><tspan x="0" y="0">не трогать</tspan><tspan x="0" y="12">я всё вижу</tspan></text><circle cy="-28" r="5" fill="#d8322f" ${S} stroke-width="2"/></g>
  <g transform="translate(14 -160)"><path d="M0-30L22 10L-22 10Z" fill="#2f8a57" ${S} stroke-width="2"/><circle cy="-30" r="5" fill="#ffd34d" ${S} stroke-width="2"/></g></g>`;

const counter = (w = 200) => `<g><rect x="0" y="-168" width="${w}" height="160" fill="#c65f35" ${S}/><rect x="6" y="-8" width="${w}" height="8" fill="${INK}"/>
  <rect x="-8" y="-184" width="${w + 8}" height="18" rx="4" fill="#f1dfc3" ${S}/>
  <rect x="12" y="-154" width="78" height="134" rx="4" fill="#d97545" ${S} stroke-width="2.5"/><rect x="102" y="-154" width="78" height="134" rx="4" fill="#d97545" ${S} stroke-width="2.5"/>
  <path d="M78-100L78-76M114-100L114-76" ${S} stroke-width="5"/></g>`;

const table = () => `<g><path d="M-96-140L-104 0M96-140L104 0" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M-96-140L-104-2M96-140L104-2" stroke="#8f5a36" stroke-width="10" stroke-linecap="round"/>
  <rect x="-122" y="-156" width="244" height="18" rx="6" fill="#b97a48" ${S}/><path d="M-100-148L-30-148M10-146L80-146" stroke="#8f5a36" stroke-width="2.5" stroke-linecap="round"/></g>`;

const chair = () => `<g><path d="M-34-88L-38 0M34-88L38 0" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M-34-88L-38-1M34-88L38-1" stroke="#ddd3c4" stroke-width="7" stroke-linecap="round"/>
  <path d="M-34-92L-44-186" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M-34-92L-44-186" stroke="#ddd3c4" stroke-width="7" stroke-linecap="round"/>
  <path d="M-58-200C-40-206-32-200-32-190L-28-138C-30-130-44-128-50-134Z" fill="#f28c28" ${S}/><rect x="-46" y="-100" width="92" height="16" rx="8" fill="#f28c28" ${S}/></g>`;

const tree = () => `<g><path d="M-26 0L-32-44L32-44L26 0Z" fill="#7b2348" ${S}/><rect x="-7" y="-66" width="14" height="24" fill="#7a4a2b" ${S}/>
  <path d="M0-190L88-62C60-50 34-60 0-52C-34-60-60-50-88-62Z" fill="#23704a" ${S}/><path d="M0-250L70-132C46-120 24-130 0-122C-24-130-46-120-70-132Z" fill="#2c8557" ${S}/><path d="M0-306L50-202C34-192 16-200 0-194C-16-200-34-192-50-202Z" fill="#37996a" ${S}/>
  <path d="M-34-214C-10-196 20-200 44-216M-54-146C-20-122 26-126 60-150M-70-78C-20-56 34-62 76-82" fill="none" stroke="#ffd34d" stroke-width="4" stroke-linecap="round"/>
  ${[[-18, -226, '#d8322f'], [18, -240, '#5aa9e6'], [-34, -160, '#5aa9e6'], [12, -164, '#d8322f'], [40, -142, '#ffd34d'], [-50, -88, '#d8322f'], [-4, -92, '#ff9ecb'], [48, -90, '#5aa9e6']].map(([x, y, f]) => `<circle cx="${x}" cy="${y}" r="8.5" fill="${f}" ${S} stroke-width="2.5"/><circle cx="${x - 3}" cy="${y - 3}" r="2" fill="#fff" opacity=".8"/>`).join('')}
  <path d="M0-330L6-314L23-313L10-302L14-286L0-295L-14-286L-10-302L-23-313L-6-314Z" fill="#ffd34d" ${S}/></g>`;

const frame = (inner) => `<g><rect x="-62" y="-76" width="124" height="152" rx="4" fill="#d9a441" ${S}/><rect x="-50" y="-64" width="100" height="98" fill="#cfe3dc" ${S} stroke-width="2.5"/>${inner}
  <rect x="-52" y="42" width="104" height="24" rx="3" fill="#fff3d6" ${S} stroke-width="2"/><text y="58" text-anchor="middle" font-size="11" font-weight="800" fill="${INK}">СОТРУДНИК ГОДА</text></g>`;

function garland(x1, x2, y, n) {
  const w = (x2 - x1) / n, col = ['#ffd34d', '#d8322f', '#5aa9e6', '#6cc68a']; let d = `M${x1} ${y}`, b = '';
  for (let i = 0; i < n; i++) {
    d += `q${w / 2} 44 ${w} 0`;
    [.2, .5, .8].forEach((t, k) => { const x = x1 + w * (i + t), yy = y + 88 * t * (1 - t);
      b += `<circle cx="${x}" cy="${yy + 9}" r="15" fill="${col[(i * 3 + k) % 4]}" opacity=".22"/><ellipse cx="${x}" cy="${yy + 9}" rx="6" ry="9" fill="${col[(i * 3 + k) % 4]}" ${S} stroke-width="2"/>`; });
  }
  return `<path d="${d}" fill="none" stroke="#1f4d3a" stroke-width="4"/>${b}`;
}

function bubble(x, y, w, lines, tail = 30) {
  const h = lines.length * 23 + 24;
  return `<g transform="translate(${x} ${y})"><path d="M14 0H${w - 14}Q${w} 0 ${w} 14V${h - 14}Q${w} ${h} ${w - 14} ${h}H${tail + 26}L${tail + 22} ${h + 26}L${tail} ${h}H14Q0 ${h} 0 ${h - 14}V14Q0 0 14 0Z" fill="#fffdf6" ${S}/>
  ${lines.map((l, i) => `<text x="${w / 2}" y="${31 + i * 23}" text-anchor="middle" font-size="17" font-weight="600" fill="${INK}">${l}</text>`).join('')}</g>`;
}
