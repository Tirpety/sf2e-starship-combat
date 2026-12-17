// Starship upgrades the crew can buy at a shipyard, and port repairs.
// The SF2e books have no price list for cinematic starship upgrades, so this catalog is homebrew.
// Prices follow the permanent item price for the upgrade's level (GM Core, Treasure by Level) in credits.
// One upgrade per group is installed. Buying a higher tier in a group trades the old one in.

/** Credits for a permanent item of each level (-1 to 20). */
export const LEVEL_PRICE = {
  "-1": 50, 0: 100, 1: 200, 2: 350, 3: 600, 4: 1000, 5: 1600, 6: 2500, 7: 3600, 8: 5000, 9: 7000, 10: 9000,
  11: 13000, 12: 20000, 13: 30000, 14: 45000, 15: 65000, 16: 100000, 17: 150000, 18: 240000, 19: 400000, 20: 700000
};
export const priceForLevel = (level) => LEVEL_PRICE[String(Math.max(-1, Math.min(20, Math.round(Number(level) || 0))))];

export const CATEGORIES = {
  defense: { label: "Defenses", icon: "fa-solid fa-shield-halved" },
  hull: { label: "Hull and systems", icon: "fa-solid fa-cubes" },
  weapons: { label: "Weapons", icon: "fa-solid fa-crosshairs" },
  stations: { label: "Crew stations", icon: "fa-solid fa-user-astronaut" }
};

const tiers = (group, category, icon, list) =>
  list.map(([key, name, level, effects, text], i) => ({ key, name, level, group, tier: i + 1, category, icon, effects, text }));

const station = (role, label, icon, names) =>
  tiers(`station-${role}`, "stations", icon, [
    [`${role}-1`, names[0], 3, { role: { [role]: 1 } }, `+1 item bonus to every check made at a ${label} station.`],
    [`${role}-2`, names[1], 9, { role: { [role]: 2 } }, `+2 item bonus to every check made at a ${label} station.`],
    [`${role}-3`, names[2], 17, { role: { [role]: 3 } }, `+3 item bonus to every check made at a ${label} station.`]
  ]);

