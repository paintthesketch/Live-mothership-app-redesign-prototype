import * as R from './rules.js?v=12';
import { THEMES } from './themes.js?v=12';
import { PORTRAITS } from './portraits.js?v=12';
import { ARMOR, WEAPONS, EQUIPMENT, SKILLS_BY_TIER } from './gear.js?v=12';

const $ = (s) => document.querySelector(s);
const screen = $('#screen'), bar = $('#bar'), sheet = $('#sheet');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// ---------- Saved state ----------
const KEY = 'mothership-companion-v1';
let data = { characters: [], activeId: null, themeId: 'S02', draft: null, step: 1 };
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (saved && Array.isArray(saved.characters)) data = { ...data, ...saved };
} catch {
  // Keep the unreadable copy instead of overwriting it.
  try { localStorage.setItem(KEY + '-unreadable', localStorage.getItem(KEY)); } catch {}
}
let warned = false;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
  catch {
    if (!warned) { warned = true; alert('This browser could not save. Changes will be lost when you close the page.'); }
    return false;
  }
}
if (data.draft) data.draft = { ...R.newDraft(), ...data.draft };
const active = () => data.characters.find((c) => c.id === data.activeId) ?? null;

// view: play | sheet | characters | theme | create | picker | done
const ui = { view: 'characters', roll: null, add: null, pickFor: null, doneId: null, popped: false };

