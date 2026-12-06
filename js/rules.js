// Game rules, ported from the Swift models. No DOM here so it can be tested in Node.
// Skills, gear and loadouts follow the Player's Survival Guide v1.2. Testing build: skills have no quotas or prerequisites.

import { WEAPONS, WEAPON_ALIASES, LOADOUTS, SKILLS_BY_TIER } from './gear.js?v=11';
import { TRINKETS, PATCHES } from './tables.js?v=11';

export const STATS = ['strength', 'speed', 'intellect', 'combat'];
export const SAVES = ['sanity', 'fear', 'body'];
export const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const two = (n) => (n < 10 ? '0' : '') + n;
export const MAX_STRESS = 20;
export const MIN_STRESS = 2;

export const random = (bound) => Math.floor(Math.random() * bound);
const die = (sides, rnd) => rnd(sides) + 1;

export const CLASSES = {
  marine: { tags: ['+10 Combat', '+10 Body save', '+20 Fear save', '+1 max wounds'], trauma: 'When you Panic, close friends make Fear saves.',
    stats: { combat: 10 }, saves: { body: 10, fear: 20 }, wounds: 3, flex: 0, skills: ['Military Training', 'Athletics'] },
  android: { tags: ['+20 Intellect', '−10 to 1 stat', '+60 Fear save', '+1 max wounds'], trauma: 'Close friends make Fear saves at disadvantage.',
    stats: { intellect: 20 }, saves: { fear: 60 }, wounds: 3, flex: -10, skills: ['Linguistics', 'Computers', 'Mathematics'] },
  scientist: { tags: ['+10 Intellect', '+5 to 1 stat', '+30 Sanity save'], trauma: 'When you fail a Sanity save, close friends gain 1 Stress.',
    stats: { intellect: 10 }, saves: { sanity: 30 }, wounds: 2, flex: 5, skills: [] },
  teamster: { tags: ['+5 to all stats', '+10 to all saves'], trauma: 'Once per session, take advantage on a Panic check.',
    stats: { strength: 5, speed: 5, intellect: 5, combat: 5 }, saves: { sanity: 10, fear: 10, body: 10 }, wounds: 2, flex: 0,
    skills: ['Industrial Equipment', 'Zero-G'] },
};

export const BONUS = { trained: 10, expert: 15, master: 20 };
export const TIER = { 10: 'Trained', 15: 'Expert', 20: 'Master' };
export const MASTERS = {
  Sophontology: ['Linguistics', 'Psychology', 'Sophontology'],
  Exobiology: ['Zoology', 'Pathology', 'Exobiology'],
  Planetology: ['Botany', 'Ecology', 'Planetology'],
};

export { LOADOUTS, TRINKETS, PATCHES };

const allWeapons = [...WEAPONS, ...WEAPON_ALIASES];
export const diceText = (x) => (x.count ? `${x.count}d${x.sides}${x.flat ? '+' + x.flat : ''}` : String(x.flat)) + (x.best ? ' [+]' : '');

export function parseGear(raw) {
  const text = raw.trim();
  const armor = text.match(/^(.*?)\s*\(AP (\d+)\)$/);
  if (armor) return { raw, name: armor[1], detail: `Armor ${armor[2]}`, weapon: null };
  const base = text.split(' (')[0].toLowerCase();
  const found = allWeapons.find((x) => x.name.toLowerCase() === base);
  if (!found) return { raw, name: text, detail: 'Equipment', weapon: null };
  const weapon = { ...found, dice: diceText(found) };
  return { raw, name: text, detail: `${weapon.dice} · ${weapon.range}`, weapon };
}
/** Everyone can fight unarmed: Strength / 10 damage. */
const unarmed = (c) => {
  const flat = Math.floor(c.stats.strength / 10);
  return { name: 'Unarmed', range: 'Adjacent', count: 0, sides: 0, flat, dice: String(flat) };
};
export function weaponsOf(character) {
  const found = new Map();
  for (const g of character.gear.map(parseGear)) if (g.weapon) found.set(g.weapon.name, g.weapon);
  return [...found.values(), unarmed(character)];
}

// ---- Rolling ----
export const combine = (adv, dis) => (adv === dis ? 0 : adv ? 1 : -1);
const odds = (p, mode) => (mode > 0 ? 1 - (1 - p) ** 2 : mode < 0 ? p * p : p);

