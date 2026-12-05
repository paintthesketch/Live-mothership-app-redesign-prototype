// Game rules, ported from the Swift models. No DOM here so it can be tested in Node.
// Class, skill and loadout tables are PLACEHOLDERS taken from the design, not checked against the rulebook.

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
export const TRAINED = ['Linguistics', 'Zoology', 'Botany', 'Geology', 'Industrial Equipment', 'Jury-Rigging', 'Chemistry', 'Computers',
  'Zero-G', 'Mathematics', 'Art', 'Archaeology', 'Theology', 'Military Training', 'Rimwise', 'Athletics'];
export const EXPERT = { Psychology: 'Linguistics', Hacking: 'Computers', Physics: 'Mathematics', Pharmacology: 'Chemistry', Mysticism: 'Art',
  Ecology: 'Botany', Explosives: 'Jury-Rigging', Firearms: 'Military Training', 'Hand-to-Hand Combat': 'Athletics', Pathology: 'Zoology' };
export const MASTERS = {
  Sophontology: ['Linguistics', 'Psychology', 'Sophontology'],
  Exobiology: ['Zoology', 'Pathology', 'Exobiology'],
  Planetology: ['Botany', 'Ecology', 'Planetology'],
};

const table = (rows) => rows.map((r) => r.split('|'));
export const LOADOUTS = {
  android: table(['Vaccsuit (AP 3)|Smart Rifle (2 mags)|Infrared Goggles|Mylar Blanket', 'Vaccsuit (AP 3)|Revolver (12 rounds)|Long-range Comms|Satchel',
    'Hazard Suit (AP 5)|Revolver (6 rounds)|Defibrillator|First Aid Kit|Flashlight', 'Hazard Suit (AP 5)|Foam Gun (2 charges)|Sample Collection Kit|Screwdriver',
    'Standard Battle Dress (AP 7)|Tranq Pistol (3 shots)|Paracord (100m)', 'Standard Crew Attire (AP 1)|Stun Baton|Small Pet (organic)',
    'Standard Crew Attire (AP 1)|Scalpel|Bioscanner', 'Standard Crew Attire (AP 1)|Frag Grenade|Pen Knife',
    'Manufacturer Supplied Attire (AP 1)|Jump-9 Ticket (destination blank)', 'Corporate Attire (AP 1)|VIP Corporate Key Card']),
  marine: table(['Tank Top and Camo Pants (AP 1)|Combat Knife|Stimpak (x5)', 'Advanced Battle Dress (AP 10)|Flamethrower (4 shots)|Boarding Axe',
    'Standard Battle Dress (AP 7)|Combat Shotgun (4 rounds)|Rucksack|Camping Gear', 'Standard Battle Dress (AP 7)|Pulse Rifle (3 mags)|Infrared Goggles',
    'Standard Battle Dress (AP 7)|Smart Rifle (3 mags)|Binoculars|Personal Locator']),
  scientist: table(['Hazard Suit (AP 5)|Tranq Pistol (3 shots)|Bioscanner|Sample Collection Kit', 'Hazard Suit (AP 5)|Flamethrower (1 charge)|Stimpak|Electronic Tool Set',
    'Vaccsuit (AP 3)|Rigging Gun|Sample Collection Kit|Flashlight|Lab Rat (pet)', 'Vaccsuit (AP 3)|Foam Gun (2 charges)|Foldable Stretcher|First Aid Kit|Radiation Pills (x5)',
    'Lab Coat (AP 1)|Screwdriver|Medscanner|Vaccine (1 dose)']),
  teamster: table(['Vaccsuit (AP 3)|Laser Cutter (1 extra battery)|Patch Kit (x3)|Toolbelt with Assorted Tools', 'Vaccsuit (AP 3)|Revolver (6 rounds)|Crowbar|Flashlight',
    'Vaccsuit (AP 3)|Rigging Gun (1 shot)|Shovel|Salvage Drone', 'Hazard Suit (AP 5)|Vibechete|Spanner|Camping Gear|Water Filtration Device',
    'Heavy Duty Work Clothes (AP 2)|Explosives & Detonator|Cigarettes']),
};
export const TRINKETS = ['Spiked bracelet', 'Cracked locket', 'Loaded dice', 'Faded photograph', 'Bent compass'];
export const PATCHES = ['“Mama tried”', 'Hazard stripes', 'Crew crest', 'Smiley face', 'Unit number'];