// ---------- Theme ----------
function lum(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const theme = () => THEMES.find((t) => t.id === data.themeId) ?? THEMES[0];
const onFill = (t) => (contrast(t.onFillRaw, t.text) >= contrast(t.bg, t.text) ? t.onFillRaw : t.bg);
const labelOn = (fill) => [onFill(theme()), theme().text, theme().bg].sort((a, b) => contrast(b, fill) - contrast(a, fill))[0];
function applyTheme() {
  const t = theme();
  const vars = { bg: t.bg, s1: t.surface1, s2: t.surface2, divider: t.divider, text: t.text, positive: t.positive, caution: t.caution, critical: t.critical,
    onfill: onFill(t), df: `"${t.displayFamily}"`, bf: `"${t.bodyFamily}"`, dw: t.displayWeight, bw: t.bodyWeight, radius: t.cornerRadius + 'px',
    pill: t.pillRadius + 'px', case: t.uppercase ? 'uppercase' : 'none', track: t.letterSpacingEm + 'em', outline: t.outlineWidth + 'px' };
  for (const tone of ['positive', 'caution', 'critical']) vars['on-' + tone] = labelOn(t[tone]);
  for (const [k, v] of Object.entries(vars)) document.documentElement.style.setProperty('--' + k, v);
  document.documentElement.style.colorScheme = lum(t.text) > lum(t.bg) ? 'dark' : 'light';
}

// ---------- Pieces ----------
function portrait(ref, cls = '') {
  if (!ref) return `<div class="portrait placeholder ${cls}" aria-hidden="true">?</div>`;
  const src = ref.startsWith('data:image/') ? ref : `assets/portraits/${ref}.jpg`;
  return `<img class="portrait ${cls}" src="${esc(src)}" alt="" loading="lazy">`;
}
const btn = (act, label, cls = 'primary', extra = '') => `<button class="btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;
const check = (act, arg, label, checked, tag = '', cls = '') =>
  `<button class="check ${cls}" role="checkbox" aria-checked="${checked}" data-act="${act}" data-arg="${esc(arg)}" ${cls ? 'disabled' : ''}>
   <span class="box">${checked ? '✓' : ''}</span><span class="grow">${esc(label)}</span><em>${esc(tag)}</em></button>`;
const tile = (label, value, caption, cls = '') =>
  `<div class="tile"><span>${label}</span><div class="num ${cls}">${value ?? '—'}</div>${caption !== undefined ? `<span class="cap">${caption}</span>` : ''}</div>`;
const segments = (act, options, current) =>
  `<div class="segments">${options.map(([v, l]) => `<button data-act="${act}" data-arg="${v}" aria-pressed="${v === current}">${l}</button>`).join('')}</div>`;
const tabs = (act, options, current) =>
  `<div class="tabs" role="tablist">${options.map(([v, l]) => `<button role="tab" data-act="${act}" data-arg="${v}" aria-selected="${v === current}">${l}</button>`).join('')}</div>`;
const empty = (title) => `<div class="row"><h1 class="grow">${title}</h1>${closeButton()}</div><div class="card"><h2>No character yet</h2><p class="small">Create a character to start playing.</p>
  <div class="row">${btn('new', '+ Create character')}</div></div>`;

// ---------- Screens ----------
// The character page covers the tab bar. Play and Sheet share this top part, so the tabs stay put when switching.
const closeButton = () => '<button class="circle closex" data-act="close-character" aria-label="Close">×</button>';
const pageTabs = () => tabs('go', [['play', 'Play'], ['sheet', 'Sheet']], ui.view);
const hero = (c, picture, name) => `<div class="compact"><div class="crow">${portrait(c.portrait, 'p40')}<span class="display">${esc(c.name)}</span>${closeButton()}</div>${pageTabs()}</div>
  <div><div class="hero">${picture}${closeButton()}</div>
    <div style="margin-top:18px">${name}<p class="sub" style="padding:0 18px">${R.cap(c.characterClass)}</p></div></div>
  ${pageTabs()}`;
const panicNote = (stress) => `Panic check passes ${Math.max(0, 20 - stress) * 5}%`;
const vitalMax = (c, key) => ({ health: c.maxHealth, wounds: c.maxWounds, stress: R.MAX_STRESS })[key];
const vitalTone = (c, key, value) => (key === 'wounds' ? R.woundsTone(value, c.maxWounds) : R.ratioTone(value, vitalMax(c, key), key === 'stress'));
function vital(c, key, label) {
  const value = c[key], max = vitalMax(c, key), tone = vitalTone(c, key, value), pct = Math.min(100, (value / max) * 100);
  // Two copies of the text: one for the empty part of the bar, one clipped to the fill in a color that reads on it.
  return `<div class="vital" data-key="${key}"><div class="track"><output class="bubble" hidden></output>
   <div class="meter ${tone}" data-drag="${key}" style="--pct:${pct}%">
   <div class="slider" role="slider" tabindex="0" data-nudge="${key}" aria-label="${label}" aria-valuemin="${key === 'stress' ? R.MIN_STRESS : 0}" aria-valuemax="${max}" aria-valuenow="${value}"></div>
   <div class="fill ${tone}"></div>
   <div class="inbar"><span class="name">${label}</span><input class="num vnum ${tone}" inputmode="numeric" maxlength="2" value="${value}" data-vital="${key}" enterkeyhint="done" aria-label="${label}, type a value"><span class="max">/ ${max}</span></div>
   <div class="inbar over" aria-hidden="true"><span class="name">${label}</span><span class="num vnum">${value}</span><span class="max">/ ${max}</span></div></div></div>
   ${key === 'stress' ? `<p class="small note" style="margin-top:6px">${panicNote(value)}</p>` : ''}</div>`;
}
/** Redraws one bar without rebuilding the screen. */
function paintVital(key, value) {
  const el = $(`.vital[data-key="${key}"]`);
  if (!el) return;
  const c = active(), max = vitalMax(c, key), tone = vitalTone(c, key, value);
  const input = el.querySelector('input');
  input.value = value;
  input.className = `num vnum ${tone}`;
  el.querySelector('.fill').className = `fill ${tone}`;
  const meter = el.querySelector('.meter');
  meter.className = `meter ${tone}`;
  meter.style.setProperty('--pct', Math.min(100, (value / max) * 100) + '%');
  el.querySelector('.over .num').textContent = value;
  el.querySelector('.slider').setAttribute('aria-valuenow', value);
  const note = el.querySelector('.note');
  if (note) note.textContent = panicNote(value);
}
const clampVital = (key, value) => { const copy = { ...active() }; R.setVital(copy, key, value); return copy[key]; };

// ---------- Dragging a bar ----------
// The drag is relative: the value moves with the finger, so touching a bar never makes it jump.
let drag = null;
document.addEventListener('pointerdown', (e) => {
  const meter = e.target.closest('[data-drag]');
  if (!meter || !active() || drag || e.button > 0) return;
  // While a number is being typed, touches on it belong to the text field.
  if (e.target.matches('input') && document.activeElement === e.target) return;
  if (document.activeElement?.matches('[data-vital]')) document.activeElement.blur();
  const key = meter.dataset.drag;
  drag = { meter, key, id: e.pointerId, x: e.clientX, from: active()[key], to: active()[key], moved: false };
});
document.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  if (!drag.moved && Math.abs(dx) < 6) return;
  if (!drag.moved) {
    // Capture only once it is a drag, so a plain tap on the number still opens the keyboard.
    drag.meter.setPointerCapture?.(drag.id);
    // A mouse focuses the field on press: drop that focus without changing the value.
    if (document.activeElement?.matches('[data-vital]')) { document.activeElement.blur(); paintVital(drag.key, drag.from); }
    drag.moved = true;
  }
  const width = drag.meter.clientWidth;
  drag.to = clampVital(drag.key, drag.from + Math.round((dx / width) * vitalMax(active(), drag.key)));
  paintVital(drag.key, drag.to);
  const change = drag.to - drag.from;
  const bubble = drag.meter.parentElement.querySelector('.bubble');
  bubble.hidden = false;
  bubble.textContent = change > 0 ? `+${change}` : change < 0 ? `−${-change}` : '±0';
  const box = drag.meter.getBoundingClientRect();
  bubble.style.left = Math.min(Math.max(e.clientX - box.left, 32), box.width - 32) + 'px';
});
function endDrag(e, keep) {
  if (!drag || e.pointerId !== drag.id) return;
  const { meter, key, from, to, moved } = drag;
  drag = null;
  meter.parentElement.querySelector('.bubble').hidden = true;
  if (!moved) return;
  if (keep) commitVital(key, to);
  paintVital(key, keep ? to : from);
}
document.addEventListener('pointerup', (e) => endDrag(e, true));
// The browser cancels the pointer when the page starts scrolling instead.
document.addEventListener('pointercancel', (e) => endDrag(e, false));
document.addEventListener('keydown', (e) => {
  const key = e.target.dataset?.nudge;
  const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
  if (!key || !by) return;
  e.preventDefault();
  commitVital(key, active()[key] + by); paintVital(key, active()[key]);
});

const actRow = (arg, name, value) =>
  `<button class="act" data-act="open-roll" data-arg="${esc(arg)}"><span class="name">${esc(name)}</span><span class="val">${value}</span><span class="go">Roll</span></button>`;

// Shrink long names so they stay on one line.
const nameSize = (name) => Math.max(20, Math.min(34, Math.floor(560 / Math.max(name.length, 1))));

const screens = {
  play() {
    const c = active();
    if (!c) return empty('Play');
    const weapons = R.weaponsOf(c);
    return `${hero(c, portrait(c.portrait), `<h1 style="padding:0 18px">${esc(c.name)}</h1>`)}
    <div class="stack" style="gap:20px">
      ${vital(c, 'health', 'Health')}
      ${vital(c, 'wounds', 'Wounds')}
      ${vital(c, 'stress', 'Stress')}
    </div>
    <button class="panic" data-act="panic">PANIC</button>
    ${pendingButton(c)}
    <div class="stack"><div class="label">Stat checks</div>${R.STATS.map((s) => actRow('stat:' + s, R.cap(s), c.stats[s])).join('')}</div>
    <div class="stack"><div class="label">Saves</div>${R.SAVES.map((s) => actRow('save:' + s, R.cap(s), c.saves[s])).join('')}${actRow('panic', 'Panic', 'd20')}</div>
    <div class="stack"><div class="label">Attack</div>${weapons.map((w) => actRow('attack:' + w.name, w.name, w.dice)).join('')}</div>`;
  },

  sheet() {
    const c = active();
    if (!c) return empty('Sheet');
    const edit = (key, label, max, tone = '', value = c[key]) =>
      `<label class="tile"><span>${label}</span><input class="num ${tone}" inputmode="numeric" maxlength="${key === 'credits' ? 6 : 2}" value="${value}" data-vital="${key}" enterkeyhint="done">${max !== null ? `<span class="cap">of ${max}</span>` : ''}</label>`;
    return `${hero(c, `<button data-act="pick" data-arg="character" aria-label="Change portrait" style="display:block;width:100%">${portrait(c.portrait)}</button>`,
      `<input class="nameedit display" data-name value="${esc(c.name)}" style="font-size:${nameSize(c.name)}px" maxlength="40" aria-label="Character name" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done">`)}
    <div class="stack"><div class="grid g3">
      ${edit('health', 'Health', c.maxHealth, R.ratioTone(c.health, c.maxHealth))}
      ${edit('wounds', 'Wounds', c.maxWounds, R.woundsTone(c.wounds, c.maxWounds))}
      ${edit('stress', 'Stress', R.MAX_STRESS, R.ratioTone(c.stress, R.MAX_STRESS, true))}</div>
      <p class="small center">Tap a value to type a new one</p></div>
    ${woundList(c)}
    ${effectsList(c)}
    <div class="stack"><div class="label">Stats</div><div class="grid g2">${R.STATS.map((s) => tile(R.cap(s), c.stats[s])).join('')}</div></div>
    <div class="stack"><div class="label">Saves</div><div class="grid g3">${R.SAVES.map((s) => tile(R.cap(s), c.saves[s])).join('')}</div></div>
    <div class="stack"><div class="label">Skills</div>${c.skills.map((s) => `<div class="check"><span class="grow">${esc(s.name)}</span><em>${R.effectsOn(c).lost.has(s.name) ? 'Bonus lost' : `${R.TIER[s.bonus]} +${s.bonus}`}</em></div>`).join('')}<div class="row">${btn('add-skills', 'Add or remove skills', 'secondary wide', 'data-arg="character"')}</div></div>
    <div class="stack"><div class="label">Loadout</div>
      ${c.gear.map((g, i) => { const item = R.parseGear(g); return `<div class="item"><span class="grow">${esc(item.name)}</span><span class="detail">${item.detail}</span>
        <button class="circle" data-act="remove-gear" data-arg="${i}" aria-label="Remove ${esc(item.name)}">×</button></div>`; }).join('') || '<p class="small" style="padding-left:4px">Nothing yet.</p>'}
      <div class="row">${btn('add-gear', 'Add gear', 'secondary wide', 'data-arg="character"')}</div>
      <form class="row" data-form="gear"><input class="field" name="item" placeholder="Custom item" maxlength="60" autocomplete="off"><button class="chip">Add</button></form>
      ${c.trinket ? `<p class="small">Trinket: ${esc(c.trinket)} · Patch: ${esc(c.patch)}</p>` : ''}</div>
    <div class="stack"><div class="label">Resolve and credits</div><div class="grid g2">${edit('resolve', 'Resolve', null)}${edit('credits', 'Credits', null)}</div></div>
    <div class="stack"><div class="label">Limits</div><div class="grid g2">${edit('minStress', 'Min stress', null, '', R.minStress(c))}${edit('maxWounds', 'Max wounds', null)}</div></div>`;
  },

  characters() {
    return `<h1>Characters</h1>
    <div class="stack">${data.characters.map((c) => `<div class="card"><button class="row open" data-act="open" data-arg="${c.id}" aria-label="Open ${esc(c.name)}">${portrait(c.portrait, 'p64')}<span class="grow"><span class="h2 display">${esc(c.name)}</span>
      <span class="small">${R.cap(c.characterClass)}</span><span class="small">Health ${c.health}/${c.maxHealth} · Wounds ${c.wounds}/${c.maxWounds} · Stress ${c.stress}</span></span></button>
      <div class="row"><div class="grow"></div><button class="chip" data-act="delete" data-arg="${c.id}">Delete</button></div></div>`).join('') || '<p class="small">No characters yet.</p>'}</div>
    <div class="row">${btn('new', '+ New character')}</div>`;
  },

  theme() {
    return `<div><h1 style="font-size:40px">Theme</h1><p class="sub">Pick a look for the whole app. Your choice follows you to every screen.</p></div>
    <div class="grid g2" style="gap:12px">${THEMES.map((t) => `<button class="theme" data-act="theme" data-arg="${t.id}" aria-pressed="${t.id === data.themeId}"
      style="background:${t.bg};color:${t.text};border:${t.id === data.themeId ? `3px solid ${theme().text}` : `1px solid ${t.divider}`}">
      <span><span style="display:block;font:${t.displayWeight} 19px '${t.displayFamily}'">${esc(t.name)}${t.id === data.themeId ? ' ✓' : ''}</span>
      <span style="font:${t.bodyWeight} 12px '${t.bodyFamily}';opacity:.7">${esc(t.displayFamily)}</span></span>
      <span class="swatches">${[t.surface1, t.surface2, t.positive, t.critical].map((x) => `<i style="background:${x}"></i>`).join('')}</span></button>`).join('')}</div>`;
  },

  create() {
    const d = data.draft, step = data.step;
    const head = `<div><div class="row" style="margin-bottom:12px"><button class="circle" data-act="back" aria-label="Back">‹</button><span class="grow small">New character</span><button class="ghost" style="width:auto" data-act="cancel">Cancel</button></div>
      <div class="steps">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>
      <p class="small">Step ${step} of 5 · ${['Roll', 'Class', 'Skills', 'Gear', 'Finish'][step - 1]}</p></div>`;
    return head + steps[step - 1](d);
  },

  picker() {
    const section = (title, dune) => `<div class="stack"><div class="label">${title}</div><div class="library">${PORTRAITS.filter((p) => p.dune === dune)
      .map((p) => `<button data-act="choose-portrait" data-arg="${p.id}" aria-label="${esc(p.label)}">${portrait(p.id)}</button>`).join('')}</div></div>`;
    return `<div class="row"><button class="circle" data-act="close-picker" aria-label="Back">‹</button><span class="small">Choose portrait</span></div>
    <div><h1>Pick a face</h1><p class="sub">Choose a crew portrait or add your own.</p></div>
    <label class="card"><h2>Upload an image</h2><span class="small">Photo Library, Take Photo or Choose File</span><input type="file" accept="image/*" data-upload></label>
    ${section('Retro crew', false)}`;
  },

  done() {
    const c = data.characters.find((x) => x.id === ui.doneId);
    return `<div class="stack center" style="margin-top:40px"><p class="label">Ready to play</p><div style="width:220px">${portrait(c.portrait)}</div>
    <h1>${esc(c.name)}</h1><p class="small">${R.cap(c.characterClass)}</p></div>
    <div class="row">${btn('new', 'Create another', 'secondary')}${btn('go', 'Done', 'primary', 'data-arg="play"')}</div>`;
  },
};

const numbers = (d) => {
  const pop = ui.popped ? 'pop' : '';
  const delta = (n) => (n ? `<b class="${n > 0 ? 'positive' : 'critical'}">${n > 0 ? '+' : '−'}${Math.abs(n)}</b>` : '');
  return { pop, delta };
};

const steps = [
  (d) => {
    const { pop } = numbers(d);
    const raw = (pair, add) => (pair ? `${pair[0]} + ${pair[1]} + ${add}` : '');
    return `<div><h1 style="font-size:30px">Roll your numbers</h1><p class="sub">Stats, saves and health in one go. Stats are 2d10 + 25, saves are 2d10 + 10, health is 1d10 + 10.</p></div>
    <div class="stack"><div class="label">Stats</div><div class="grid g4 ${pop}">${R.STATS.map((s) => tile(R.cap(s), d.statDice ? d.statDice[s][0] + d.statDice[s][1] + 25 : null, raw(d.statDice?.[s], 25))).join('')}</div></div>
    <div class="stack"><div class="label">Saves</div><div class="grid g3 ${pop}">${R.SAVES.map((s) => tile(R.cap(s), d.saveDice ? d.saveDice[s][0] + d.saveDice[s][1] + 10 : null, raw(d.saveDice?.[s], 10))).join('')}</div></div>
    <div class="stack"><div class="label">Starting condition</div><div class="grid g3 ${pop}">
      ${tile('Health', d.healthDie ? `${R.maxHealth(d)} / ${R.maxHealth(d)}` : null, d.healthDie ? `${d.healthDie} + 10` : '')}
      ${tile('Wounds', `0 / ${R.maxWounds(d)}`, 'starts at 0')}${tile('Stress', '2 / 20', 'minimum 2')}</div></div>`;
  },
  (d) => {
    const { delta } = numbers(d);
    const flex = d.characterClass ? R.CLASSES[d.characterClass].flex : 0;
    return `<div><h1 style="font-size:30px">Choose a class</h1><p class="sub">Your class adjusts your numbers, sets how you handle Stress, and decides your starting skills.</p></div>
    <div class="stack">${Object.entries(R.CLASSES).map(([name, k]) => `<button class="card ${d.characterClass === name ? 'selected' : ''}" data-act="class" data-arg="${name}" aria-pressed="${d.characterClass === name}">
      <h2>${R.cap(name)}${d.characterClass === name ? ' ✓' : ''}</h2><span class="small">${k.trauma}</span><span class="tags">${k.tags.map((t) => `<span>${t}</span>`).join('')}</span></button>`).join('')}</div>
    ${flex ? `<div class="card"><h2 style="font-size:18px">Which stat ${flex < 0 ? 'takes the −10' : 'gets the +5'}?</h2>${segments('flex', R.STATS.map((s, i) => [s, ['STR', 'SPD', 'INT', 'CMB'][i]]), d.flexStat)}</div>` : ''}
    <div class="stack"><div class="label">Your numbers</div>
      <div class="grid g4">${R.STATS.map((s) => tile(R.cap(s), R.finalStat(d, s), delta(R.statModifier(d, s)))).join('')}</div>
      <div class="grid g3">${R.SAVES.map((s) => tile(R.cap(s), R.finalSave(d, s), delta(R.saveModifier(d, s)))).join('')}</div>
      <div class="card"><span>Health ${R.maxHealth(d)} / ${R.maxHealth(d)} · Wounds 0 / ${R.maxWounds(d)} · Stress 2 / 20</span></div></div>`;
  },
  (d) => `<div><h1 style="font-size:30px">Pick your skills</h1><p class="sub">Pick as many as you like, at any level. Your class skills start ticked.</p></div>
    <p class="small">${d.skills.length} chosen</p>
    ${Object.entries(SKILLS_BY_TIER).map(([bonus, names]) => `<div><div class="label">${R.TIER[bonus]} · +${bonus}</div>${names.map((n) => check('skill', n, n, d.skills.includes(n), '+' + bonus)).join('')}</div>`).join('')}`,
  (d) => {
    const loadout = d.gearMode === 'loadout', total = R.credits(d), pair = loadout ? d.kitDice : d.buyDice;
    const money = `<div class="card"><span class="small">Starting credits 2d10 × ${loadout ? 10 : 100}${pair ? ` · ${pair[0]} + ${pair[1]}` : ''}</span><h2>${total === null ? '—' : total + ' cr'}</h2></div>`;
    const kit = `<div class="card ${ui.popped ? 'pop' : ''}"><div class="row"><h2 class="grow">Starting loadout</h2>${d.loadoutRoll ? `<span class="pill">d10 · ${R.two(d.loadoutRoll - 1)}</span>` : ''}</div>
      ${d.loadoutRoll ? R.loadoutItems(d).map((g) => { const i = R.parseGear(g); return `<div class="row"><span class="grow">${esc(i.name)}</span><span class="small">${i.detail.startsWith('Armor') ? i.detail.replace('Armor', 'AP') : ''}</span></div>`; }).join('') : '<span class="small">Not rolled yet.</span>'}</div>
      <div class="grid g2"><div class="card"><span class="small">Trinket</span><span>${esc(d.trinket ?? '—')}</span></div><div class="card"><span class="small">Patch</span><span>${esc(d.patch ?? '—')}</span></div></div>`;
    const buy = `<div class="card"><h2>Buy your own gear</h2><span class="small">Skip the loadout and roll 2d10 × 100 credits instead. You shop for gear from the Sheet after you finish.</span></div>`;
    return `<div><h1 style="font-size:30px">Gear up</h1><p class="sub">Roll a starting loadout with a trinket and a patch, or take credits and shop later.</p></div>
    ${tabs('gear-mode', [['loadout', 'Starting loadout'], ['buy', 'Buy gear']], d.gearMode)}${loadout ? kit : buy}${money}
    <div class="stack"><div class="label">Testing: extra gear</div>
      ${d.extraGear.map((g, i) => `<div class="item"><span class="grow">${esc(R.parseGear(g).name)}</span><button class="circle" data-act="remove-extra" data-arg="${i}" aria-label="Remove ${esc(g)}">×</button></div>`).join('')}
      <div class="row">${btn('add-gear', 'Add any gear', 'secondary wide', 'data-arg="draft"')}</div></div>`;
  },
  (d) => {
    const used = [...new Set([d.portrait, ...data.characters.map((c) => c.portrait)].filter(Boolean))];
    return `<div><h1 style="font-size:30px">Who are you?</h1><p class="sub">Give your character a name and a face. You can change both later.</p></div>
    <div class="stack"><div class="label">Portrait</div><div class="carousel"><button class="add" data-act="pick" data-arg="draft" aria-label="Choose a portrait">+</button>
      ${used.map((p, i) => `<button class="pick" data-act="draft-portrait" data-arg="${i}" aria-label="Portrait ${i + 1}" aria-pressed="${p === d.portrait}">${portrait(p)}</button>`).join('')}</div></div>
    <div class="stack"><label class="label" for="name">Name</label><input id="name" class="field" placeholder="Character name" maxlength="40" value="${esc(d.name)}" autocomplete="off" enterkeyhint="done"></div>
    <div class="card"><h2 id="summary-name">${esc(d.name.trim() || 'Unnamed')} · ${R.cap(d.characterClass)}</h2><span class="small">${summary(d)}</span></div>`;
  },
];
const summary = (d) => ['Health ' + R.maxHealth(d), 'Wounds 0/' + R.maxWounds(d), 'Stress 2',
  !R.gearRolled(d) ? 'Custom gear' : d.gearMode === 'loadout' ? 'Loadout ' + R.two(d.loadoutRoll - 1) : 'Buying own gear', (R.credits(d) ?? 0) + ' cr'].join(' · ');

function actionBar() {
  const d = data.draft, step = data.step, ok = R.canAdvance(d, step);
  const next = (label) => btn('next', label, 'primary', ok ? '' : 'disabled');
  let ghost = '', row = '';
  if (step === 1) { if (!d.healthDie) row = btn('roll-stats', 'Roll all'); else { ghost = btn('roll-stats', 'Reroll all', 'ghost'); row = next('Next · Choose class'); } }
  if (step === 2) row = next('Next · Skills');
  if (step === 3) row = next('Next · Gear');
  if (step === 4) {
    const loadout = d.gearMode === 'loadout';
    if (!R.gearRolled(d)) row = btn('roll-gear', loadout ? 'Roll loadout' : 'Roll credits', R.gearDone(d) ? 'secondary' : 'primary') + (R.gearDone(d) ? next('Next · Finish') : '');
    else { ghost = btn('roll-gear', 'Reroll', 'ghost'); row = next('Next · Finish'); }
  }
  if (step === 5) row = btn('randomize', 'Randomize', 'secondary') + btn('create', 'Create character', 'primary', ok ? '' : 'disabled');
  return `<div class="actionbar"><div>${ghost}<div class="row">${row}</div></div></div>`;
}

const ICONS = { characters: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M6 16c.5-3 5.500-3 6 0M15 9h3M15 13h3"/>', play: '<path d="M7 5l12 7-12 7z"/>', sheet: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M6 16h6M15 9h3M15 13h3"/>',
  theme: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/>' };
const tabBar = () => {
  const current = ui.view;
  return `<nav class="tabbar">${['characters', 'theme'].map((t) => `<button data-act="go" data-arg="${t}" ${current === t ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[t]}</svg>${R.cap(t)}</button>`).join('')}</nav>`;
};

let lastPage = '';
function render() {
  if (ui.view === 'create' && !data.draft) ui.view = 'characters';
  const page = ui.view + (ui.view === 'create' ? data.step : '');
  const y = window.scrollY;
  const x = $('.carousel')?.scrollLeft ?? 0;
  const flow = ui.view === 'create' || ui.view === 'picker' || ui.view === 'done';
  screen.className = ui.view === 'create' ? 'flow' : '';
  screen.innerHTML = screens[ui.view]();
  bar.innerHTML = ui.view === 'create' ? actionBar() : flow ? '' : ui.view === 'play' || ui.view === 'sheet' ? '' : tabBar();
  window.scrollTo(0, page === lastPage || ['play sheet', 'sheet play'].includes(`${lastPage} ${page}`) ? y : 0);
  if ($('.carousel')) $('.carousel').scrollLeft = x;
  lastPage = page;
  ui.popped = false;
  onScroll();
}

// ---------- Panic ----------
const skillChoice = (c, e) => (!e.needsSkill ? '' : c.skills.length
  ? `<div class="stack"><div class="label">Choose the skill to lose</div><div class="row wrap">${c.skills.map((k) => `<button class="chip" data-act="lose-skill" data-arg="${esc(e.id + ':' + k.name)}">${esc(k.name)}</button>`).join('')}</div></div>`
  : '<p class="small">No skills to lose.</p>');
const effectBody = (c, e) => `<p>${esc(e.text)}</p>${e.changes ? `<p class="small">${esc(e.changes)}</p>` : ''}
  ${e.lostSkill ? `<p class="small">Lost: ${esc(e.lostSkill)} bonus</p>` : ''}${skillChoice(c, e)}`;
function effectsList(c) {
  if (!c.effects?.length) return '';
  return `<div class="stack"><div class="label">Panic effects</div>${c.effects.map((e) => `<div class="card"><div class="row"><h2 class="grow">${esc(e.name)}</h2>
    <button class="circle" data-act="remove-effect" data-arg="${e.id}" aria-label="Remove ${esc(e.name)}">×</button></div>${effectBody(c, e)}</div>`).join('')}</div>`;
}
function renderPanic() {
  const c = active(), p = ui.panic;
  // Read the effects back from the character so a chosen skill shows up.
  const effects = p.effects.map((e) => c.effects.find((x) => x.id === e.id)).filter(Boolean);
  const top = sheet.scrollTop;
  sheet.innerHTML = `<div class="stack" style="gap:16px">
    <div class="result pop" aria-live="assertive"><span class="num ${p.held ? 'positive' : 'critical'}">${p.die}</span>
      <div class="verdict display ${p.held ? 'positive' : 'critical'}">${p.held ? 'Held it together' : 'Panic'}</div>
      <div class="small">${p.held ? 'Beat' : 'Did not beat'} Stress ${p.stress}${p.mode ? ` · ${p.mode > 0 ? 'advantage' : 'disadvantage'}` : ''}</div></div>
    ${effects.map((e) => `<div class="card inset"><h2>${esc(e.name)}</h2>${effectBody(c, e)}</div>`).join('')}
    ${effects.length ? '<p class="small center">Saved to your character sheet</p>' : ''}
    <button class="btn primary" data-act="close-roll">OK</button></div>`;
  sheet.scrollTop = top;
}
function doPanic(mode) {
  const c = active();
  ui.roll = null;
  ui.panic = R.panicCheck(c, mode);
  save(); render(); renderPanic();
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  navigator.vibrate?.(ui.panic.held ? 15 : [60, 40, 120]);
}

// ---------- Wounds ----------
/** Every change to a vital goes through here, so each added wound gets rolled. */
function commitVital(key, value) {
  const c = active(), before = c.wounds;
  R.setVital(c, key, value);
  const added = key === 'wounds' ? c.wounds - before : 0;
  if (added > 0) c.pendingWounds = (c.pendingWounds ?? 0) + added;
  // Wounds taken back before being rolled no longer need a roll.
  if (added < 0) c.pendingWounds = Math.max(0, (c.pendingWounds ?? 0) + added);
  save();
  // Wait for the tap that ended the edit to finish before covering the screen.
  if (added > 0) setTimeout(() => openWound(), 60);
}
const pendingButton = (c) => (c.pendingWounds ? `<button class="btn secondary" data-act="open-wound">Roll wound${c.pendingWounds > 1 ? `s (${c.pendingWounds})` : ''}</button>` : '');
const woundCard = (x, remove = false) => `<div class="card ${remove ? '' : 'inset'}"><div class="row"><h2 class="grow">${x.severity}</h2>
  ${remove ? `<button class="circle" data-act="remove-wound" data-arg="${x.id}" aria-label="Remove wound">×</button>` : ''}</div>
  <p>${esc(R.woundRow(x).text)}</p><p class="small">${R.WOUND_TYPES[x.type].label} · rolled ${x.roll}${x.changes ? ` · ${esc(x.changes)}` : ''}</p></div>`;
function woundList(c) {
  if (!c.woundLog?.length && !c.pendingWounds) return '';
  const blood = R.bleeding(c);
  return `<div class="stack"><div class="label">Wounds${blood ? `<span>Bleeding ${blood}</span>` : ''}</div>${(c.woundLog ?? []).map((x) => woundCard(x, true)).join('')}${pendingButton(c)}</div>`;
}
function renderWound() {
  const c = active(), x = ui.wound.result;
  const body = x
    ? `<div class="result pop" aria-live="assertive"><span class="num critical">${x.roll}</span><div class="verdict display critical">Wound</div><div class="small">${R.WOUND_TYPES[x.type].label}</div></div>
      ${woundCard(x)}<p class="small center">Saved to your character sheet</p>
      <button class="btn primary" data-act="${c.pendingWounds ? 'open-wound' : 'close-roll'}">${c.pendingWounds ? 'Next wound' : 'OK'}</button>`
    : `<div class="row"><div class="grow"><h2 style="font-size:26px">Wound</h2><p class="small">What caused it?${c.pendingWounds > 1 ? ` ${c.pendingWounds} to roll.` : ''}</p></div>
      <button class="circle" data-act="close-roll" aria-label="Close">×</button></div>
      ${Object.entries(R.WOUND_TYPES).map(([k, t]) => `<button class="card inset" data-act="roll-wound" data-arg="${k}" style="gap:2px"><strong>${t.label}</strong><span class="small">${t.hint}</span></button>`).join('')}
      <button class="btn secondary" data-act="undo-wound">Undo this wound</button>`;
  sheet.innerHTML = `<div class="stack" style="gap:${x ? 16 : 10}px">${body}</div>`;
}
function openWound() {
  if (!active()?.pendingWounds) return;
  ui.roll = null; ui.panic = null; ui.add = null; ui.wound = { result: null };
  render(); renderWound();
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}

// The small portrait and name stick to the top once the big name has scrolled out of view.
function onScroll() {
  const bar = $('.compact'), name = $('#screen h1, #screen .nameedit');
  if (bar && name) bar.classList.toggle('show', name.getBoundingClientRect().bottom <= 0);
}
window.addEventListener('scroll', onScroll, { passive: true });

// ---------- Roll sheet ----------
function kindFrom(arg, c) {
  const [type, key] = arg.split(':');
  if (type === 'panic') return { type };
  if (type === 'attack') return { type, weapon: R.weaponsOf(c).find((w) => w.name === key) };
  return { type, key };
}
function renderSheet() {
  const c = active(), s = ui.roll;
  const damage = s.hit, panic = s.kind.type === 'panic';
  const mode = R.modeFor(damage ? { type: 'damage' } : s.kind, c, s.adv, s.dis);
  const fx = R.effectsOn(c);
  const hurt = (c.woundLog ?? []).filter((x) => { const r = R.woundRow(x); return r.dis || (s.kind.type === 'stat' && r.disStat === s.kind.key); }).map((x) => x.severity);
  const from = c.effects?.filter((e) => { const p = R.PANIC[e.roll - 1]; return p.adv || p.dis || (damage && p.damageAdv) || (panic && p.panicDis) || (!damage && !panic && (p.doomed || e.lostSkill)); }).map((e) => e.name) ?? [];
  const chance = damage ? null : R.chanceFor(s.kind, c, s.skills, mode);
  const tone = chance === null ? null : chance > 2 / 3 ? 'positive' : chance > 1 / 3 ? 'caution' : 'critical';
  const fill = theme()[tone ?? 'text'];
  const target = damage ? null : R.targetFor(s.kind, c, s.skills);
  const hint = damage ? `Hit! Roll ${s.kind.weapon.dice}` : panic ? `Beat Stress ${c.stress} on d20` : `Roll under ${target}`;
  const top = sheet.scrollTop;
  sheet.innerHTML = `<div class="stack" style="gap:16px">
    <div class="row"><div class="grow"><h2 style="font-size:26px">${esc(R.rollTitle(s.kind))}</h2><p class="small">${hint}</p></div><button class="circle" data-act="close-roll" aria-label="Close">×</button></div>
    ${!damage && !panic && c.skills.length ? `<div><div class="label">Skills</div>${c.skills.map((k) => check('roll-skill', k.name, k.name, s.skills.has(k.name), fx.lost.has(k.name) ? 'Bonus lost' : '+' + k.bonus)).join('')}</div>` : ''}
    ${!damage ? `<div><div class="label">Other effects</div>${check('roll-mode', 'adv', 'Advantage', s.adv)}${check('roll-mode', 'dis', 'Disadvantage', s.dis)}</div>` : ''}
    ${from.length || hurt.length ? `<p class="small">Applied: ${esc([...new Set([...from, ...hurt])].join(', '))}</p>` : ''}
    <div aria-live="polite">${s.result ? `<div class="result ${s.fresh ? 'pop' : ''}"><span class="num ${s.result.tone}">${s.result.die}</span><div class="verdict display ${s.result.tone}">${s.result.verdict}</div><div class="small">${s.result.detail}</div></div>` : ''}</div>
    <button class="rollbtn" data-act="do-roll" style="background:${fill};color:${labelOn(fill)}"><span>${damage ? 'Roll damage' : 'Roll'}</span><span>${damage ? s.kind.weapon.dice : Math.round(chance * 100) + '%'}</span></button></div>`;
  sheet.scrollTop = top;
  s.fresh = false;
}
function doRoll() {
  const c = active(), s = ui.roll;
  if (s.kind.type === 'panic') return doPanic(R.modeFor(s.kind, c, s.adv, s.dis));
  if (s.hit) { s.result = R.damage(s.kind.weapon, undefined, R.modeFor({ type: 'damage' }, c, s.adv, s.dis)); s.hit = false; }
  else {
    s.result = R.perform(s.kind, c, s.skills, R.modeFor(s.kind, c, s.adv, s.dis));
    s.hit = s.result.unlocksDamage;
    if (s.result.stressGain) { R.setVital(c, 'stress', c.stress + s.result.stressGain); save(); render(); }
  }
  s.fresh = true;
  navigator.vibrate?.(15);
  renderSheet();
  sheet.scrollTop = sheet.scrollHeight;
}
// ---------- Add gear and skills (any item, any level, no limits) ----------
const GEAR_TABS = [['weapons', 'Weapons'], ['armor', 'Armor'], ['equipment', 'Gear'], ['trinkets', 'Trinkets'], ['patches', 'Patches']];
const catalog = {
  weapons: () => WEAPONS.map((w) => [w.name, w.name, `${R.diceText(w)} · ${w.range} · ${w.cost}`]),
  armor: () => ARMOR.map(([n, ap, cost]) => [`${n} (AP ${ap})`, n, `AP ${ap} · ${cost}`]),
  equipment: () => EQUIPMENT.map(([n, cost]) => [n, n, cost]),
  trinkets: () => R.TRINKETS.map((n, i) => [n, n, R.two(i)]),
  patches: () => R.PATCHES.map((n, i) => [`Patch: ${n}`, n, R.two(i)]),
};
const addTarget = () => active();
const gearList = () => (ui.add.target === 'draft' ? data.draft.extraGear : active().gear);
function addRows() {
  const q = ui.add.query.trim().toLowerCase();
  const match = (label) => label.toLowerCase().includes(q);
  if (ui.add.kind === 'gear') {
    const owned = gearList();
    return catalog[ui.add.tab]().filter(([, label]) => match(label)).map(([value, label, detail]) => {
      const n = owned.filter((g) => g === value).length;
      return `<button class="check" data-act="pick-gear" data-arg="${esc(value)}"><span class="grow">${esc(label)}</span><em>${esc(detail)}${n ? ` · added ×${n}` : ''}</em><span class="box">+</span></button>`;
    }).join('') || '<p class="small">Nothing matches.</p>';
  }
  const have = new Set(addTarget().skills.map((s) => s.name));
  return Object.entries(SKILLS_BY_TIER).map(([bonus, names]) => {
    const rows = names.filter(match).map((n) => check('pick-skill', n, n, have.has(n), '+' + bonus)).join('');
    return rows ? `<div><div class="label">${R.TIER[bonus]} · +${bonus}</div>${rows}</div>` : '';
  }).join('') || '<p class="small">Nothing matches.</p>';
}
function renderAdd() {
  const top = sheet.scrollTop;
  sheet.innerHTML = `<div class="stack" style="gap:14px"><div class="row"><h2 class="grow">${ui.add.kind === 'gear' ? 'Add gear' : 'Skills'}</h2>
    <button class="chip on" data-act="close-roll">Done</button></div>
    <input class="field" id="search" type="search" placeholder="Search" value="${esc(ui.add.query)}" autocomplete="off">
    ${ui.add.kind === 'gear' ? segments('add-tab', GEAR_TABS, ui.add.tab) : ''}<div class="stack" id="add-rows">${addRows()}</div></div>`;
  sheet.scrollTop = top;
}
function openAdd(kind, target) {
  ui.add = { kind, target, tab: 'weapons', query: '' };
  renderAdd(); sheet.showModal(); sheet.scrollTop = 0;
}
sheet.addEventListener('close', () => { if (ui.wound) { ui.wound = null; render(); } ui.roll = null; ui.panic = null; if (ui.add) { ui.add = null; render(); } });
// Only a tap on the dimmed area above the panel closes it, not one on the panel's own padding.
sheet.addEventListener('click', (e) => { if (e.target === sheet && e.clientY < sheet.getBoundingClientRect().top) sheet.close(); });

// ---------- Actions ----------
/** The character comes up over the list, and goes back down when closed. Older browsers just switch. */
function slide(direction, update) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return update();
  const root = document.documentElement;
  root.dataset.slide = direction;
  document.startViewTransition(update).finished.finally(() => delete root.dataset.slide);
}
const go = (view) => { ui.view = view; render(); };
function startDraft() { data.draft = R.newDraft(); data.step = 1; save(); go('create'); }
function endDraft() { data.draft = null; data.step = 1; save(); }
function change(fn) { fn(); save(); render(); }

function setPortrait(ref) {
  if (ui.pickFor === 'draft' && data.draft) { data.draft.portrait = ref; ui.view = 'create'; }
  else if (active()) { active().portrait = ref; ui.view = 'sheet'; }
  else ui.view = 'characters';
  save(); render();
}

const actions = {
  go: (arg) => go(arg),
  new: () => { if (data.draft?.healthDie && !confirm('Start over? The character you were making will be discarded.')) return go('create'); startDraft(); },
  theme: (arg) => change(() => { data.themeId = arg; applyTheme(); }),
  open: (arg) => slide('up', () => { data.activeId = arg; save(); ui.view = 'play'; render(); window.scrollTo(0, 0); }),
  'close-character': () => slide('down', () => go('characters')),
  delete: (arg) => {
    const c = data.characters.find((x) => x.id === arg);
    if (!c || !confirm(`Delete ${c.name}? This cannot be undone.`)) return;
    change(() => { data.characters = data.characters.filter((x) => x.id !== arg); if (data.activeId === arg) data.activeId = data.characters.at(-1)?.id ?? null; });
  },
  'remove-gear': (arg) => { if (confirm(`Remove ${active().gear[arg]}?`)) change(() => active().gear.splice(Number(arg), 1)); },
  'open-roll': (arg) => {
    ui.roll = { kind: kindFrom(arg, active()), skills: new Set(), adv: false, dis: false, result: null, hit: false };
    renderSheet(); sheet.showModal(); sheet.scrollTop = 0;
  },
  'close-roll': () => sheet.close(),
  panic: () => doPanic(),
  'open-wound': () => openWound(),
  'roll-wound': (arg) => {
    const c = active();
    if (!c.pendingWounds) return;
    c.pendingWounds--;
    ui.wound.result = R.woundCheck(c, arg);
    save(); render(); renderWound(); sheet.scrollTop = 0;
    navigator.vibrate?.([60, 40, 120]);
  },
  'undo-wound': () => {
    const c = active();
    c.pendingWounds = Math.max(0, (c.pendingWounds ?? 0) - 1); c.wounds = Math.max(0, c.wounds - 1); save();
    c.pendingWounds ? renderWound() : sheet.close();
    render();
  },
  'remove-wound': (arg) => { if (confirm('Remove this wound? Your Wounds count drops by 1.')) change(() => R.removeWound(active(), arg)); },
  'lose-skill': (arg) => {
    const [id, ...name] = arg.split(':');
    const e = active().effects.find((x) => x.id === id);
    e.lostSkill = name.join(':'); delete e.needsSkill; save(); render();
    if (ui.panic) renderPanic();
  },
  'remove-effect': (arg) => {
    const e = active().effects.find((x) => x.id === arg);
    if (e && confirm(`Remove ${e.name}? Changes to Stress and Wounds limits stay; edit them under Limits.`)) change(() => { active().effects = active().effects.filter((x) => x.id !== arg); });
  },
  'add-gear': (arg) => openAdd('gear', arg),
  'add-skills': (arg) => openAdd('skill', arg),
  'add-tab': (arg) => { ui.add.tab = arg; renderAdd(); sheet.scrollTop = 0; },
  'pick-gear': (arg) => { gearList().push(arg); save(); renderAdd(); },
  'pick-skill': (arg) => {
    const t = addTarget();
    t.skills = t.skills.some((s) => s.name === arg) ? t.skills.filter((s) => s.name !== arg) : [...t.skills, { name: arg, bonus: R.bonusOf(arg) }];
    save(); renderAdd();
  },
  'remove-extra': (arg) => change(() => data.draft.extraGear.splice(Number(arg), 1)),
  'roll-skill': (arg) => { const s = ui.roll.skills; s.has(arg) ? s.delete(arg) : s.add(arg); renderSheet(); },
  'roll-mode': (arg) => { ui.roll[arg] = !ui.roll[arg]; renderSheet(); },
  'do-roll': () => doRoll(),
  back: () => (data.step > 1 ? change(() => data.step--) : actions.cancel()),
  cancel: () => { if (data.draft?.healthDie && !confirm('Discard this character?')) return; endDraft(); go('characters'); },
  next: () => { if (R.canAdvance(data.draft, data.step)) change(() => data.step++); },
  'roll-stats': () => { ui.popped = true; change(() => R.rollAll(data.draft)); },
  'roll-gear': () => { ui.popped = true; change(() => R.rollGear(data.draft)); },
  class: (arg) => change(() => R.chooseClass(data.draft, arg)),
  flex: (arg) => change(() => { data.draft.flexStat = arg; }),
  skill: (arg) => change(() => R.toggleSkill(data.draft, arg)),
  'gear-mode': (arg) => change(() => { data.draft.gearMode = arg; }),
  'draft-portrait': (arg) => change(() => {
    const used = [...new Set([data.draft.portrait, ...data.characters.map((c) => c.portrait)].filter(Boolean))];
    data.draft.portrait = used[arg];
  }),
  pick: (arg) => { ui.pickFor = arg; go('picker'); },
  'close-picker': () => go(ui.pickFor === 'draft' ? 'create' : 'sheet'),
  'choose-portrait': (arg) => setPortrait(arg),
  randomize: () => change(() => {
    data.draft.name = R.NAMES[R.random(R.NAMES.length)];
    data.draft.portrait = PORTRAITS[R.random(PORTRAITS.length)].id;
  }),
  create: () => {
    const c = R.makeCharacter(data.draft, newId());
    if (!c) return;
    data.characters.push(c); data.activeId = c.id; ui.doneId = c.id; endDraft(); go('done');
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  // Safari keeps a field focused when a button is tapped: commit it first, to the character it belongs to.
  if (document.activeElement?.matches('[data-vital], [data-name]')) document.activeElement.blur();
  actions[el.dataset.act]?.(el.dataset.arg, el);
});

document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'search') { ui.add.query = el.value; $('#add-rows').innerHTML = addRows(); }
  if (el.id === 'name') {
    // Update in place so the keyboard stays open.
    data.draft.name = el.value; save();
    $('#summary-name').textContent = `${el.value.trim() || 'Unnamed'} · ${R.cap(data.draft.characterClass)}`;
    $('[data-act="create"]').disabled = !R.canAdvance(data.draft, 5);
  }
  if (el.dataset.vital) el.value = el.value.replace(/\D/g, '');
  // Saved as you type, so nothing is lost if the page closes. An empty field keeps the old name.
  if (el.hasAttribute('data-name') && active()) {
    el.style.fontSize = nameSize(el.value) + 'px';
    if (el.value.trim()) { active().name = el.value.trim(); save(); }
  }
});
document.addEventListener('focusin', (e) => { if (e.target.dataset.vital) { e.target.dataset.old = e.target.value; e.target.value = ''; } });
document.addEventListener('focusout', (e) => {
  const el = e.target, key = el.dataset.vital;
  if (el.hasAttribute('data-name') && active()) { el.value = active().name; el.style.fontSize = nameSize(el.value) + 'px'; }
  if (!key || !active()) return;
  if (el.value !== '') commitVital(key, Number(el.value));
  el.value = key === 'minStress' ? R.minStress(active()) : active()[key];
  // A new limit can move Stress or Wounds: update those boxes without redrawing.
  if (key === 'minStress' || key === 'maxWounds') {
    for (const k of ['stress', 'wounds']) {
      const box = $(`[data-vital="${k}"]`), ch = active();
      box.value = ch[k];
      box.className = `num ${k === 'wounds' ? R.woundsTone(ch.wounds, ch.maxWounds) : R.ratioTone(ch.stress, R.MAX_STRESS, true)}`;
    }
    $('[data-vital="wounds"]').nextElementSibling.textContent = `of ${active().maxWounds}`;
  }
  // Recolor in place: redrawing the screen here would swallow the tap that moved focus away.
  const c = active();
  const tone = { health: () => R.ratioTone(c.health, c.maxHealth), wounds: () => R.woundsTone(c.wounds, c.maxWounds),
    stress: () => R.ratioTone(c.stress, R.MAX_STRESS, true) }[key];
  if ($('.vital')) paintVital(key, c[key]);
  else if (tone) el.className = `num ${tone()}`;
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-vital], [data-name], #name')) e.target.blur(); });
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const item = new FormData(e.target).get('item').trim();
  if (item) change(() => active().gear.push(item));
});

// Uploaded photos are shrunk to a 320 px square so several fit in browser storage.
document.addEventListener('change', async (e) => {
  if (!e.target.matches('[data-upload]') || !e.target.files[0]) return;
  const url = URL.createObjectURL(e.target.files[0]);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight), canvas = document.createElement('canvas');
    canvas.width = canvas.height = 320;
    canvas.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 320, 320);
    setPortrait(canvas.toDataURL('image/jpeg', 0.8));
  } catch { alert('That image could not be read. Try another one.'); }
  finally { URL.revokeObjectURL(url); }
});

applyTheme();
if (data.draft) ui.view = 'create';
render();
