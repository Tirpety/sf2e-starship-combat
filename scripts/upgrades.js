// Starship upgrades the crew can buy at a shipyard, and port repairs.
// The SF2e books have no price list for cinematic starship upgrades, so this catalog is homebrew.
// Upgrades come in grades like SF2e gear: Commercial, Tactical, Advanced, Superior, Elite, Ultimate and Paragon.
// Grade levels follow SF2e's graded items (1, 4, 7, 10, 13, 16, 19).
// Prices are the permanent item price for that level times STARSHIP_SCALE: ship parts cost a lot more than personal gear.
// One grade per line is installed. Buying a higher grade trades the old one in.

/** Credits for a permanent item of each level (-1 to 20), as in SF2e equipment. */
export const LEVEL_PRICE = {
  "-1": 50, 0: 100, 1: 200, 2: 350, 3: 600, 4: 1000, 5: 1600, 6: 2500, 7: 3600, 8: 5000, 9: 7000, 10: 10000,
  11: 14000, 12: 20000, 13: 30000, 14: 45000, 15: 65000, 16: 100000, 17: 150000, 18: 240000, 19: 400000, 20: 700000
};
/** Starship parts cost this many times a personal item of the same level. */
export const STARSHIP_SCALE = 4;
export const priceForLevel = (level) => LEVEL_PRICE[String(Math.max(-1, Math.min(20, Math.round(Number(level) || 0))))] * STARSHIP_SCALE;

export const GRADES = [
  { key: "commercial", label: "Commercial", level: 1 },
  { key: "tactical", label: "Tactical", level: 4 },
  { key: "advanced", label: "Advanced", level: 7 },
  { key: "superior", label: "Superior", level: 10 },
  { key: "elite", label: "Elite", level: 13 },
  { key: "ultimate", label: "Ultimate", level: 16 },
  { key: "paragon", label: "Paragon", level: 19 }
];
const G = Object.fromEntries(GRADES.map((g, i) => [g.key, { ...g, tier: i + 1 }]));

export const CATEGORIES = {
  defense: { label: "Defenses", icon: "fa-solid fa-shield-halved" },
  hull: { label: "Hull and systems", icon: "fa-solid fa-cubes" },
  weapons: { label: "Weapons", icon: "fa-solid fa-crosshairs" },
  stations: { label: "Crew stations", icon: "fa-solid fa-user-astronaut" }
};

/**
 * One upgrade line in several grades.
 * grades: { commercial: effects, tactical: effects, ... }  text(effects) describes one grade.
 */
function line(group, name, category, icon, blurb, grades, text, extra = {}) {
  return Object.entries(grades).map(([g, effects]) => ({
    key: `${group}-${g}`,
    name: `${name} (${G[g].label})`,
    baseName: name,
    grade: G[g].label,
    level: G[g].level,
    tier: G[g].tier,
    group,
    category,
    icon,
    effects: effects.weapon ? { ...effects, weapon: { ...effects.weapon, name: `${name} (${G[g].label})` } } : effects,
    text: `${blurb} ${text(effects)}`,
    ...extra
  }));
}

const weapon = (name, damageType, area, traits) => (damage) => ({ weapon: { name, actions: 2, damage, damageType, traits, area } });
const station = (role, label, icon, name, blurb) =>
  line(`station-${role}`, name, "stations", icon, blurb, { tactical: { role: { [role]: 1 } }, superior: { role: { [role]: 2 } }, ultimate: { role: { [role]: 3 } } }, (e) => `+${e.role[role]} item bonus to every check made at the ${label} station.`);

const laser = weapon("Laser Turret", "fire", false, ["tech"]);
const missile = weapon("Missile Launcher", "piercing", false, ["tech"]);
const flak = weapon("Flak Cannon", "piercing", true, ["area"]);