// Only Scalpel, Frag Grenade and Hand Welder come from the design. The rest are stand-ins to be verified.
const WEAPONS = { Scalpel: [1, 5, 'Close'], 'Frag Grenade': [3, 10, 'Thrown'], 'Hand Welder': [1, 10, 'Close'], 'Smart Rifle': [4, 10, 'Long'],
  'Pulse Rifle': [5, 10, 'Long'], 'Combat Shotgun': [4, 10, 'Close'], Revolver: [1, 10, 'Close'], 'Tranq Pistol': [1, 5, 'Close'],
  'Foam Gun': [1, 5, 'Close'], Flamethrower: [2, 10, 'Close'], 'Rigging Gun': [1, 10, 'Close'], 'Laser Cutter': [2, 10, 'Close'],
  'Combat Knife': [1, 10, 'Melee'], 'Boarding Axe': [2, 10, 'Melee'], Vibechete: [3, 10, 'Melee'], 'Stun Baton': [1, 5, 'Melee'],
  Crowbar: [1, 5, 'Melee'], 'Pen Knife': [1, 5, 'Melee'] };

export function parseGear(raw) {
  const text = raw.trim();
  const armor = text.match(/^(.*?)\s*\(AP (\d+)\)$/);
  if (armor) return { raw, name: armor[1], detail: `Armor ${armor[2]}`, weapon: null };
  const base = text.split(' (')[0].toLowerCase();
  const key = Object.keys(WEAPONS).find((k) => k.toLowerCase() === base);
  if (!key) return { raw, name: text, detail: 'Equipment', weapon: null };
  const [count, sides, range] = WEAPONS[key];
  return { raw, name: text, detail: `${count}d${sides} · ${range}`, weapon: { name: key, count, sides, dice: `${count}d${sides}` } };
}
export function weaponsOf(character) {
  const found = new Map();
  for (const g of character.gear.map(parseGear)) if (g.weapon) found.set(g.weapon.name, g.weapon);
  return [...found.values()];
}

// ---- Rolling ----
export const combine = (adv, dis) => (adv === dis ? 0 : adv ? 1 : -1);
const odds = (p, mode) => (mode > 0 ? 1 - (1 - p) ** 2 : mode < 0 ? p * p : p);

export function evaluate(roll, target) {
  const success = roll < Math.min(target, 90);
  const critical = roll % 11 === 0;
  return { roll, success, critical, rank: success ? (critical ? 3 : 2) : critical ? 0 : 1 };
}
export function check(target, mode, rnd = random) {
  const first = evaluate(rnd(100), target);
  if (!mode) return first;
  const second = evaluate(rnd(100), target);
  return (mode > 0 ? second.rank > first.rank : second.rank < first.rank) ? second : first;
}

/** kind: {type:'stat'|'save', key} | {type:'panic'} | {type:'attack', weapon} */
export const rollTitle = (kind) => (kind.type === 'panic' ? 'Panic' : kind.type === 'attack' ? kind.weapon.name : cap(kind.key));
export function targetFor(kind, c, skills) {
  if (kind.type === 'panic') return null;
  const base = kind.type === 'stat' ? c.stats[kind.key] : kind.type === 'save' ? c.saves[kind.key] : c.stats.combat;
  const bonus = c.skills.filter((s) => skills.has(s.name)).reduce((n, s) => n + s.bonus, 0);
  return Math.max(0, Math.min(base + bonus, 90));
}
export function chanceFor(kind, c, skills, mode) {
  const t = targetFor(kind, c, skills);
  return odds(t === null ? Math.max(0, MAX_STRESS - c.stress) / MAX_STRESS : t / 100, mode);
}
export function perform(kind, c, skills, mode, rnd = random) {
  const target = targetFor(kind, c, skills);
  if (target === null) {
    let r = die(20, rnd);
    if (mode) { const o = die(20, rnd); r = mode > 0 ? Math.max(r, o) : Math.min(r, o); }
    const held = r > c.stress;
    return { die: String(r), verdict: held ? 'Held it together' : 'Panic', detail: held ? `Beat Stress ${c.stress}` : `Look up ${r} on the Panic table`,
      tone: held ? 'positive' : 'critical', stressGain: 0, unlocksDamage: false };
  }
  const o = check(target, mode, rnd);
  const gain = o.success || c.stress >= MAX_STRESS ? 0 : 1;
  let detail = `Needed under ${target}`;
  if (gain) detail += ' · +1 Stress';
  if (o.critical && !o.success) detail += ' · Panic check';
  const word = o.success ? 'success' : 'failure';
  return { die: two(o.roll), verdict: o.critical ? `Critical ${word}` : cap(word), detail, tone: o.success ? 'positive' : 'critical',
    stressGain: gain, unlocksDamage: kind.type === 'attack' && o.success };
}
export function damage(weapon, rnd = random) {
  const parts = Array.from({ length: weapon.count }, () => die(weapon.sides, rnd));
  return { die: String(parts.reduce((a, b) => a + b, 0)), verdict: 'Damage', detail: `${weapon.dice}: ${parts.join(' + ')}`,
    tone: 'neutral', stressGain: 0, unlocksDamage: false };
}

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
  const range = { health: [0, c.maxHealth], wounds: [0, c.maxWounds], stress: [MIN_STRESS, MAX_STRESS], resolve: [0, 99], credits: [0, 999999] }[key];
  c[key] = clamp(Math.trunc(value), ...range);
}