export function evaluate(roll, target) {
  const success = roll < Math.min(target, 90);
  const critical = roll % 11 === 0;
  return { roll, success, critical, rank: success ? (critical ? 3 : 2) : critical ? 0 : 1 };
}
const curse = (o, doomed) => (doomed && o.success && o.critical ? { ...o, success: false, rank: 0 } : o);
export function check(target, mode, rnd = random, doomed = false) {
  const first = curse(evaluate(rnd(100), target), doomed);
  if (!mode) return first;
  const second = curse(evaluate(rnd(100), target), doomed);
  return (mode > 0 ? second.rank > first.rank : second.rank < first.rank) ? second : first;
}

/** kind: {type:'stat'|'save', key} | {type:'panic'} | {type:'attack', weapon} */
export const rollTitle = (kind) => (kind.type === 'panic' ? 'Panic' : kind.type === 'attack' ? kind.weapon.name : cap(kind.key));
export function targetFor(kind, c, skills) {
  if (kind.type === 'panic') return null;
  const base = kind.type === 'stat' ? c.stats[kind.key] : kind.type === 'save' ? c.saves[kind.key] : c.stats.combat;
  const lost = effectsOn(c).lost;
  const bonus = c.skills.filter((s) => skills.has(s.name) && !lost.has(s.name)).reduce((n, s) => n + s.bonus, 0);
  return Math.max(0, Math.min(base + bonus, 90));
}
export function chanceFor(kind, c, skills, mode) {
  const t = targetFor(kind, c, skills);
  return odds(t === null ? Math.max(0, MAX_STRESS - c.stress) / MAX_STRESS : t / 100, mode);
}
export function perform(kind, c, skills, mode, rnd = random) {
  const target = targetFor(kind, c, skills);
  const o = check(target, mode, rnd, effectsOn(c).doomed);
  const gain = o.success || c.stress >= MAX_STRESS ? 0 : 1;
  let detail = `Needed under ${target}`;
  if (gain) detail += ' · +1 Stress';
  if (o.critical && !o.success) detail += ' · Panic check';
  const word = o.success ? 'success' : 'failure';
  return { die: two(o.roll), verdict: o.critical ? `Critical ${word}` : cap(word), detail, tone: o.success ? 'positive' : 'critical',
    stressGain: gain, unlocksDamage: kind.type === 'attack' && o.success };
}
export function damage(weapon, rnd = random, mode = 0) {
  const flat = weapon.flat ?? 0;
  const roll = () => Array.from({ length: weapon.count }, () => die(weapon.sides, rnd));
  const sum = (parts) => parts.reduce((a, b) => a + b, flat);
  let parts = roll();
  if (weapon.best) { const other = roll(); if (sum(other) > sum(parts)) parts = other; }
  if (mode) { const other = roll(); if (mode > 0 ? sum(other) > sum(parts) : sum(other) < sum(parts)) parts = other; }
  const shown = [...parts, ...(flat && parts.length ? [flat] : [])].join(' + ') || String(flat);
  return { die: String(sum(parts)), verdict: 'Damage', detail: `${weapon.dice}: ${shown}${weapon.note ? ' · ' + weapon.note : ''}`,
    tone: 'neutral', stressGain: 0, unlocksDamage: false };
}

