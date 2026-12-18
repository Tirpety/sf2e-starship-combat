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
  const { levels = {}, ...rest } = extra;
  extra = rest;
  return Object.entries(grades).map(([g, effects]) => ({
    key: `${group}-${g}`,
    name: `${name} (${G[g].label})`,
    baseName: name,
    grade: G[g].label,
    level: levels[g] ?? G[g].level,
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
  line(`station-${role}`, name, "stations", icon, blurb, { commercial: { role: { [role]: 1 } }, superior: { role: { [role]: 2 } }, ultimate: { role: { [role]: 3 } } }, (e) => `+${e.role[role]} item bonus to every check made at the ${label} station.`, { levels: { commercial: 3 } });

const laser = weapon("Laser Turret", "fire", false, ["tech"]);
const missile = weapon("Missile Launcher", "piercing", false, ["tech"]);
const flak = weapon("Flak Cannon", "piercing", true, ["area"]);
const railgun = weapon("Railgun", "piercing", false, ["tech"]);
const plasma = weapon("Plasma Cannon", "fire", false, ["tech"]);
const voidLance = weapon("Void Lance", "void", false, ["magic"]);

export const UPGRADES = [
  // Defenses
  ...line("plating", "Hull Plating", "defense", "fa-solid fa-shield", "Armour plates bolted over the weak spots.",
    { commercial: { ac: 1 }, superior: { ac: 2 }, ultimate: { ac: 3 } }, (e) => `+${e.ac} AC.`, { levels: { commercial: 4 } }),
  ...line("shield-cap", "Shield Capacitor", "defense", "fa-solid fa-circle-half-stroke", "Extra cells for the deflector.",
    { commercial: { shieldsMax: 2 }, tactical: { shieldsMax: 4 }, advanced: { shieldsMax: 6 }, superior: { shieldsMax: 8 }, elite: { shieldsMax: 10 }, ultimate: { shieldsMax: 13 }, paragon: { shieldsMax: 16 } },
    (e) => `+${e.shieldsMax} maximum shields.`, { levels: { tactical: 3, advanced: 6 } }),
  ...line("shield-regen", "Shield Recycler", "defense", "fa-solid fa-arrows-rotate", "Catches spent shield energy and feeds it back.",
    { commercial: { shieldsRegen: 1 }, tactical: { shieldsRegen: 2 }, advanced: { shieldsRegen: 3 }, superior: { shieldsRegen: 4 }, elite: { shieldsRegen: 5 }, ultimate: { shieldsRegen: 6 }, paragon: { shieldsRegen: 8 } },
    (e) => `Shields regenerate ${e.shieldsRegen} more each round.`, { levels: { commercial: 2, tactical: 4, advanced: 6 } }),
  ...line("countermeasures", "Countermeasure Suite", "defense", "fa-solid fa-wind", "Chaff and decoys on demand.",
    { commercial: { reflex: 1 }, superior: { reflex: 2 }, ultimate: { reflex: 3 } }, (e) => `+${e.reflex} starship Reflex.`, { levels: { commercial: 2 } }),
  ...line("point-defense", "Point-Defense Grid", "defense", "fa-solid fa-braille", "Tiny turrets that swat missiles and debris before they land.",
    { commercial: { shieldsMax: 1, shieldsRegen: 1 }, tactical: { shieldsMax: 2, shieldsRegen: 2 }, advanced: { shieldsMax: 3, shieldsRegen: 3 } },
    (e) => `+${e.shieldsMax} maximum shields and shields regenerate ${e.shieldsRegen} more each round.`, { levels: { commercial: 3, tactical: 5, advanced: 8 } }),
  ...line("crew-shielding", "Crew Shielding", "defense", "fa-solid fa-user-shield", "Lead-lined couches and warded cabin walls.",
    { commercial: { crewSaves: 1 }, tactical: { crewSaves: 2 }, superior: { crewSaves: 3 } },
    (e) => `+${e.crewSaves} item bonus to the crew's saves against threats during starship scenes.`, { levels: { commercial: 2, tactical: 6, superior: 12 } }),

  // Hull and systems
  ...line("bulkheads", "Sealed Bulkheads", "hull", "fa-solid fa-door-closed", "Blast doors that slam shut on their own.",
    { commercial: { fortitude: 1 }, superior: { fortitude: 2 }, ultimate: { fortitude: 3 } }, (e) => `+${e.fortitude} starship Fortitude.`, { levels: { commercial: 2 } }),
  ...line("firewall", "Hardened Firewall", "hull", "fa-solid fa-microchip", "Code that bites back and runes on the core.",
    { commercial: { will: 1 }, superior: { will: 2 }, ultimate: { will: 3 } }, (e) => `+${e.will} starship Will.`, { levels: { commercial: 3 } }),
  ...line("frame", "Structural Frame", "hull", "fa-solid fa-heart-pulse", "Cross bracing and a lot of welding.",
    { commercial: { hp: 5 }, tactical: { hp: 10 }, advanced: { hp: 20 }, superior: { hp: 30 }, elite: { hp: 45 }, ultimate: { hp: 60 }, paragon: { hp: 80 } },
    (e) => `+${e.hp} maximum hull.`, { levels: { tactical: 3, advanced: 6 } }),
  ...line("nanites", "Nanite Repair Swarm", "hull", "fa-solid fa-bugs", "Clouds of tiny welders crawl over the hull mid-fight.",
    { commercial: { repair: 1 }, tactical: { repair: 2 }, advanced: { repair: 3 }, superior: { repair: 5 } },
    (e) => `The ship regains ${e.repair} hull at the start of each round of a starship scene.`, { levels: { commercial: 3, tactical: 5, advanced: 7 } }),
  ...line("damage-control", "Damage Control Drones", "hull", "fa-solid fa-kit-medical", "Drones with patch kits that follow the engineer around.",
    { commercial: { patch: 2 }, tactical: { patch: 4 }, advanced: { patch: 6 } },
    (e) => `Hull repairs during a scene (like Patch Job) restore ${e.patch} more.`, { levels: { commercial: 2, tactical: 4, advanced: 6 } }),
  ...line("ai-core", "AI Core", "hull", "fa-solid fa-brain", "A smarter brain for the ship. A ship with no virtual intelligence gets one that can take an empty station (+5 to its checks).",
    { commercial: { concierge: 1 }, tactical: { concierge: 2, allsix: 1 }, advanced: { concierge: 3, allsix: 1 }, superior: { concierge: 4, allsix: 2 } },
    (e) => `+${e.concierge} to the ship VI's checks${e.allsix ? ` and +${e.allsix} to its Allsix bonus` : ""}.`, { levels: { commercial: 2, tactical: 4, advanced: 6, superior: 10 } }),

  // Weapons
  ...line("targeting", "Targeting Computer", "weapons", "fa-solid fa-bullseye", "It knows where they will be.",
    { commercial: { attack: 1 }, superior: { attack: 2 }, ultimate: { attack: 3 } }, (e) => `+${e.attack} item bonus to starship weapon attacks.`, { levels: { commercial: 2 } }),
  ...line("overcharger", "Weapon Overcharger", "weapons", "fa-solid fa-bolt", "More power per shot and more warning lights.",
    { commercial: { damage: 1 }, tactical: { damage: 2 }, advanced: { damage: 3 }, superior: { damage: 4 }, elite: { damage: 5 }, ultimate: { damage: 6 } },
    (e) => `+${e.damage} damage on every starship weapon.`, { levels: { commercial: 2, tactical: 4, advanced: 6 } }),
  ...line("laser", "Laser Turret", "weapons", "fa-solid fa-gun", "A dorsal turret.",
    { commercial: laser("1d8+3"), tactical: laser("2d8+5"), advanced: laser("2d10+8"), superior: laser("3d10+9"), elite: laser("3d12+12"), ultimate: laser("4d12+14"), paragon: laser("5d12+16") },
    (e) => `Adds a weapon: ${e.weapon.damage} fire.`, { levels: { tactical: 3, advanced: 6 } }),
  ...line("missile", "Missile Launcher", "weapons", "fa-solid fa-rocket", "A rack of guided missiles under the wing.",
    { commercial: missile("2d6+4"), tactical: missile("2d10+5"), advanced: missile("3d8+8"), superior: missile("3d10+10"), elite: missile("4d10+12"), ultimate: missile("4d12+15"), paragon: missile("5d12+18") },
    (e) => `Adds a weapon: ${e.weapon.damage} piercing.`, { levels: { commercial: 2, tactical: 4, advanced: 6 } }),
  ...line("flak", "Flak Cannon", "weapons", "fa-solid fa-burst", "Fills a patch of space with shrapnel.",
    { commercial: flak("1d6+2"), tactical: flak("2d6+4"), advanced: flak("2d8+6"), superior: flak("3d8+7"), elite: flak("3d10+9"), ultimate: flak("4d10+10"), paragon: flak("4d12+12") },
    (e) => `Adds an area weapon: ${e.weapon.damage} piercing.`, { levels: { commercial: 1, tactical: 3, advanced: 6 } }),
  ...line("railgun", "Railgun", "weapons", "fa-solid fa-grip-lines", "A spinal mag-rail that throws slugs at a silly speed.",
    { commercial: railgun("2d8+4"), tactical: railgun("2d12+6"), advanced: railgun("3d12+8") },
    (e) => `Adds a weapon: ${e.weapon.damage} piercing.`, { levels: { commercial: 3, tactical: 5, advanced: 8 } }),
  ...line("plasma", "Plasma Cannon", "weapons", "fa-solid fa-sun", "Hot, slow and very bright.",
    { commercial: plasma("3d6+4"), tactical: plasma("3d10+6"), advanced: plasma("4d10+8") },
    (e) => `Adds a weapon: ${e.weapon.damage} fire.`, { levels: { commercial: 4, tactical: 6, advanced: 9 } }),
  ...line("void-lance", "Void Lance", "weapons", "fa-solid fa-skull", "Salvaged Corpse Fleet tech. It hums when nobody is near it.",
    { commercial: voidLance("2d8+3"), tactical: voidLance("3d8+5") },
    (e) => `Adds a weapon: ${e.weapon.damage} void.`, { levels: { commercial: 3, tactical: 6 } }),

  // Crew stations
  ...station("captain", "captain", "fa-solid fa-star", "Command Suite", "A holotable and a very good chair."),
  ...station("pilot", "pilot", "fa-solid fa-gamepad", "Flight Controls", "A yoke that answers before you ask."),
  ...station("engineer", "engineer", "fa-solid fa-screwdriver-wrench", "Engineering Rig", "Tools within reach of every conduit."),
  ...station("science-officer", "science officer", "fa-solid fa-satellite-dish", "Sensor Suite", "Wide-band arrays and a deep scan dish."),
  ...station("magic-officer", "magic officer", "fa-solid fa-wand-sparkles", "Arcane Conduit", "A spell engine wired into the hull."),
  ...station("gunner", "gunner", "fa-solid fa-crosshairs", "Gunner's Cradle", "Smart recoil mounts and a snug seat.")
].map((u) => ({ ...u, price: priceForLevel(u.level) }));

// Keys from v1.4.0 map to the nearest graded upgrade so installed upgrades keep working.
const LEGACY = {
  "plating-tactical": "plating-commercial", "countermeasures-tactical": "countermeasures-commercial", "bulkheads-tactical": "bulkheads-commercial",
  "firewall-tactical": "firewall-commercial", "targeting-tactical": "targeting-commercial",
  "concierge-tactical": "ai-core-commercial", "concierge-superior": "ai-core-tactical",
  "armor-1": "plating-commercial", "armor-2": "plating-superior", "armor-3": "plating-ultimate",
  "shield-cap-1": "shield-cap-tactical", "shield-cap-2": "shield-cap-advanced", "shield-cap-3": "shield-cap-elite",
  "shield-regen-1": "shield-regen-tactical", "shield-regen-2": "shield-regen-superior",
  "reflex-1": "countermeasures-commercial", "reflex-2": "countermeasures-superior",
  "fortitude-1": "bulkheads-commercial", "fortitude-2": "bulkheads-superior",
  "will-1": "firewall-commercial", "will-2": "firewall-superior",
  "hull-1": "frame-commercial", "hull-2": "frame-tactical", "hull-3": "frame-superior", "hull-4": "frame-ultimate",
  "concierge-1": "ai-core-commercial",
  "targeting-1": "targeting-commercial", "targeting-2": "targeting-superior", "targeting-3": "targeting-ultimate",
  "calibration-1": "overcharger-advanced", "calibration-2": "overcharger-elite",
  "turret-1": "laser-commercial", "turret-2": "laser-advanced", "turret-3": "laser-elite",
  "launcher-1": "missile-tactical", "launcher-2": "missile-superior",
  "scatter-1": "flak-commercial", "scatter-2": "flak-advanced"
};
for (const role of ["captain", "pilot", "engineer", "science-officer", "magic-officer", "gunner"]) {
  LEGACY[`${role}-1`] = `station-${role}-commercial`;
  LEGACY[`station-${role}-tactical`] = `station-${role}-commercial`;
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
  if (e.allsix) out.push(`+${e.allsix} Allsix`);
  if (e.repair) out.push(`${e.repair} hull per round`);
  if (e.patch) out.push(`+${e.patch} to hull repairs`);
  if (e.crewSaves) out.push(`+${e.crewSaves} crew saves`);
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
  const totals = { ac: 0, hp: 0, shieldsMax: 0, shieldsRegen: 0, fortitude: 0, reflex: 0, will: 0, attack: 0, damage: 0, concierge: 0, allsix: 0, repair: 0, patch: 0, crewSaves: 0 };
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
  if (totals.concierge || totals.allsix) {
    // A ship with no VI gets a basic one from its AI Core.
    const base = s.concierge ?? { enabled: true, bonus: 5, allsix: 0 };
    s.concierge = { ...base, enabled: base.enabled !== false, bonus: Number(base.bonus ?? 5) + totals.concierge, allsix: Number(base.allsix ?? 0) + totals.allsix };
  }
  s.upgradeBonus = { attack: totals.attack, role, repair: totals.repair, patch: totals.patch, crewSaves: totals.crewSaves };
  return s;
}

/** Credits per point of hull at a port. Starship parts get pricier as ships get bigger. */
export const repairRate = (level) => Math.max(2, 2 * Math.max(0, Math.round(Number(level) || 0)) + 2);