export const UPGRADES = [
  ...line("plating", "Hull Plating", "defense", "fa-solid fa-shield", "Armour plates bolted over the weak spots.",
    { tactical: { ac: 1 }, superior: { ac: 2 }, ultimate: { ac: 3 } }, (e) => `+${e.ac} AC.`),
  ...line("shield-cap", "Shield Capacitor", "defense", "fa-solid fa-circle-half-stroke", "Extra cells for the deflector.",
    { commercial: { shieldsMax: 2 }, tactical: { shieldsMax: 4 }, advanced: { shieldsMax: 6 }, superior: { shieldsMax: 8 }, elite: { shieldsMax: 10 }, ultimate: { shieldsMax: 13 }, paragon: { shieldsMax: 16 } },
    (e) => `+${e.shieldsMax} maximum shields.`),
  ...line("shield-regen", "Shield Recycler", "defense", "fa-solid fa-arrows-rotate", "Catches spent shield energy and feeds it back.",
    { commercial: { shieldsRegen: 1 }, tactical: { shieldsRegen: 2 }, advanced: { shieldsRegen: 3 }, superior: { shieldsRegen: 4 }, elite: { shieldsRegen: 5 }, ultimate: { shieldsRegen: 6 }, paragon: { shieldsRegen: 8 } },
    (e) => `Shields regenerate ${e.shieldsRegen} more each round.`),
  ...line("countermeasures", "Countermeasure Suite", "defense", "fa-solid fa-wind", "Chaff and decoys on demand.",
    { tactical: { reflex: 1 }, superior: { reflex: 2 }, ultimate: { reflex: 3 } }, (e) => `+${e.reflex} starship Reflex.`),
  ...line("bulkheads", "Sealed Bulkheads", "hull", "fa-solid fa-door-closed", "Blast doors that slam shut on their own.",
    { tactical: { fortitude: 1 }, superior: { fortitude: 2 }, ultimate: { fortitude: 3 } }, (e) => `+${e.fortitude} starship Fortitude.`),
  ...line("firewall", "Hardened Firewall", "hull", "fa-solid fa-microchip", "Code that bites back and runes on the core.",
    { tactical: { will: 1 }, superior: { will: 2 }, ultimate: { will: 3 } }, (e) => `+${e.will} starship Will.`),
  ...line("frame", "Structural Frame", "hull", "fa-solid fa-heart-pulse", "Cross bracing and a lot of welding.",
    { commercial: { hp: 5 }, tactical: { hp: 10 }, advanced: { hp: 20 }, superior: { hp: 30 }, elite: { hp: 45 }, ultimate: { hp: 60 }, paragon: { hp: 80 } },
    (e) => `+${e.hp} maximum hull.`),
  ...line("concierge", "VI Personality Patch", "hull", "fa-solid fa-face-smile-beam", "Firmware for the ship's virtual intelligence. It is now even more cheerful.",
    { tactical: { concierge: 1 }, superior: { concierge: 2 } }, (e) => `+${e.concierge} to the ship VI's checks when it takes a role.`, { requires: "concierge" }),
  ...line("targeting", "Targeting Computer", "weapons", "fa-solid fa-bullseye", "It knows where they will be.",
    { tactical: { attack: 1 }, superior: { attack: 2 }, ultimate: { attack: 3 } }, (e) => `+${e.attack} item bonus to starship weapon attacks.`),
  ...line("overcharger", "Weapon Overcharger", "weapons", "fa-solid fa-bolt", "More power per shot and more warning lights.",
    { tactical: { damage: 1 }, advanced: { damage: 2 }, superior: { damage: 3 }, elite: { damage: 4 }, ultimate: { damage: 5 }, paragon: { damage: 6 } },
    (e) => `+${e.damage} damage on every starship weapon.`),
  ...line("laser", "Laser Turret", "weapons", "fa-solid fa-gun", "A dorsal turret.",
    { commercial: laser("1d8+3"), tactical: laser("2d8+5"), advanced: laser("2d10+8"), superior: laser("3d10+9"), elite: laser("3d12+12"), ultimate: laser("4d12+14"), paragon: laser("5d12+16") },
    (e) => `Adds a weapon: ${e.weapon.damage} fire.`),
  ...line("missile", "Missile Launcher", "weapons", "fa-solid fa-rocket", "A rack of guided missiles under the wing.",
    { tactical: missile("2d10+5"), advanced: missile("3d8+8"), superior: missile("3d10+10"), elite: missile("4d10+12"), ultimate: missile("4d12+15"), paragon: missile("5d12+18") },
    (e) => `Adds a weapon: ${e.weapon.damage} piercing.`),
  ...line("flak", "Flak Cannon", "weapons", "fa-solid fa-burst", "Fills a patch of space with shrapnel.",
    { commercial: flak("1d6+2"), tactical: flak("2d6+4"), advanced: flak("2d8+6"), superior: flak("3d8+7"), elite: flak("3d10+9"), ultimate: flak("4d10+10"), paragon: flak("4d12+12") },
    (e) => `Adds an area weapon: ${e.weapon.damage} piercing.`),
  ...station("captain", "captain", "fa-solid fa-star", "Command Suite", "A holotable and a very good chair."),
  ...station("pilot", "pilot", "fa-solid fa-gamepad", "Flight Controls", "A yoke that answers before you ask."),
  ...station("engineer", "engineer", "fa-solid fa-screwdriver-wrench", "Engineering Rig", "Tools within reach of every conduit."),
  ...station("science-officer", "science officer", "fa-solid fa-satellite-dish", "Sensor Suite", "Wide-band arrays and a deep scan dish."),
  ...station("magic-officer", "magic officer", "fa-solid fa-wand-sparkles", "Arcane Conduit", "A spell engine wired into the hull."),
  ...station("gunner", "gunner", "fa-solid fa-crosshairs", "Gunner's Cradle", "Smart recoil mounts and a snug seat.")
].map((u) => ({ ...u, price: priceForLevel(u.level) }));