// ---- Panic ----
// Effects are summarised in our own words from the Panic Table. `time` is [count, sides, unit] for effects with a duration.
export const PANIC = [
  { name: 'Adrenaline Rush', text: 'Advantage on all rolls. Stress drops by 1d5.', adv: true, stressDown: 5, time: [2, 10, 'minutes'] },
  { name: 'Nervous', text: 'Gain 1 Stress.', stress: 1 },
  { name: 'Jumpy', text: 'Gain 1 Stress. Every Close crewmember gains 2 Stress.', stress: 1 },
  { name: 'Overwhelmed', text: 'Disadvantage on all rolls. Minimum Stress goes up by 1.', dis: true, min: 1, time: [1, 10, 'minutes'] },
  { name: 'Coward', text: 'Condition: make a Fear Save to engage in violence, or flee.' },
  { name: 'Frightened', text: 'Condition: when you meet what frightened you, make a Fear Save at disadvantage or gain 1d5 Stress.' },
  { name: 'Nightmares', text: 'Condition: sleep is hard. Rest Saves are at disadvantage.' },
  { name: 'Loss of Confidence', text: 'Condition: choose one skill and lose its bonus.', loseSkill: true },
  { name: 'Deflated', text: 'Condition: whenever a Close crewmember fails a Save, gain 1 Stress.' },
  { name: 'Doomed', text: 'Condition: you feel cursed. Critical Successes are Critical Failures instead.', doomed: true },
  { name: 'Suspicious', text: 'For a week, when someone joins or rejoins the crew, make a Fear Save or gain 1 Stress.' },
  { name: 'Haunted', text: 'Condition: something visits you at night, and soon it will make demands.' },
  { name: 'Death Wish', text: 'For 24 hours, on meeting a stranger or known enemy, make a Sanity Save or attack at once.' },
  { name: 'Prophetic Vision', text: 'You see a terrible vision of what is coming. Minimum Stress goes up by 2.', min: 2 },
  { name: 'Catatonic', text: 'You are unresponsive and cannot move. Stress drops by 1d10.', stressDown: 10, time: [2, 10, 'minutes'] },
  { name: 'Rage', text: 'Advantage on all damage rolls. Every crewmember gains 1 Stress.', damageAdv: true, stress: 1, time: [1, 10, 'hours'] },
  { name: 'Spiraling', text: 'Condition: Panic Checks are at disadvantage.', panicDis: true },
  { name: 'Compounding Problems', text: 'Roll twice more on the Panic Table. Minimum Stress goes up by 1.', min: 1, twice: true },
  { name: 'Heart Attack', android: 'Short Circuit', text: 'Maximum Wounds drops by 1. Disadvantage on all rolls. Minimum Stress goes up by 1.', dis: true, min: 1, maxWounds: -1, time: [1, 10, 'hours'] },
  { name: 'Retire', text: 'This character is done. Roll up a new one.', retire: true },
];
export const minStress = (c) => c.minStress ?? MIN_STRESS;
/** Roll modifiers from the effects still on the character. */
export function effectsOn(c) {
  const list = c.effects ?? [];
  const any = (key) => list.some((e) => PANIC[e.roll - 1][key]);
  const hurt = (c.woundLog ?? []).map(woundRow);
  return { adv: any('adv'), dis: any('dis') || hurt.some((r) => r.dis), disStats: new Set(hurt.map((r) => r.disStat).filter(Boolean)), damageAdv: any('damageAdv'), panicDis: any('panicDis'), doomed: any('doomed'),
    lost: new Set(list.map((e) => e.lostSkill).filter(Boolean)) };
}
export function modeFor(kind, c, adv = false, dis = false) {
  const fx = effectsOn(c);
  return combine(adv || fx.adv || (kind.type === 'damage' && fx.damageAdv), dis || fx.dis || (kind.type === 'stat' && fx.disStats.has(kind.key)) || (kind.type === 'panic' && fx.panicDis));
}
function addEffect(c, roll, rnd) {
  const p = PANIC[roll - 1], changes = [];
  const effect = { id: `${Date.now().toString(36)}-${(c.effects ?? []).length}`, roll, name: (c.characterClass === 'android' && p.android) || p.name, text: p.text };
  if (p.min) { c.minStress = Math.min(MAX_STRESS, minStress(c) + p.min); changes.push(`Minimum Stress is now ${c.minStress}`); }
  const before = c.stress;
  const down = p.stressDown ? die(p.stressDown, rnd) : 0;
  setVital(c, 'stress', c.stress + (p.stress ?? 0) - down);
  if (c.stress !== before) changes.push(`Stress ${before} → ${c.stress}`);
  if (p.maxWounds) {
    c.maxWounds = Math.max(0, c.maxWounds + p.maxWounds); c.wounds = Math.min(c.wounds, c.maxWounds);
    changes.push(`Maximum Wounds is now ${c.maxWounds}`);
  }
  if (p.time) {
    const [count, sides, unit] = p.time;
    const total = Array.from({ length: count }, () => die(sides, rnd)).reduce((a, b) => a + b, 0);
    changes.push(`Lasts ${total} ${total === 1 ? unit.slice(0, -1) : unit}`);
  }
  if (p.loseSkill) effect.needsSkill = true;
  effect.changes = changes.join(' · ');
  c.effects = [...(c.effects ?? []), effect];
  return effect;
}
/** Rolls the Panic Die and, on a failure, applies the result to the character. */
export function panicCheck(c, mode = modeFor({ type: 'panic' }, c), rnd = random) {
  let r = die(20, rnd);
  if (mode) { const o = die(20, rnd); r = mode > 0 ? Math.max(r, o) : Math.min(r, o); }
  const stress = c.stress, held = r > stress, effects = [];
  if (!held) {
    effects.push(addEffect(c, r, rnd));
    if (PANIC[r - 1].twice) {
      // A repeat of Compounding Problems is rolled again so this always ends.
      for (let i = 0; i < 2; i++) {
        let next = die(20, rnd);
        for (let tries = 0; PANIC[next - 1].twice && tries < 20; tries++) next = die(20, rnd);
        if (!PANIC[next - 1].twice) effects.push(addEffect(c, next, rnd));
      }
    }
  }
  return { die: r, stress, held, mode, effects };
}