export const UPGRADES = [
  ...tiers("armor", "defense", "fa-solid fa-shield", [
    ["armor-1", "Reinforced Plating", 2, { ac: 1 }, "Bolted ceramic plates over the weak spots. +1 AC."],
    ["armor-2", "Ablative Hull Weave", 8, { ac: 2 }, "A woven skin that burns away instead of the ship. +2 AC."],
    ["armor-3", "Phase-Laminate Armor", 15, { ac: 3 }, "Layers that flicker half a step out of phase when hit. +3 AC."]
  ]),
  ...tiers("shield-cap", "defense", "fa-solid fa-circle-half-stroke", [
    ["shield-cap-1", "Shield Capacitor Bank", 2, { shieldsMax: 3 }, "Extra cells for the deflector. +3 maximum shields."],
    ["shield-cap-2", "Twin-Phase Emitters", 7, { shieldsMax: 6 }, "A second emitter ring tuned off-beat from the first. +6 maximum shields."],
    ["shield-cap-3", "Lattice Deflector Grid", 13, { shieldsMax: 10 }, "The whole hull hums as one shield. +10 maximum shields."]
  ]),
  ...tiers("shield-regen", "defense", "fa-solid fa-arrows-rotate", [
    ["shield-regen-1", "Field Recycler", 3, { shieldsRegen: 2 }, "Catches spent shield energy and feeds it back. Shields regenerate 2 more each round."],
    ["shield-regen-2", "Harmonic Recycler", 10, { shieldsRegen: 4 }, "Resonant coils that never quite go quiet. Shields regenerate 4 more each round."]
  ]),
  ...tiers("reflex", "defense", "fa-solid fa-wind", [
    ["reflex-1", "Chaff Launchers", 3, { reflex: 1 }, "Clouds of glittering junk on demand. +1 starship Reflex."],
    ["reflex-2", "Ghost Decoys", 9, { reflex: 2 }, "Drones that paint a second ship on every sensor. +2 starship Reflex."]
  ]),
  ...tiers("fortitude", "hull", "fa-solid fa-door-closed", [
    ["fortitude-1", "Sealed Compartments", 2, { fortitude: 1 }, "Blast doors that slam shut on their own. +1 starship Fortitude."],
    ["fortitude-2", "Redundant Systems", 8, { fortitude: 2 }, "Two of everything that matters. +2 starship Fortitude."]
  ]),
  ...tiers("will", "hull", "fa-solid fa-microchip", [
    ["will-1", "Hardened Firewall", 4, { will: 1 }, "Code that bites back. +1 starship Will."],
    ["will-2", "Warded Core", 10, { will: 2 }, "Runes etched into the computer core keep minds and malware out. +2 starship Will."]
  ]),
  ...tiers("hull", "hull", "fa-solid fa-heart-pulse", [
    ["hull-1", "Bulkhead Bracing", 1, { hp: 5 }, "Cross beams and a lot of welding. +5 maximum hull."],
    ["hull-2", "Structural Lattice", 5, { hp: 15 }, "A load-bearing frame grown in zero-g. +15 maximum hull."],
    ["hull-3", "Nanite Hull Mesh", 11, { hp: 30 }, "Tiny machines that hold the ship together out of spite. +30 maximum hull."],
    ["hull-4", "Living Keel", 17, { hp: 50 }, "A biotech spine that grows back what breaks. +50 maximum hull."]
  ]),
  {
    key: "concierge-1",
    name: "Concierge Personality Patch",
    level: 4,
    group: "concierge",
    tier: 1,
    category: "hull",
    icon: "fa-solid fa-face-smile-beam",
    effects: { concierge: 2 },
    text: "A firmware update for the ship's virtual intelligence. It is now even more cheerful. +2 to the ship VI's checks when it takes a role.",
    requires: "concierge"
  },
  ...tiers("targeting", "weapons", "fa-solid fa-bullseye", [
    ["targeting-1", "Targeting Array", 4, { attack: 1 }, "A better scope for every gun. +1 item bonus to starship weapon attacks."],
    ["targeting-2", "Predictive Fire Control", 10, { attack: 2 }, "It knows where they will be. +2 item bonus to starship weapon attacks."],
    ["targeting-3", "Precog Gun Deck", 16, { attack: 3 }, "Gunners swear it fires a moment early. +3 item bonus to starship weapon attacks."]
  ]),
  ...tiers("calibration", "weapons", "fa-solid fa-bolt", [
    ["calibration-1", "Overcharged Capacitors", 5, { damage: 2 }, "More power per shot and a lot of warning lights. +2 damage on every starship weapon."],
    ["calibration-2", "Focused Emitters", 11, { damage: 4 }, "Tighter beams and harder slugs. +4 damage on every starship weapon."]
  ]),
  ...tiers("weapon-turret", "weapons", "fa-solid fa-gun", [
    ["turret-1", "Light Laser Turret", 1, { weapon: { name: "Light Laser Turret", actions: 2, damage: "1d6+2", damageType: "fire", traits: ["tech"], area: false } }, "A small turret on the dorsal hull. Adds a weapon: 1d6+2 fire."],
    ["turret-2", "Heavy Laser Turret", 6, { weapon: { name: "Heavy Laser Turret", actions: 2, damage: "2d8+6", damageType: "fire", traits: ["tech"], area: false } }, "A big turret on the dorsal hull. Adds a weapon: 2d8+6 fire."],
    ["turret-3", "Plasma Lance", 12, { weapon: { name: "Plasma Lance", actions: 2, damage: "3d10+10", damageType: "fire", traits: ["tech"], area: false } }, "A spinal plasma cannon. Adds a weapon: 3d10+10 fire."]
  ]),
  ...tiers("weapon-launcher", "weapons", "fa-solid fa-rocket", [
    ["launcher-1", "Missile Rack", 4, { weapon: { name: "Missile Rack", actions: 2, damage: "2d6+5", damageType: "piercing", traits: ["tech"], area: false } }, "Six missiles in a box under the wing. Adds a weapon: 2d6+5 piercing."],
    ["launcher-2", "Torpedo Bay", 10, { weapon: { name: "Torpedo Bay", actions: 2, damage: "3d8+9", damageType: "fire", traits: ["tech"], area: false } }, "Slow and huge and hard to argue with. Adds a weapon: 3d8+9 fire."]
  ]),
  ...tiers("weapon-scatter", "weapons", "fa-solid fa-burst", [
    ["scatter-1", "Flak Cannon", 3, { weapon: { name: "Flak Cannon", actions: 2, damage: "1d8+3", damageType: "piercing", traits: ["area"], area: true } }, "Fills a patch of space with shrapnel. Adds an area weapon: 1d8+3 piercing."],
    ["scatter-2", "Arc Projector", 9, { weapon: { name: "Arc Projector", actions: 2, damage: "2d8+7", damageType: "electricity", traits: ["area"], area: true } }, "Chain lightning between every nearby hull. Adds an area weapon: 2d8+7 electricity."]
  ]),
  ...station("captain", "captain", "fa-solid fa-star", ["Command Deck Suite", "Tactical Holotable", "Admiral's Throne"]),
  ...station("pilot", "pilot", "fa-solid fa-gamepad", ["Responsive Yoke", "Neural Flight Link", "Gravity Glove Controls"]),
  ...station("engineer", "engineer", "fa-solid fa-screwdriver-wrench", ["Engine Tuning Rig", "Drone Repair Bay", "Singularity Tap"]),
  ...station("science-officer", "science officer", "fa-solid fa-satellite-dish", ["Wide-Band Sensor Suite", "Deep Scan Array", "Omniscope"]),
  ...station("magic-officer", "magic officer", "fa-solid fa-wand-sparkles", ["Arcane Conduit", "Spell Engine Focus", "Leyline Keel"]),
  ...station("gunner", "gunner", "fa-solid fa-crosshairs", ["Gunner's Cradle", "Smart Recoil Mounts", "Hunter-Killer Sights"])
].map((u) => ({ ...u, price: priceForLevel(u.level) }));

export const upgradeByKey = (key) => UPGRADES.find((u) => u.key === key) ?? null;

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
