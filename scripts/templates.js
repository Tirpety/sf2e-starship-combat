// Starship templates. Stats come from the GM Core "Building Creatures" tables,
// as GM Core's "Designing Player Starships" and "Designing Threats" advise.
// Every template scales to any level from -1 to 20.

const L = (lvl) => Math.max(-1, Math.min(20, Math.round(Number(lvl) || 0))) + 1; // index into the tables

// [extreme, high, moderate, low]
const AC = [
  [18, 15, 14, 12], [19, 16, 15, 13], [19, 16, 15, 13], [21, 18, 17, 15], [22, 19, 18, 16], [24, 21, 20, 18],
  [25, 22, 21, 19], [27, 24, 23, 21], [28, 25, 24, 22], [30, 27, 26, 24], [31, 28, 27, 25], [33, 30, 29, 27],
  [34, 31, 30, 28], [36, 33, 32, 30], [37, 34, 33, 31], [39, 36, 35, 33], [40, 37, 36, 34], [42, 39, 38, 36],
  [43, 40, 39, 37], [45, 42, 41, 39], [46, 43, 42, 40], [48, 45, 44, 42]
];
// [extreme, high, moderate, low, terrible]
const SAVE = [
  [9, 8, 5, 2, 0], [10, 9, 6, 3, 1], [11, 10, 7, 4, 2], [12, 11, 8, 5, 3], [14, 12, 9, 6, 4], [15, 14, 11, 8, 6],
  [17, 15, 12, 9, 7], [18, 17, 14, 11, 8], [20, 18, 15, 12, 10], [21, 19, 16, 13, 11], [23, 21, 18, 15, 12],
  [24, 22, 19, 16, 14], [26, 24, 21, 18, 15], [27, 25, 22, 19, 16], [29, 26, 23, 20, 18], [30, 28, 25, 22, 19],
  [32, 29, 26, 23, 20], [33, 30, 28, 25, 22], [35, 32, 29, 26, 23], [36, 33, 30, 27, 24], [38, 35, 32, 29, 26],
  [39, 36, 33, 30, 27]
];
// [high, moderate, low] (middle of each range)
const HP = [
  [9, 8, 6], [19, 15, 12], [25, 20, 15], [38, 30, 23], [56, 45, 34], [75, 60, 45], [94, 75, 56], [119, 95, 71],
  [144, 115, 86], [169, 135, 101], [194, 155, 116], [219, 175, 131], [244, 195, 146], [269, 215, 161],
  [294, 235, 176], [319, 255, 191], [344, 275, 206], [369, 295, 221], [394, 315, 236], [419, 335, 251],
  [444, 355, 266], [469, 375, 281]
];
// Resistances [max, min] used for shields
const RES = [
  [1, 1], [3, 1], [3, 2], [5, 2], [6, 3], [7, 4], [8, 4], [9, 5], [10, 5], [11, 6], [12, 6], [13, 7], [14, 7],
  [15, 8], [16, 8], [17, 9], [18, 9], [19, 9], [19, 10], [20, 10], [21, 11], [22, 11]
];
// Strike attack [extreme, high, moderate, low]
const ATK = [
  [10, 8, 6, 4], [10, 8, 6, 4], [11, 9, 7, 5], [13, 11, 9, 7], [14, 12, 10, 8], [16, 14, 12, 9], [17, 15, 13, 11],
  [19, 17, 15, 12], [20, 18, 16, 13], [22, 20, 18, 15], [23, 21, 19, 16], [25, 23, 21, 17], [27, 24, 22, 19],
  [28, 26, 24, 20], [29, 27, 25, 21], [31, 29, 27, 23], [32, 30, 28, 24], [34, 31, 29, 25], [35, 33, 31, 27],
  [37, 34, 32, 28], [38, 36, 34, 29], [40, 37, 35, 31]
];
// Strike damage [high, moderate, low]
const DMG = [
  ["1d6+1", "1d4+1", "1d4"], ["1d6+3", "1d6+2", "1d4+2"], ["1d8+4", "1d6+3", "1d4+3"], ["1d10+6", "1d8+4", "1d6+3"],
  ["1d10+7", "1d8+6", "1d6+5"], ["2d8+5", "2d6+5", "2d4+4"], ["2d8+7", "2d6+6", "2d4+6"], ["2d8+9", "2d6+8", "2d4+7"],
  ["2d10+9", "2d8+8", "2d6+6"], ["2d10+11", "2d8+9", "2d6+8"], ["2d10+13", "2d8+11", "2d6+9"], ["2d12+13", "2d10+11", "2d6+10"],
  ["2d12+15", "2d10+12", "2d8+10"], ["3d10+14", "3d8+12", "3d6+10"], ["3d10+16", "3d8+13", "3d6+11"], ["3d10+18", "3d8+15", "3d6+12"],
  ["3d12+17", "3d10+14", "3d6+14"], ["3d12+18", "3d10+15", "3d6+15"], ["3d12+19", "3d10+16", "3d6+16"], ["3d12+20", "3d10+17", "3d6+17"],
  ["4d10+20", "4d8+17", "4d6+14"], ["4d10+22", "4d8+19", "4d6+15"]
];
// Skills [extreme, high, moderate, low]
const SKILL = [
  [8, 5, 4, 2], [9, 6, 5, 3], [10, 7, 6, 4], [11, 8, 7, 5], [13, 10, 9, 7], [15, 12, 10, 8], [16, 13, 12, 9],
  [18, 15, 13, 11], [20, 17, 15, 12], [21, 18, 16, 13], [23, 20, 18, 15], [25, 22, 19, 16], [26, 23, 21, 17],
  [28, 25, 22, 19], [30, 27, 24, 20], [31, 28, 25, 21], [33, 30, 27, 23], [35, 32, 28, 24], [36, 33, 30, 25],
  [38, 35, 31, 27], [40, 37, 33, 28], [41, 38, 34, 29]
];
const SIMPLE_DC = [13, 14, 15, 16, 18, 19, 20, 22, 23, 24, 26, 27, 28, 30, 31, 32, 34, 35, 36, 38, 39, 40];