// ---- Wounds ----
// Results are summarised in our own words from the Wounds Table, indexed by the d10 (0-9).
const w = (text, extra = {}) => ({ text, ...extra });
export const WOUND_TYPES = {
  blunt: { label: 'Blunt Force', hint: 'Punches, clubs, thrown objects, falls', rows: [
    w('Knocked down.'), w('Winded: disadvantage until you catch your breath.'),
    w('Sprained ankle: disadvantage on Speed Checks.', { disStat: 'speed' }), w('Concussion: disadvantage on mental tasks.'),
    w('Broken leg or foot: disadvantage on Speed Checks.', { disStat: 'speed' }), w('Broken arm or hand: disadvantage on manual tasks.'),
    w('Snapped collarbone: disadvantage on Strength Checks.', { disStat: 'strength' }), w('Broken back: disadvantage on all rolls.', { dis: true }),
    w('Fractured skull: disadvantage on all rolls.', { dis: true }), w('Broken spine or neck.')] },
  bleeding: { label: 'Bleeding', hint: 'Stabs and cuts', rows: [
    w('You drop what you are holding.'), w('Blood everywhere: Close crewmembers gain 1 Stress.'),
    w('Blood in your eyes: disadvantage until wiped clean.'), w('Laceration.', { bleed: 1 }), w('Deep cut.', { bleed: 2 }),
    w('Fingers or toes severed.', { bleed: 3 }), w('Hand or foot severed.', { bleed: 4 }), w('Limb severed.', { bleed: 5 }),
    w('Major artery cut.', { bleed: 6 }), w('Throat slit or heart pierced.')] },
  gunshot: { label: 'Gunshot', hint: 'Firearms', rows: [
    w('Grazed and knocked down.'), w('The bullet draws blood.', { bleed: 1 }), w('Broken rib.'), w('Fractured arm or leg.'),
    w('Internal bleeding.', { bleed: 2 }), w('Bullet lodged inside you: surgery required.'), w('Shot in the neck.'),
    w('Major blood loss.', { bleed: 4 }), w('Sucking chest wound.', { bleed: 5 }), w('Shot in the head.')] },
  fire: { label: 'Fire & Explosives', hint: 'Grenades, flamethrowers, burning fuel', rows: [
    w('Hair burnt. Gain 1d5 Stress.', { stress: 5 }), w('An impressive scar. Minimum Stress goes up by 1.', { min: 1 }),
    w('Singed: disadvantage on your next action.'), w('Shrapnel or a large burn.'),
    w('Extensive burns: lose 1d10 Strength.', { lose: ['stats', 'strength', 1] }),
    w('Major burn: lose 2d10 Body Save.', { lose: ['saves', 'body', 2] }),
    w('Skin grafts required: lose 2d10 Body Save.', { lose: ['saves', 'body', 2] }),
    w('A limb is on fire: 2d10 Damage each round.'), w('Your body is on fire: 3d10 Damage each round.'), w('Caught in a fiery explosion.')] },
  gore: { label: 'Gore & Massive', hint: 'Giant or gruesome attacks', rows: [
    w('You vomit: disadvantage on your next action.'), w('An impressive scar. Minimum Stress goes up by 1.', { min: 1 }),
    w('A finger or toe is mangled.'), w('Eyes gouged out.'), w('Flesh ripped off: lose 1d10 Strength.', { lose: ['stats', 'strength', 1] }),
    w('Paralyzed from the waist down.'), w('Limb severed.', { bleed: 5 }), w('Impaled.', { bleed: 6 }),
    w('Your guts spill out.', { bleed: 7 }), w('Your head explodes. No Death Save: you have died.', { dead: true })] },
};
const severity = (r) => (r === 0 ? 'Flesh Wound' : r < 5 ? 'Minor Injury' : r < 7 ? 'Major Injury' : r < 9 ? 'Lethal Injury' : 'Fatal Injury');
export const woundRow = (x) => WOUND_TYPES[x.type].rows[x.roll];
/** Rolls the d10 for one wound of the given type and applies what can be applied. */
export function woundCheck(c, type, rnd = random) {
  const roll = rnd(10), row = WOUND_TYPES[type].rows[roll], changes = [];
  const wound = { id: `${Date.now().toString(36)}-w${(c.woundLog ?? []).length}-${roll}`, type, roll, severity: severity(roll) };
  if (row.bleed) changes.push(`Bleeding +${row.bleed}`);
  if (row.min) { const was = minStress(c); c.minStress = Math.min(MAX_STRESS, was + row.min); wound.minAdded = c.minStress - was; }
  const before = c.stress;
  setVital(c, 'stress', c.stress + (row.stress ? die(row.stress, rnd) : 0));
  if (row.min) changes.push(`Minimum Stress is now ${c.minStress}`);
  if (c.stress !== before) changes.push(`Stress ${before} → ${c.stress}`);
  if (row.lose) {
    const [group, key, dice] = row.lose;
    const amount = Math.min(c[group][key], Array.from({ length: dice }, () => die(10, rnd)).reduce((a, b) => a + b, 0));
    c[group][key] -= amount; wound.lost = { group, key, amount };
    changes.push(`${cap(key)}${group === 'saves' ? ' Save' : ''} −${amount}`);
  }
  if (!row.dead) {
    if (roll === 9) changes.push('Death Save now');
    else if (roll >= 7) changes.push(`Death Save in ${die(10, rnd)} rounds without help`);
    if (roll !== 9 && c.wounds >= c.maxWounds) changes.push('Maximum Wounds reached: Death Save');
  }
  wound.changes = changes.join(' · ');
  c.woundLog = [...(c.woundLog ?? []), wound];
  return wound;
}
/** Takes a wound back off the record, undoing the numbers it changed. */
export function removeWound(c, id) {
  const wound = c.woundLog?.find((x) => x.id === id);
  if (!wound) return;
  if (wound.lost) c[wound.lost.group][wound.lost.key] += wound.lost.amount;
  if (wound.minAdded) c.minStress = Math.max(MIN_STRESS, minStress(c) - wound.minAdded);
  c.woundLog = c.woundLog.filter((x) => x.id !== id);
  c.wounds = Math.max(0, c.wounds - 1);
}
export const bleeding = (c) => (c.woundLog ?? []).reduce((n, x) => n + (woundRow(x).bleed ?? 0), 0);