// Keys from v1.4.0 map to the nearest graded upgrade so installed upgrades keep working.
const LEGACY = {
  "armor-1": "plating-tactical", "armor-2": "plating-superior", "armor-3": "plating-ultimate",
  "shield-cap-1": "shield-cap-tactical", "shield-cap-2": "shield-cap-advanced", "shield-cap-3": "shield-cap-elite",
  "shield-regen-1": "shield-regen-tactical", "shield-regen-2": "shield-regen-superior",
  "reflex-1": "countermeasures-tactical", "reflex-2": "countermeasures-superior",
  "fortitude-1": "bulkheads-tactical", "fortitude-2": "bulkheads-superior",
  "will-1": "firewall-tactical", "will-2": "firewall-superior",
  "hull-1": "frame-commercial", "hull-2": "frame-tactical", "hull-3": "frame-superior", "hull-4": "frame-ultimate",
  "concierge-1": "concierge-tactical",
  "targeting-1": "targeting-tactical", "targeting-2": "targeting-superior", "targeting-3": "targeting-ultimate",
  "calibration-1": "overcharger-advanced", "calibration-2": "overcharger-elite",
  "turret-1": "laser-commercial", "turret-2": "laser-advanced", "turret-3": "laser-elite",
  "launcher-1": "missile-tactical", "launcher-2": "missile-superior",
  "scatter-1": "flak-commercial", "scatter-2": "flak-advanced"
};
for (const role of ["captain", "pilot", "engineer", "science-officer", "magic-officer", "gunner"]) {
  LEGACY[`${role}-1`] = `station-${role}-tactical`;
  LEGACY[`${role}-2`] = `station-${role}-superior`;
  LEGACY[`${role}-3`] = `station-${role}-ultimate`;
}

export const upgradeByKey = (key) => UPGRADES.find((u) => u.key === key) ?? UPGRADES.find((u) => u.key === LEGACY[key]) ?? null;