const T = { extreme: 0, high: 1, moderate: 2, low: 3, terrible: 4 };
const hpT = { high: 0, moderate: 1, low: 2 };
const dmgT = { high: 0, moderate: 1, low: 2 };

const ART = "modules/sf2e-starship-combat/assets/ships";
const ALL_ROLES = ["captain", "engineer", "gunner", "gunner", "magic-officer", "pilot", "science-officer"];

/** Frame templates. Tiers are table columns. */
export const TEMPLATES = [
  {
    key: "fighter", label: "Fighter", img: "fighter.webp", size: "huge",
    blurb: "Small and quick. Hard to hit and easy to break. Often flies in packs.",
    ac: "extreme", saves: { fortitude: "low", reflex: "high", will: null }, hp: "low", shields: "min",
    roles: ["pilot", "gunner"],
    weapons: [{ id: "cannon", name: "Laser Cannon", dmg: "moderate", type: "fire" }],
    threat: { skill: "piloting", skillTier: "high", step: "dogfight" }
  },
  {
    key: "shuttle", label: "Shuttle", img: "shuttle.webp", size: "huge",
    blurb: "A short-haul ferry. Thin hull and a single light gun if any.",
    ac: "moderate", saves: { fortitude: "moderate", reflex: "moderate", will: null }, hp: "low", shields: "min",
    roles: ["pilot", "engineer", "gunner", "science-officer"],
    weapons: [{ id: "light", name: "Light Turret", dmg: "low", type: "piercing" }],
    threat: { skill: "piloting", skillTier: "moderate", step: "dogfight" }
  },
  {
    key: "explorer", label: "Explorer", img: "explorer.webp", size: "grg",
    blurb: "A balanced crew ship with room for every role. The Nova Rush is one.",
    ac: "moderate", saves: { fortitude: "high", reflex: "moderate", will: "low" }, hp: "high", shields: "max",
    roles: ALL_ROLES,
    weapons: [
      { id: "missile", name: "Missile Launcher", dmg: "high", type: "fire", traits: ["tech"] },
      { id: "turret", name: "Machine Turret", dmg: "high", type: "piercing", traits: ["area"], area: true }
    ],
    threat: { skill: "computers", skillTier: "high", step: "scan" }
  },
  {
    key: "transport", label: "Transport", img: "transport.webp", size: "grg",
    blurb: "A slow hauler with a thick hull and strong shields. Not built to dodge.",
    ac: "low", saves: { fortitude: "extreme", reflex: "low", will: null }, hp: "high", shields: "max",
    roles: ["captain", "engineer", "gunner", "pilot", "science-officer"],
    weapons: [{ id: "pd", name: "Point Defense Gun", dmg: "low", type: "piercing", traits: ["area"], area: true }],
    threat: { skill: "piloting", skillTier: "moderate", step: "scan" }
  },
  {
    key: "cruiser", label: "Cruiser", img: "cruiser.webp", size: "grg",
    blurb: "A warship built around one big gun and a sharp crew. The Amaranth is one.",
    ac: "high", saves: { fortitude: "high", reflex: "low", will: null }, hp: "moderate", shields: "min",
    roles: ALL_ROLES,
    weapons: [{ id: "beam", name: "Heavy Beam", dmg: "high", type: "fire" }],
    threat: { skill: "arcana", skillTier: "extreme", step: "scan" }
  },
  {
    key: "battleship", label: "Battleship", img: "battleship.webp", size: "grg",
    blurb: "A flying fortress. Huge hull, heavy shields and two batteries. Too big to turn quickly.",
    ac: "high", saves: { fortitude: "extreme", reflex: "terrible", will: null }, hp: "high", shields: "max",
    roles: ALL_ROLES,
    weapons: [
      { id: "battery", name: "Main Battery", dmg: "high", type: "fire" },
      { id: "flak", name: "Flak Screen", dmg: "low", type: "piercing", traits: ["area"], area: true }
    ],
    threat: { skill: "computers", skillTier: "high", step: "scan", actions: 3, extraStrike: "flak" }
  },
  {
    key: "drone-swarm", label: "Drone Swarm", img: "drone-swarm.webp", size: "grg", threatOnly: true,
    blurb: "Sensor drones that raise an alert and snipe at what they find. Pair with an Alert counter.",
    ac: "high", saves: { fortitude: "low", reflex: "moderate", will: null }, hp: "low", shields: "none",
    weapons: [{ id: "zap", name: "Drone Beam", dmg: "moderate", type: "electricity" }],
    threat: { skill: "perception", skillTier: "extreme", step: "alert" }
  },
  {
    key: "debris-field", label: "Debris Field (hazard)", img: "debris.webp", size: "grg", threatOnly: true, hazard: true,
    blurb: "Rocks or wreckage that batter every ship each round. A pilot can dodge it.",
    ac: null, saves: { fortitude: null, reflex: null, will: null }, hp: null, shields: "none",
    weapons: [],
    threat: { skill: "stealth", skillTier: "low", step: "hazard" }
  }
];