// ---- Status colors ----
export function ratioTone(value, max, inverted = false) {
  if (max <= 0) return 'neutral';
  const score = inverted ? max - value : value;
  return score * 3 > max * 2 ? 'positive' : score * 3 > max ? 'caution' : 'critical';
}
export const woundsTone = (w, max) => (w <= 0 ? 'positive' : w >= max || w >= 2 ? 'critical' : 'caution');

// ---- Vitals ----
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
export function setVital(c, key, value) {
  const range = { health: [0, c.maxHealth], wounds: [0, c.maxWounds], stress: [minStress(c), MAX_STRESS], minStress: [MIN_STRESS, MAX_STRESS], maxWounds: [0, 9], resolve: [0, 99], credits: [0, 999999] }[key];
  c[key] = clamp(Math.trunc(value), ...range);
  if (key === 'minStress') c.stress = Math.max(c.stress, c.minStress);
  if (key === 'maxWounds') c.wounds = Math.min(c.wounds, c.maxWounds);
}

// ---- Character creation ----
const emptyGear = { gearMode: 'loadout', loadoutRoll: null, trinket: null, patch: null, kitDice: null, buyDice: null };
export const newDraft = () => ({ statDice: null, saveDice: null, healthDie: null, characterClass: null, flexStat: null,
  skills: [], extraGear: [], ...emptyGear, name: '', portrait: null });