/** Short effect summary for lists. */
export function effectText(u) {
  const e = u.effects ?? {};
  const out = [];
  if (e.ac) out.push(`+${e.ac} AC`);
  if (e.hp) out.push(`+${e.hp} hull`);
  if (e.shieldsMax) out.push(`+${e.shieldsMax} shields`);
  if (e.shieldsRegen) out.push(`+${e.shieldsRegen} regen`);
  for (const s of ["fortitude", "reflex", "will"]) if (e[s]) out.push(`+${e[s]} ${s[0].toUpperCase()}${s.slice(1)}`);
  if (e.attack) out.push(`+${e.attack} weapon attacks`);
  if (e.damage) out.push(`+${e.damage} weapon damage`);
  if (e.weapon) out.push(`${e.weapon.name} ${e.weapon.damage}${e.weapon.damageType ? ` ${e.weapon.damageType}` : ""}${e.weapon.area ? " area" : ""}`);
  if (e.concierge) out.push(`+${e.concierge} ship VI`);
  for (const [r, v] of Object.entries(e.role ?? {})) out.push(`+${v} ${r.replace("-", " ")} checks`);
  return out.join(", ");
}

const bumpDamage = (dmg, n) => {
  const m = String(dmg ?? "").match(/^(.*?)([+-]\d+)?\s*$/);
  if (!m || !n) return dmg;
  const base = Number(m[2] ?? 0) + n;
  return `${m[1]}${base >= 0 ? "+" : ""}${base}`;
};

/**
 * The ship's statistics with its installed upgrades added.
 * Upgrades are stored as keys in ship.upgrades. The base numbers are never changed,
 * so loading a chapter profile or rebuilding a frame keeps every upgrade.
 */
export function applyUpgrades(ship) {
  if (!ship || !Array.isArray(ship.upgrades) || !ship.upgrades.length) return ship;
  const s = JSON.parse(JSON.stringify(ship));
  const totals = { ac: 0, hp: 0, shieldsMax: 0, shieldsRegen: 0, fortitude: 0, reflex: 0, will: 0, attack: 0, damage: 0, concierge: 0 };
  const role = {};
  const added = [];
  for (const entry of s.upgrades) {
    const u = upgradeByKey(entry?.key ?? entry);
    if (!u) continue;
    for (const k of Object.keys(totals)) totals[k] += Number(u.effects[k] ?? 0);
    for (const [r, v] of Object.entries(u.effects.role ?? {})) role[r] = Math.max(role[r] ?? 0, v);
    if (u.effects.weapon) added.push({ id: `upg-${u.group}`, attack: "gunner", upgrade: u.key, ...u.effects.weapon });
  }
  if (s.ac !== null && s.ac !== undefined) s.ac = Number(s.ac) + totals.ac;
  if (s.hp) s.hp = Number(s.hp) + totals.hp;
  if (totals.shieldsMax || totals.shieldsRegen) {
    s.shields = { max: Number(s.shields?.max ?? 0) + totals.shieldsMax, regen: Number(s.shields?.regen ?? 0) + totals.shieldsRegen };
  }
  s.saves ??= {};
  for (const k of ["fortitude", "reflex", "will"]) {
    if (totals[k] && s.saves[k] !== null && s.saves[k] !== undefined) s.saves[k] = Number(s.saves[k]) + totals[k];
  }
  s.weapons = [...(s.weapons ?? []), ...added].map((w) => (totals.damage ? { ...w, damage: bumpDamage(w.damage, totals.damage) } : w));
  if (totals.concierge && s.concierge) s.concierge = { ...s.concierge, bonus: Number(s.concierge.bonus ?? 7) + totals.concierge };
  s.upgradeBonus = { attack: totals.attack, role };
  return s;
}

/** Credits per point of hull at a port. Starship parts get pricier as ships get bigger. */
export const repairRate = (level) => Math.max(2, 2 * Math.max(0, Math.round(Number(level) || 0)) + 2);