/** Build a ship definition from a template at a level. kind is "player" or "threat". */
export function buildFromTemplate(key, level, kind, name) {
  const t = TEMPLATES.find((x) => x.key === key);
  if (!t) return null;
  const i = L(level);
  const lvl = i - 1;
  const isThreat = kind === "threat" || t.threatOnly;
  const save = (tier) => (tier ? SAVE[i][T[tier]] : null);
  const shields = t.shields === "max" ? RES[i][0] : t.shields === "min" ? RES[i][1] : 0;
  const ship = {
    key: `custom-${key}-${Math.random().toString(36).slice(2, 8)}`,
    name: name || t.label,
    kind: isThreat ? "threat" : "player",
    img: `${ART}/${t.img}`,
    size: t.size,
    level: lvl,
    template: { key, level: lvl },
    description: `<p>${t.blurb}</p><p><em>Built from the ${t.label} template at level ${lvl}.</em></p>`,
    ac: t.ac ? AC[i][T[t.ac]] : null,
    saves: { fortitude: save(t.saves.fortitude), reflex: save(t.saves.reflex), will: save(t.saves.will) },
    hp: t.hp ? HP[i][hpT[t.hp]] : 0,
    shields: { max: shields, regen: shields },
    weapons: t.weapons.map((w) => ({
      id: w.id,
      name: w.name,
      actions: isThreat ? 1 : 2,
      attack: isThreat ? ATK[i][T.high] : "gunner",
      traits: w.traits ?? [],
      damage: DMG[i][dmgT[w.dmg]],
      damageType: w.type ?? "",
      area: !!w.area
    })),
    abilities: []
  };
  if (t.hazard) ship.hazard = true;

  if (!isThreat) {
    ship.roles = [...t.roles];
    ship.concierge = { enabled: false, bonus: SKILL[i][T.moderate], allsix: 1 };
    return ship;
  }

  const th = t.threat;
  const mod = SKILL[i][T[th.skillTier]];
  ship.initiative = { skill: th.skill, mod };
  ship.skills = { [th.skill]: mod };
  if (th.skill !== "piloting" && !t.hazard) ship.skills.piloting = SKILL[i][T.moderate];
  const first = ship.weapons[0]?.id;
  const steps = [];
  let text = "";
  if (th.step === "dogfight") {
    steps.push({ name: "Dogfight", type: "check", skill: th.skill, vs: "pilotDC", effects: { criticalSuccess: "ship:offGuard", success: "ship:offGuard" } });
    text = "It dogfights with a Piloting check against the Piloting DC of the PC in the pilot role. On a success the crew's starship is off-guard until the end of the round. Then it fires.";
  } else if (th.step === "scan") {
    steps.push({ name: "Target Lock", type: "check", skill: th.skill, vs: "shipWill", effects: { criticalSuccess: "ship:offGuard", success: "ship:offGuard" } });
    text = "It scans the crew's starship against its Will DC. On a success that ship is off-guard until the end of the round. Then it fires.";
  } else if (th.step === "alert") {
    steps.push({ name: "Sensor Sweep", type: "check", skill: th.skill, vs: "shipReflex", effects: { criticalSuccess: `points:alert+2; fire:${first}`, success: `points:alert+1; fire:${first}` } });
    text = "The swarm sweeps for intruders against the crew starship's Reflex DC. On a success it gains 1 Alert Point (2 on a critical success) and fires. Give the scene a counter with the key alert.";
  } else if (th.step === "hazard") {
    steps.push({ name: "Battering Debris", type: "save", save: "reflex", dc: SIMPLE_DC[i], basic: true, damage: DMG[i][dmgT.moderate], damageType: "bludgeoning", allShips: true, skipIf: "avoid" });
    text = `The field batters all starships (DC ${SIMPLE_DC[i]} basic Reflex save). A crew ship that used an avoid action is unharmed.`;
  }
  if (first && th.step !== "alert" && th.step !== "hazard") steps.push({ name: ship.weapons[0].name, type: "strike", weapon: first });
  if (th.extraStrike) steps.push({ name: ship.weapons.find((w) => w.id === th.extraStrike)?.name ?? "Strike", type: "strike", weapon: th.extraStrike });
  ship.routine = { actions: th.actions ?? (t.hazard ? 1 : 2), text, steps };
  return ship;
}

export const TEMPLATE_TABLE_NOTE =
  "Stats come from the GM Core creature tables at the chosen level. Weapons on crew ships use the gunner's own attack. Threat weapons use the high attack bonus.";