export function rollAll(d, rnd = random) {
  const pair = () => [die(10, rnd), die(10, rnd)];
  d.statDice = Object.fromEntries(STATS.map((s) => [s, pair()]));
  d.saveDice = Object.fromEntries(SAVES.map((s) => [s, pair()]));
  d.healthDie = die(10, rnd);
}
export const statModifier = (d, s) => (CLASSES[d.characterClass]?.stats[s] ?? 0) + (d.flexStat === s ? CLASSES[d.characterClass].flex : 0);
export const saveModifier = (d, s) => CLASSES[d.characterClass]?.saves[s] ?? 0;
export const finalStat = (d, s) => (d.statDice ? Math.max(0, d.statDice[s][0] + d.statDice[s][1] + 25 + statModifier(d, s)) : null);
export const finalSave = (d, s) => (d.saveDice ? Math.max(0, d.saveDice[s][0] + d.saveDice[s][1] + 10 + saveModifier(d, s)) : null);
export const maxHealth = (d) => (d.healthDie ? d.healthDie + 10 : null);
export const maxWounds = (d) => CLASSES[d.characterClass]?.wounds ?? 2;

/** Testing build: class skills start ticked, then any skill at any level can be added or removed. */
export function chooseClass(d, name) {
  if (d.characterClass === name) return;
  const start = name === 'scientist' ? MASTERS.Sophontology : CLASSES[name].skills;
  Object.assign(d, { characterClass: name, flexStat: null, skills: [...start], ...emptyGear });
}
export const classDone = (d) => !!d.characterClass && (!CLASSES[d.characterClass].flex || !!d.flexStat);
export const bonusOf = (name) => Number(Object.keys(SKILLS_BY_TIER).find((b) => SKILLS_BY_TIER[b].includes(name)));
export function toggleSkill(d, name) {
  d.skills = d.skills.includes(name) ? d.skills.filter((n) => n !== name) : [...d.skills, name];
}
export const skillsDone = (d) => classDone(d);
export const allSkills = (d) => d.skills.map((name) => ({ name, bonus: bonusOf(name) }));

export function rollGear(d, rnd = random) {
  if (!d.characterClass) return;
  const pair = [die(10, rnd), die(10, rnd)];
  if (d.gearMode === 'buy') { d.buyDice = pair; return; }
  d.loadoutRoll = die(LOADOUTS[d.characterClass].length, rnd);
  d.trinket = TRINKETS[rnd(TRINKETS.length)];
  d.patch = PATCHES[rnd(PATCHES.length)];
  d.kitDice = pair;
}
export const gearRolled = (d) => (d.gearMode === 'loadout' ? !!d.loadoutRoll : !!d.buyDice);
export const gearDone = (d) => classDone(d) && (gearRolled(d) || d.extraGear.length > 0);
export const loadoutItems = (d) => (d.gearMode === 'loadout' && d.loadoutRoll ? LOADOUTS[d.characterClass][d.loadoutRoll - 1] : []);
export function credits(d) {
  const pair = d.gearMode === 'loadout' ? d.kitDice : d.buyDice;
  return pair ? (pair[0] + pair[1]) * (d.gearMode === 'loadout' ? 10 : 100) : null;
}
export const NAMES = ['Orrie Mangini', 'Dax Okoro', 'Juno Vance', 'Tomas Reyes', 'Sable Ito', 'Wren Halloran'];
export function canAdvance(d, step) {
  return [() => !!d.healthDie, () => classDone(d), () => skillsDone(d), () => gearDone(d),
    () => !!d.healthDie && skillsDone(d) && gearDone(d) && !!d.name.trim()][step - 1]();
}
export function makeCharacter(d, id) {
  if (!canAdvance(d, 5)) return null;
  const loadout = d.gearMode === 'loadout';
  return { id, name: d.name.trim(), characterClass: d.characterClass,
    stats: Object.fromEntries(STATS.map((s) => [s, finalStat(d, s)])), saves: Object.fromEntries(SAVES.map((s) => [s, finalSave(d, s)])),
    health: maxHealth(d), maxHealth: maxHealth(d), wounds: 0, maxWounds: maxWounds(d), stress: MIN_STRESS, resolve: 0, credits: credits(d) ?? 0,
    skills: allSkills(d), gear: [...loadoutItems(d), ...d.extraGear], trinket: loadout ? d.trinket : null, patch: loadout ? d.patch : null,
    loadoutRoll: loadout ? d.loadoutRoll : null, portrait: d.portrait };
}