// ---- Character creation ----
const emptyGear = { gearMode: 'loadout', loadoutRoll: null, trinket: null, patch: null, kitDice: null, buyDice: null };
export const newDraft = () => ({ statDice: null, saveDice: null, healthDie: null, characterClass: null, flexStat: null,
  skillChoice: 'expert', master: 'Sophontology', trained: [], expert: [], ...emptyGear, name: '', portrait: null });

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

export function chooseClass(d, name) {
  if (d.characterClass === name) return;
  Object.assign(d, { characterClass: name, flexStat: null, skillChoice: 'expert', master: 'Sophontology', trained: [], expert: [], ...emptyGear });
}
export const classDone = (d) => !!d.characterClass && (!CLASSES[d.characterClass].flex || !!d.flexStat);

export function granted(d) {
  if (!d.characterClass) return [];
  if (d.characterClass === 'scientist') return MASTERS[d.master].map((name, i) => ({ name, bonus: [10, 15, 20][i] }));
  return CLASSES[d.characterClass].skills.map((name) => ({ name, bonus: 10 }));
}
const hasChoice = (c) => c === 'marine' || c === 'android';
export function quota(d) {
  if (d.characterClass === 'teamster') return { trained: 1, expert: 1 };
  if (d.characterClass === 'scientist') return { trained: 1, expert: 0 };
  if (hasChoice(d.characterClass)) return d.skillChoice === 'expert' ? { trained: 0, expert: 1 } : { trained: 2, expert: 0 };
  return { trained: 0, expert: 0 };
}
const holds = (d, name) => granted(d).some((s) => s.name === name) || d.trained.includes(name);
export const missing = (d, skill) => (EXPERT[skill] && !holds(d, EXPERT[skill]) ? EXPERT[skill] : null);
export function toggleTrained(d, name) {
  if (d.trained.includes(name)) {
    d.trained = d.trained.filter((n) => n !== name);
    d.expert = d.expert.filter((n) => !missing(d, n));
  } else if (d.trained.length < quota(d).trained && !granted(d).some((s) => s.name === name)) d.trained.push(name);
}
export function toggleExpert(d, name) {
  if (d.expert.includes(name)) d.expert = d.expert.filter((n) => n !== name);
  else if (d.expert.length < quota(d).expert && !missing(d, name) && !granted(d).some((s) => s.name === name)) d.expert.push(name);
}
export function setSkillOption(d, key, value) {
  if (d[key] !== value) Object.assign(d, { [key]: value, trained: [], expert: [] });
}
export const skillsDone = (d) => classDone(d) && d.trained.length === quota(d).trained && d.expert.length === quota(d).expert;
export const allSkills = (d) => [...granted(d), ...d.trained.map((name) => ({ name, bonus: 10 })), ...d.expert.map((name) => ({ name, bonus: 15 }))];

export function rollGear(d, rnd = random) {
  if (!d.characterClass) return;
  const pair = [die(10, rnd), die(10, rnd)];
  if (d.gearMode === 'buy') { d.buyDice = pair; return; }
  d.loadoutRoll = die(LOADOUTS[d.characterClass].length, rnd);
  d.trinket = TRINKETS[rnd(TRINKETS.length)];
  d.patch = PATCHES[rnd(PATCHES.length)];
  d.kitDice = pair;
}
export const gearDone = (d) => classDone(d) && (d.gearMode === 'loadout' ? !!d.loadoutRoll : !!d.buyDice);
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
    health: maxHealth(d), maxHealth: maxHealth(d), wounds: 0, maxWounds: maxWounds(d), stress: MIN_STRESS, resolve: 0, credits: credits(d),
    skills: allSkills(d), gear: [...loadoutItems(d)], trinket: loadout ? d.trinket : null, patch: loadout ? d.patch : null,
    loadoutRoll: loadout ? d.loadoutRoll : null, portrait: d.portrait };
}
