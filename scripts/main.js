/**
 * SF2e Starship Scenes
 * Cinematic starship scenes for Starfinder 2e in Foundry VTT v14.
 * Ships are vehicle actors with starship data in flags. Shields live in the actor's temporary HP.
 * Crew checks roll through the PC's own statistics. Every change runs on the GM's client.
 */
import { SHIPS, SCENES, DATA_VERSION } from "./data.js";
import { TEMPLATES, buildFromTemplate, TEMPLATE_TABLE_NOTE } from "./templates.js";
import { RULES_VERSION, RULES_NAME, rulesPages, actionHTML } from "./rules.js";
import { UPGRADES, CATEGORIES, upgradeByKey, effectText, applyUpgrades, repairRate } from "./upgrades.js";

const MOD = "sf2e-starship-combat";
const FOLDER_NAME = "Guilt of the Grave World: Starships";
const FOLDER_COLOR = "#3a6f8f";
const SOCKET = `module.${MOD}`;
const DEGREES = ["criticalFailure", "failure", "success", "criticalSuccess"];
const DEGREE_LABEL = { criticalFailure: "Critical Failure", failure: "Failure", success: "Success", criticalSuccess: "Critical Success" };

const ROLE_LABELS = {
  captain: "Captain",
  engineer: "Engineer",
  gunner: "Gunner",
  "magic-officer": "Magic Officer",
  pilot: "Pilot",
  "science-officer": "Science Officer"
};
const ROLE_ICONS = {
  captain: "fa-solid fa-star",
  engineer: "fa-solid fa-screwdriver-wrench",
  gunner: "fa-solid fa-crosshairs",
  "magic-officer": "fa-solid fa-wand-sparkles",
  pilot: "fa-solid fa-gamepad",
  "science-officer": "fa-solid fa-satellite-dish"
};
const VS_LABELS = {
  shipWill: "Starship Will DC",
  shipReflex: "Starship Reflex DC",
  shipFortitude: "Starship Fortitude DC",
  pilotDC: "Pilot's Piloting DC",
  roleWill: "Will DC of a random role",
  ac: "Starship AC"
};
const CONCIERGE = "concierge";

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fu = () => foundry.utils;
const clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
const num = (v, d = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};
const optNum = (v) => (v === "" || v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));
const signed = (n) => (n >= 0 ? `+${n}` : `${n}`);
const slug = (s) => String(s ?? "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const toArray = (o) => (Array.isArray(o) ? o : o && typeof o === "object" ? Object.keys(o).sort((a, b) => a - b).map((k) => o[k]) : []);
const actionGlyph = (a) => (a === "free" ? "free" : a === "aura" ? "aura" : `${a}`);

function skillLabel(key) {
  if (!key) return "";
  if (key === "perception") return "Perception";
  if (key.startsWith("lore:")) return key.slice(5);
  const cfg = globalThis.CONFIG?.PF2E?.skills?.[key];
  const raw = typeof cfg === "string" ? cfg : cfg?.label;
  const loc = raw ? game.i18n?.localize?.(raw) : null;
  if (loc && loc !== raw) return loc;
  return key.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function degreeOf(total, d20, dc) {
  let d = total >= dc + 10 ? 3 : total >= dc ? 2 : total <= dc - 10 ? 0 : 1;
  if (d20 === 20) d = Math.min(3, d + 1);
  if (d20 === 1) d = Math.max(0, d - 1);
  return d;
}

function d20Of(roll) {
  const die = roll?.dice?.[0];
  return die?.results?.find((r) => r.active !== false)?.result ?? die?.total ?? null;
}

/** Parse "arcana 14, piloting +12" into { arcana: 14, piloting: 12 }. */
function parseSkillMap(text) {
  const out = {};
  for (const part of String(text ?? "").split(",")) {
    const m = part.trim().match(/^(.+?)\s*([+-]?\d+)$/);
    if (!m) continue;
    const name = m[1].trim();
    const key = name.toLowerCase().startsWith("lore:") ? `lore:${name.slice(5).trim()}` : / lore$/i.test(name) ? `lore:${name}` : slug(name);
    out[key] = Number(m[2]);
  }
  return out;
}
const skillMapText = (map) => Object.entries(map ?? {}).map(([k, v]) => `${k.startsWith("lore:") ? k : k} ${signed(v)}`).join(", ");

/** Parse "piloting 15, perception 18" into [{skill, dc}]. */
function parseChecks(text) {
  const out = [];
  for (const part of String(text ?? "").split(",")) {
    const m = part.trim().match(/^(.+?)\s*(?:DC\s*)?(\d+)$/i);
    if (!m) continue;
    const name = m[1].trim();
    const skill = name.toLowerCase().startsWith("lore:") ? `lore:${name.slice(5).trim()}` : / lore$/i.test(name) ? `lore:${name}` : slug(name);
    out.push({ skill, dc: Number(m[2]) });
  }
  return out;
}
const checksText = (checks) => (checks ?? []).map((c) => `${c.skill} ${c.dc}`).join(", ");

/* ------------------------------------------------------------------ */
/* Data access                                                         */
/* ------------------------------------------------------------------ */

/** The stored ship data, without upgrades. Use this when writing the flag back. */
const rawShipOf = (actor) => actor?.getFlag?.(MOD, "ship") ?? null;
/** The ship as it plays: stored data plus installed upgrades. */
const shipOf = (actor) => applyUpgrades(rawShipOf(actor));
const isShip = (actor) => !!shipOf(actor);
const allShips = () => game.actors.filter((a) => isShip(a));
const shipByKey = (key) => game.actors.find((a) => shipOf(a)?.key === key) ?? null;
const getState = () => {
  const s = game.settings.get(MOD, "state");
  return s && s.sceneKey ? clone(s) : null;
};
// Lists are stored as { list: [...] } in Object settings. Array settings are not reliable across Foundry versions.
function getList(key) {
  let v;
  try {
    v = game.settings.get(MOD, key);
  } catch (err) {
    console.warn(`${MOD} | could not read ${key}`, err);
    return [];
  }
  const list = Array.isArray(v) ? v : Array.isArray(v?.list) ? v.list : [];
  return clone(list) ?? [];
}
const setList = (key, list) => game.settings.set(MOD, key, { list: clone(list) ?? [] });
const getScenes = () => getList("scenes");

function hpOf(actor) {
  const hp = actor?.system?.attributes?.hp ?? {};
  return { value: num(hp.value), max: num(hp.max), temp: num(hp.temp) };
}

function statusOf(state, id) {
  state.statuses ??= {};
  state.statuses[id] ??= { offGuard: false, acBonus: 0, frightened: 0 };
  return state.statuses[id];
}

function effectiveAC(actor, state) {
  const ship = shipOf(actor);
  if (!ship || ship.ac === null || ship.ac === undefined) return null;
  const st = state?.statuses?.[actor.id] ?? {};
  return num(ship.ac) + num(st.acBonus) - (st.offGuard ? 2 : 0) - num(st.frightened);
}

const shipDC = (actor, save) => {
  const v = shipOf(actor)?.saves?.[save];
  return v === null || v === undefined ? null : 10 + num(v);
};

function crewActor(state, slot) {
  const r = state?.roles?.find((x) => x.slot === slot);
  if (!r?.actorId || r.actorId === CONCIERGE) return null;
  return game.actors.get(r.actorId) ?? null;
}

function canControlSlot(state, slot) {
  if (game.user.isGM) return true;
  const r = state?.roles?.find((x) => x.slot === slot);
  if (!r?.actorId) return false;
  if (r.actorId === CONCIERGE) return true;
  return !!game.actors.get(r.actorId)?.isOwner;
}

function statisticFor(actor, key) {
  if (!actor) return null;
  if (key === "perception") return actor.perception ?? null;
  if (key?.startsWith("lore:")) {
    const name = key.slice(5).toLowerCase();
    const s = slug(name);
    return Object.values(actor.skills ?? {}).find((st) => st?.slug === s || st?.label?.toLowerCase() === name) ?? null;
  }
  return actor.skills?.[key] ?? null;
}
const statMod = (stat) => (stat ? num(stat.mod ?? stat.check?.mod ?? stat.totalModifier) : null);

/* ------------------------------------------------------------------ */
/* Import of the adventure's ships and scenes                          */
/* ------------------------------------------------------------------ */

function shipToActorData(def, folderId) {
  const levels = CONST.DOCUMENT_OWNERSHIP_LEVELS;
  const ship = clone(def);
  const hpMax = num(def.hp);
  return {
    name: def.name,
    type: "vehicle",
    img: def.img,
    folder: folderId ?? null,
    ownership: { default: def.kind === "threat" ? levels.NONE : levels.OBSERVER },
    system: {
      attributes: { hp: { value: hpMax, max: hpMax, temp: num(def.shields?.max) }, ac: { value: num(def.ac) }, hardness: 0 },
      details: { level: { value: Math.max(-1, num(def.level)) }, description: def.description ?? "" },
      saves: { fortitude: { value: num(def.saves?.fortitude) } },
      traits: { size: { value: def.size ?? "grg" } }
    },
    prototypeToken: {
      name: def.name,
      actorLink: true,
      texture: { src: def.img },
      width: def.size === "med" ? 1 : def.size === "huge" ? 3 : 4,
      height: def.size === "med" ? 1 : def.size === "huge" ? 3 : 4,
      displayName: CONST.TOKEN_DISPLAY_MODES?.HOVER ?? 30,
      displayBars: CONST.TOKEN_DISPLAY_MODES?.OWNER_HOVER ?? 30,
      bar1: { attribute: "attributes.hp" },
      disposition: def.kind === "threat" ? -1 : 1
    },
    flags: { [MOD]: { ship } }
  };
}

async function ensureFolder() {
  let folder = game.folders.find((f) => f.type === "Actor" && f.name === FOLDER_NAME);
  if (!folder) folder = await Folder.create({ name: FOLDER_NAME, type: "Actor", color: FOLDER_COLOR });
  return folder;
}

/** Other names the adventure's ships might have in a world or a compendium. */
const ALIASES = {
  "nova-rush": ["Nova Rush"],
  "amaranth-slayn": ["Amaranth", "The Amaranth"],
  "amaranth-voshin": ["Amaranth", "The Amaranth"],
  "asteroid-field": ["Asteroid Field", "Asteroids"],
  "necrodrone-swarm": ["Necrodrones", "Necrodrone"],
  "cinnabar-crusher": ["Cinnabar Crusher"],
  "golden-grail": ["Golden Grail"],
  defiance: ["Defiance", "The Defiance"]
};
for (const n of [1, 2, 3, 4]) {
  ALIASES[`cosmic-corsair-${n}`] = ["Cosmic Corsair", "Cosmic Corsairs", "Corsair Fighter"];
  ALIASES[`corpse-fleet-patrol-${n}`] = ["Corpse Fleet Patrol", "Corpse Fleet Fighter", "Patrol Fighter"];
}
const normName = (n) => String(n ?? "").toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]/g, "");
const namesFor = (def) => new Set([def.name, ...(ALIASES[def.key] ?? [])].map(normName));

/** Make placed tokens of this actor follow the actor, so hull and shields show on the map. */
async function linkTokens(actor) {
  if (!actor?.prototypeToken?.actorLink) await actor.update({ "prototypeToken.actorLink": true });
  let n = 0;
  for (const scene of game.scenes ?? []) {
    const updates = (scene.tokens ?? []).filter((t) => t.actorId === actor.id && !t.actorLink).map((t) => ({ _id: t.id, actorLink: true }));
    if (updates.length) {
      await scene.updateEmbeddedDocuments("Token", updates);
      n += updates.length;
    }
  }
  return n;
}

/* Ship art. Version 1.4 replaced the flat SVG icons with painted webp tokens. */
const ART_VERSION = 1;
const OLD_ART = { explorer: "explorer", cruiser: "cruiser", fighter: "fighter", "fighter-bone": "bone-fighter", drones: "drone-swarm", asteroids: "asteroids", target: "holo-target", capital: "transport", shuttle: "shuttle" };
const OLD_ART_RE = new RegExp(`^modules/${MOD}/assets/ships/([\\w-]+)\\.svg$`);

function newArtFor(oldImg, ship) {
  const m = String(oldImg ?? "").match(OLD_ART_RE);
  if (!m) return null;
  const def = ship?.key ? SHIPS.find((d) => d.key === ship.key) : null;
  if (def?.img) return def.img;
  const tpl = ship?.template?.key ? TEMPLATES.find((t) => t.key === ship.template.key) : null;
  if (tpl?.img) return `modules/${MOD}/assets/ships/${tpl.img}`;
  return OLD_ART[m[1]] ? `modules/${MOD}/assets/ships/${OLD_ART[m[1]]}.webp` : null;
}

/** Swap old module icons for the new art on actors, their tokens and saved templates. Own art is never touched. */
async function refreshShipArt() {
  let n = 0;
  for (const a of game.actors) {
    const img = newArtFor(a.img, rawShipOf(a));
    if (!img) continue;
    const update = { img };
    if (!a.prototypeToken?.texture?.src || OLD_ART_RE.test(a.prototypeToken.texture.src)) update["prototypeToken.texture.src"] = img;
    await a.update(update);
    n++;
    for (const scene of game.scenes ?? []) {
      const ups = (scene.tokens ?? []).filter((t) => t.actorId === a.id && OLD_ART_RE.test(t.texture?.src ?? "")).map((t) => ({ _id: t.id, "texture.src": img }));
      if (ups.length) await scene.updateEmbeddedDocuments("Token", ups);
    }
  }
  const tpls = getList("templates");
  let changed = false;
  for (const t of tpls) {
    const img = newArtFor(t.img, t);
    if (img) {
      t.img = img;
      changed = true;
    }
  }
  if (changed) await setList("templates", tpls);
  await game.settings.set(MOD, "artVersion", ART_VERSION);
  if (n) ui.notifications.info(`Starship Scenes: new art for ${n} starship actors.`);
  return n;
}

/** Find a compendium actor by name. Returns its data ready to create, or null. */
async function findInCompendiums(names) {
  for (const pack of game.packs ?? []) {
    if (pack.documentName !== "Actor") continue;
    let index;
    try {
      index = await pack.getIndex();
    } catch {
      continue;
    }
    const entry = [...index].find((e) => names.has(normName(e.name)));
    if (!entry) continue;
    const doc = await pack.getDocument(entry._id);
    if (!doc) continue;
    const data = game.actors.fromCompendium ? game.actors.fromCompendium(doc) : doc.toObject();
    delete data._id;
    return { data, source: pack.metadata?.label ?? pack.collection };
  }
  return null;
}

/**
 * Set up the adventure's ships and scenes.
 * For each ship it uses, in order: a ship already set up, a matching actor in the world,
 * a matching actor in any compendium, and only then a new vehicle actor.
 */
async function importAdventureData({ quiet = false, overwriteScenes = false, useExisting = true, searchCompendiums = true } = {}) {
  if (!game.user.isGM) return ui.notifications.warn("GM only.");
  const folder = await ensureFolder();
  const rows = [];
  const created = [];
  const skipped = [];
  const linked = [];
  const usedThisRun = new Set();
  let tokensLinked = 0;

  for (const def of SHIPS) {
    const names = namesFor(def);
    const existing = shipByKey(def.key);
    const worldMatch = useExisting
      ? game.actors.find((a) => !isShip(a) && names.has(normName(a.name)) && !usedThisRun.has(a.id))
      : null;
    const flagged = { ...clone(def), linked: true };

    // Ship already set up. If it is our own stand-in vehicle and a real actor now exists, move over to the real one.
    if (existing) {
      const ours = existing.type === "vehicle" && shipOf(existing)?.linked !== true;
      if (ours && worldMatch) {
        await worldMatch.update({ [`flags.${MOD}.ship`]: { ...clone(rawShipOf(existing)), linked: true } });
        await existing.update({ [`flags.${MOD}.-=ship`]: null });
        tokensLinked += await linkTokens(worldMatch);
        usedThisRun.add(worldMatch.id);
        linked.push(def.name);
        rows.push({ ship: def.name, actor: worldMatch.name, result: `moved to your actor (old copy ${existing.name} can be deleted)` });
      } else {
        skipped.push(def.name);
        rows.push({ ship: def.name, actor: existing.name, result: "already set up" });
      }
      continue;
    }

    // An actor with this name is in the world: use it as is.
    if (worldMatch) {
      await worldMatch.update({ [`flags.${MOD}.ship`]: flagged });
      tokensLinked += await linkTokens(worldMatch);
      usedThisRun.add(worldMatch.id);
      linked.push(def.name);
      rows.push({ ship: def.name, actor: worldMatch.name, result: "uses your actor" });
      continue;
    }

    // The same actor serves an earlier entry (Amaranth twice, four corsairs): copy it.
    const sibling = useExisting ? game.actors.find((a) => isShip(a) && shipOf(a)?.linked && names.has(normName(a.name))) : null;
    if (sibling) {
      const data = sibling.toObject();
      delete data._id;
      data.name = def.name;
      data.folder = folder?.id ?? data.folder;
      fu().setProperty(data, "prototypeToken.name", def.name);
      fu().setProperty(data, "prototypeToken.actorLink", true);
      fu().setProperty(data, `flags.${MOD}.ship`, flagged);
      const [doc] = await Actor.createDocuments([data]);
      created.push(def.name);
      rows.push({ ship: def.name, actor: doc?.name, result: `copy of your ${sibling.name}` });
      continue;
    }

    // Look in compendiums (for example an adventure module) before making a stand-in.
    if (useExisting && searchCompendiums && def.kind !== "ally") {
      const found = await findInCompendiums(names);
      if (found) {
        const data = found.data;
        data.name = def.name;
        data.folder = folder?.id ?? null;
        fu().setProperty(data, "prototypeToken.name", def.name);
        fu().setProperty(data, "prototypeToken.actorLink", true);
        fu().setProperty(data, `flags.${MOD}.ship`, flagged);
        const [doc] = await Actor.createDocuments([data]);
        created.push(def.name);
        rows.push({ ship: def.name, actor: doc?.name, result: `imported from ${found.source}` });
        continue;
      }
    }

    const [doc] = await Actor.createDocuments([shipToActorData(def, folder?.id)]);
    created.push(def.name);
    rows.push({ ship: def.name, actor: doc?.name, result: "new stand-in actor" });
  }

  const scenes = getScenes();
  let added = 0;
  let replaced = 0;
  for (const def of SCENES) {
    const i = scenes.findIndex((s) => s.key === def.key);
    if (i === -1) {
      scenes.push(clone(def));
      added++;
    } else if (overwriteScenes) {
      scenes[i] = clone(def);
      replaced++;
    }
  }
  await setList("scenes", scenes);
  await game.settings.set(MOD, "dataVersion", DATA_VERSION);

  if (!quiet) {
    ui.notifications.info(
      `Starships: ${linked.length} use your actors, ${created.length} created, ${skipped.length} already set up.` +
        (tokensLinked ? ` ${tokensLinked} placed tokens now follow their actor.` : "") +
        ` Scenes: added ${added}${overwriteScenes ? `, restored ${replaced}` : ""}. Details in the console (F12).`
    );
  }
  console.table(rows);
  return { created, skipped, linked, added, replaced, rows };
}

/** Turn any actor into a starship using an adventure ship, a frame template or a blank sheet. */
async function linkActorDialog() {
  const actors = game.actors.filter((a) => !isShip(a) && a.type !== "character" && a.type !== "party").sort((a, b) => a.name.localeCompare(b.name));
  if (!actors.length) return ui.notifications.info("Every actor in the world is already a starship or a PC.");
  let content = `<p>Use an actor you already have (with its art and token) as a starship. Its own stats are not changed. The starship data sits beside them.</p>`;
  content += `<p class="sfsc-h">Actor</p><select name="actor">${actors.map((a) => `<option value="${a.id}">${esc(a.name)} (${esc(a.type)})</option>`).join("")}</select>`;
  content += `<p class="sfsc-h">Starship data from</p><select name="source">`;
  content += `<optgroup label="Guilt of the Grave World">${SHIPS.filter((d) => d.kind !== "ally").map((d) => `<option value="ap:${d.key}">${esc(d.name)}</option>`).join("")}</optgroup>`;
  content += `<optgroup label="Frames">${TEMPLATES.map((t) => `<option value="tpl:${t.key}">${esc(t.label)}</option>`).join("")}</optgroup>`;
  content += `</select>`;
  content += `<label class="sfsc-opt">Frame level <input type="number" name="level" value="4" min="-1" max="20"></label>`;
  content += `<label class="sfsc-opt">Frame used as <select name="kind"><option value="threat">Threat</option><option value="player">Crew ship</option></select></label>`;
  const res = await pickDialog({ title: "Use an existing actor", okLabel: "Use it", content });
  if (!res || res === "cancel") return null;
  const actor = game.actors.get(res.actor);
  if (!actor) return null;
  let ship;
  if (res.source?.startsWith("ap:")) {
    const def = SHIPS.find((d) => d.key === res.source.slice(3));
    ship = clone(def);
    if (shipByKey(def.key)) ship.key = `${def.key}-${fu().randomID(4).toLowerCase()}`;
  } else {
    ship = buildFromTemplate(res.source.slice(4), num(res.level, 4), res.kind, actor.name);
  }
  if (!ship) return null;
  ship.linked = true;
  delete ship.name;
  await actor.update({ [`flags.${MOD}.ship`]: ship });
  const n = await linkTokens(actor);
  ui.notifications.info(`${actor.name} is now a starship.${n ? ` ${n} placed tokens now follow the actor.` : ""}`);
  openShipEditor(actor);
  return actor;
}

/* ------------------------------------------------------------------ */
/* Shipyard helpers                                                    */
/* ------------------------------------------------------------------ */

const installedUpgrades = (ship) => (Array.isArray(ship?.upgrades) ? ship.upgrades : []).map((x) => (typeof x === "string" ? { key: x, paid: 0 } : x)).filter((x) => x?.key);
const priceMult = (key) => Math.max(0, num(game.settings.get(MOD, key), 1));
const upgradePrice = (u) => Math.round(num(u.price) * priceMult("upgradePriceMult"));
const shipLevel = (actor) => num(shipOf(actor)?.level ?? actor?.system?.details?.level?.value, 1);
const repairCost = (actor) => Math.max(1, Math.round(repairRate(shipLevel(actor)) * priceMult("repairPriceMult")));
const isDocked = (actor) => shipOf(actor)?.docked !== false;

/** Credits an actor can spend. SF2e keeps credits on credsticks; the inventory adds them up. */
function creditsOf(actor) {
  const c = actor?.inventory?.currency;
  if (!c) return 0;
  if (Number.isFinite(c.copperValue)) return Math.floor(c.copperValue / 10);
  return num(c.credits) + num(c.sp) + num(c.upb);
}

async function spendCredits(actor, amount) {
  if (!actor?.inventory?.removeCurrency) return false;
  if (creditsOf(actor) < amount) return false;
  const ok = await actor.inventory.removeCurrency({ credits: amount }, { byValue: true });
  return ok !== false;
}

/** The party actor's purse is open to anyone who plays one of its members. */
function canUseWallet(user, actor) {
  if (!user || !actor) return false;
  if (user.isGM) return true;
  if (actor.testUserPermission?.(user, "OWNER")) return true;
  if (actor.type === "party") return (actor.members ?? []).some((m) => m?.testUserPermission?.(user, "OWNER"));
  return false;
}

function walletsFor(user = game.user) {
  const list = game.actors.filter((a) => (a.type === "party" || (a.type === "character" && a.hasPlayerOwner)) && canUseWallet(user, a));
  const mine = user.character?.id;
  return list.sort((a, b) => (a.id === mine ? -1 : b.id === mine ? 1 : a.type === "party" ? -1 : b.type === "party" ? 1 : a.name.localeCompare(b.name)));
}

/** Why this user can't shop for this ship right now, or null. */
function shopBlocked(ship, user) {
  const s = shipOf(ship);
  if (!s) return "That is not a starship.";
  if (user?.isGM) return null;
  if (s.kind !== "player") return "Only the crew's own starship can be upgraded or repaired.";
  if (!game.settings.get(MOD, "playerShop")) return "The GM handles upgrades and repairs.";
  if (!isDocked(ship)) return `${ship.name} is not docked at a port.`;
  const st = getState();
  if (st?.playerShip === ship.id) return "Not during a starship scene.";
  return null;
}

function notifyUser(userId, message) {
  if (userId === game.user.id) return ui.notifications.warn(message);
  game.socket.emit(SOCKET, { op: "notify", userId, message });
}

/** Add a line to the ship's log (kept on the ship, newest first, last 40). */
async function logShip(actor, text) {
  if (!actor || !isShip(actor)) return;
  const log = [{ t: Date.now(), text }, ...(rawShipOf(actor)?.log ?? [])].slice(0, 40);
  await actor.update({ [`flags.${MOD}.ship.log`]: log });
}

const crewShips = () => allShips().filter((a) => shipOf(a).kind === "player");
/** The crew starship a party flies: the one picked on the party sheet, else the only crew ship. */
function partyShip(party) {
  const picked = game.actors.get(party?.getFlag?.(MOD, "shipId"));
  if (picked && shipOf(picked)?.kind === "player") return picked;
  const ships = crewShips();
  return ships.length ? ships.sort((a, b) => a.name.localeCompare(b.name))[0] : null;
}
const partyOfShip = (ship) => game.actors.find((a) => a.type === "party" && partyShip(a)?.id === ship?.id) ?? null;
const partyMembers = (party) => (party?.members ?? []).filter(Boolean);

/** Save the ship's data and move max hull and shields with any upgrade change. */
async function writeShipKeepingHull(actor, stored, before) {
  const after = applyUpgrades(stored);
  const hp = hpOf(actor);
  const dHp = num(after.hp) - num(before?.hp);
  const update = { [`flags.${MOD}.ship.upgrades`]: stored.upgrades };
  if (dHp) {
    update["system.attributes.hp.max"] = Math.max(0, hp.max + dHp);
    update["system.attributes.hp.value"] = Math.max(0, Math.min(hp.max + dHp, hp.value + Math.max(0, dHp)));
  }
  const sMax = num(after.shields?.max);
  if (hp.temp > sMax || num(after.shields?.max) > num(before?.shields?.max)) update["system.attributes.hp.temp"] = Math.min(sMax, Math.max(hp.temp, hp.temp + sMax - num(before?.shields?.max)));
  if (!stored.linked) {
    if (after.ac !== null && after.ac !== undefined) update["system.attributes.ac.value"] = num(after.ac);
    if (after.saves?.fortitude !== null && after.saves?.fortitude !== undefined) update["system.saves.fortitude.value"] = num(after.saves.fortitude);
  }
  await actor.update(update);
}

/* ------------------------------------------------------------------ */
/* GM operations. Players send these over the socket.                  */
/* ------------------------------------------------------------------ */

let opChain = Promise.resolve();
const queue = (fn) => (opChain = opChain.then(fn).catch((err) => {
  console.error(`${MOD} |`, err);
  ui.notifications?.error?.(`Starship scene error: ${err.message}`);
}));

async function gm(op, payload = {}) {
  if (game.user.isGM) return queue(() => OPS[op](payload, game.user.id));
  if (!game.users.activeGM) return ui.notifications.warn("No GM is connected. Starship changes need a GM.");
  game.socket.emit(SOCKET, { op, payload, userId: game.user.id });
}

async function saveState(state) {
  await game.settings.set(MOD, "state", state ?? {});
}

async function chat(content, { alias = "Starship Scene", whisperGM = false } = {}) {
  const data = { content: `<div class="sfsc-card">${content}</div>`, speaker: { alias } };
  if (whisperGM) data.whisper = ChatMessage.getWhisperRecipients?.("GM")?.map((u) => u.id) ?? [];
  return ChatMessage.create(data);
}

/** Apply damage to a ship. Shields (temporary HP) soak it first. */
async function damageShip(actor, amount) {
  const hp = hpOf(actor);
  const absorbed = Math.min(hp.temp, amount);
  const taken = amount - absorbed;
  const value = Math.max(0, hp.value - taken);
  await actor.update({ "system.attributes.hp.temp": hp.temp - absorbed, "system.attributes.hp.value": value });
  return { absorbed, taken, value, max: hp.max, disabled: value <= 0 && hp.value > 0 };
}

function damageLine(actor, res, type) {
  const t = type ? ` ${esc(type)}` : "";
  let line = `<strong>${esc(actor.name)}</strong> takes ${res.taken + res.absorbed}${t} damage.`;
  if (res.absorbed) line += ` Shields soak ${res.absorbed}.`;
  line += ` Hull ${res.value}/${res.max}.`;
  if (res.disabled) line += ` <span class="sfsc-bad">${shipOf(actor)?.kind === "player" ? "The starship is disabled!" : "Knocked out of the fight!"}</span>`;
  return line;
}

function adjustCounter(state, key, delta, lines) {
  const c = state.counters?.find((x) => x.key === key);
  if (!c) {
    lines.push(`No counter called ${esc(key)} in this scene.`);
    return;
  }
  const before = c.value;
  c.value = Math.max(0, num(c.value) + delta);
  lines.push(`${esc(c.label)}: ${before} to <strong>${c.value}</strong>${c.goal ? ` of ${c.goal}` : ""}.`);
  if (c.goal && c.value >= c.goal && !c.reached) {
    c.reached = true;
    lines.push(`<span class="sfsc-alert">${esc(c.onGoal || `${c.label} reached!`)}</span>`);
  }
  if (c.goal && c.value < c.goal) c.reached = false;
}

function livingThreats(state) {
  return (state.threats ?? []).map((id) => game.actors.get(id)).filter((a) => a && (shipOf(a)?.hazard || hpOf(a).value > 0));
}

/** Run an effect string like "points:escape+1; heal:2d8; target:offGuard". */
async function applyEffects(state, effects, ctx, lines) {
  const tokens = String(effects ?? "").split(";").map((t) => t.trim()).filter(Boolean);
  const player = game.actors.get(state.playerShip);
  for (const tok of tokens) {
    let m;
    if ((m = tok.match(/^points:([\w-]+)([+-]\d+)$/))) adjustCounter(state, m[1], Number(m[2]), lines);
    else if ((m = tok.match(/^heal:(.+)$/))) {
      if (!player) continue;
      const roll = await new Roll(m[1]).evaluate();
      const extra = num(shipOf(player)?.upgradeBonus?.patch);
      const amount = roll.total + extra;
      const hp = hpOf(player);
      const value = Math.min(hp.max, hp.value + amount);
      await player.update({ "system.attributes.hp.value": value });
      lines.push(`${esc(player.name)} regains ${amount} HP (${esc(m[1])}${extra ? ` +${extra} damage control drones` : ""}). Hull ${value}/${hp.max}.`);
    } else if (tok === "persistent:clear") lines.push("Persistent damage on the starship ends.");
    else if (tok === "ship:offGuard") {
      if (player) statusOf(state, player.id).offGuard = true;
      lines.push(`${esc(player?.name ?? "The starship")} is off-guard.`);
    } else if ((m = tok.match(/^ship:ac\+(\d+)$/))) {
      if (player) statusOf(state, player.id).acBonus = Math.max(statusOf(state, player.id).acBonus, Number(m[1]));
      lines.push(`${esc(player?.name ?? "The starship")} gains +${m[1]} circumstance to AC.`);
    } else if ((m = tok.match(/^(enemies|target):(offGuard|frightened(\d+))$/))) {
      let targets = livingThreats(state).filter((a) => !shipOf(a)?.hazard);
      if (m[1] === "target") {
        const t = ctx.targetId ? game.actors.get(ctx.targetId) : null;
        targets = t ? [t] : targets.length === 1 ? targets : [];
        if (!targets.length) lines.push("No target picked. Apply the effect by hand.");
      }
      for (const t of targets) {
        const st = statusOf(state, t.id);
        if (m[2] === "offGuard") st.offGuard = true;
        else st.frightened = Math.max(st.frightened, Number(m[3]));
      }
      if (targets.length) lines.push(`${targets.map((t) => esc(t.name)).join(", ")}: ${m[2] === "offGuard" ? "off-guard" : `Frightened ${m[3]}`}.`);
    } else if ((m = tok.match(/^gunner\+(\d+)$/))) {
      state.gunnerBonus = Math.max(num(state.gunnerBonus), Number(m[1]));
      lines.push(`The next gunner attack gains +${m[1]} circumstance.`);
    } else if ((m = tok.match(/^inspire:(\d+)$/))) {
      state.inspire = num(state.inspire) + Number(m[1]);
      lines.push(`The next ${m[1] === "1" ? "check" : `${m[1]} checks`} by the crew gain +2 status.`);
    } else if ((m = tok.match(/^penalty:(\d+)$/))) {
      state.penalty = num(state.penalty) + Number(m[1]);
      lines.push("The next crew check takes -1 status.");
    } else if (tok === "avoid") {
      state.avoid = true;
      lines.push("The starship will dodge the next hazard routine.");
    } else if ((m = tok.match(/^hazard:([\w-]+)$/))) {
      const hz = shipByKey(m[1]);
      const step = shipOf(hz)?.routine?.steps?.find((s) => s.type === "save");
      if (hz && step && player) await runSaveStep(state, hz, step, lines, { onlyPlayer: true, ignoreAvoid: true });
    } else if (tok === "objective") {
      if (!state.objective) lines.push(`<span class="sfsc-good">Optional objective met.</span>`);
      state.objective = true;
    } else if (tok === "land") {
      state.landed = true;
      lines.push(`<span class="sfsc-good">Touchdown. The scene is won.</span>`);
    } else if (tok === "glitch") {
      if (ctx.slot) {
        state.glitch ??= {};
        state.glitch[ctx.slot] = 1;
        lines.push(`The ${esc(slotLabel(state, ctx.slot))} station is Glitching 1 (-1 status to its checks) until the end of the round.`);
      }
    } else if ((m = tok.match(/^fire:([\w-]+)$/))) {
      const threat = ctx.threatId ? game.actors.get(ctx.threatId) : null;
      const w = shipOf(threat)?.weapons?.find((x) => x.id === m[1]);
      if (threat && w) await threatStrike(state, threat, w, lines);
    } else lines.push(esc(tok));
  }
}

function slotLabel(state, slot) {
  const r = state.roles?.find((x) => x.slot === slot);
  if (!r) return slot;
  const same = state.roles.filter((x) => x.role === r.role);
  const base = ROLE_LABELS[r.role] ?? r.role;
  return same.length > 1 ? `${base} ${same.indexOf(r) + 1}` : base;
}

async function threatStrike(state, threat, weapon, lines) {
  const player = game.actors.get(state.playerShip);
  if (!player) return;
  const st = state.statuses?.[threat.id] ?? {};
  const bonus = num(weapon.attack) - num(st.frightened);
  const ac = effectiveAC(player, state);
  const roll = await new Roll(`1d20 + ${bonus}`).evaluate();
  const deg = degreeOf(roll.total, d20Of(roll), ac);
  await roll.toMessage({
    speaker: { alias: threat.name },
    flavor: `<div class="sfsc-card"><strong>${esc(weapon.name)}</strong> vs ${esc(player.name)} AC ${ac}<br><span class="sfsc-deg-${DEGREES[deg]}">${DEGREE_LABEL[DEGREES[deg]]}</span></div>`
  });
  if (deg < 2) {
    lines.push(`${esc(threat.name)}'s ${esc(weapon.name)} misses.`);
    return;
  }
  const dmg = await new Roll(weapon.damage || "0").evaluate();
  const amount = deg === 3 ? dmg.total * 2 : dmg.total;
  await dmg.toMessage({ speaker: { alias: threat.name }, flavor: `${esc(weapon.name)} damage${deg === 3 ? " (critical, doubled)" : ""}` });
  const res = await damageShip(player, amount);
  lines.push(damageLine(player, res, weapon.damageType));
}

async function runSaveStep(state, threat, step, lines, { onlyPlayer = false, ignoreAvoid = false } = {}) {
  const player = game.actors.get(state.playerShip);
  const ids = onlyPlayer ? [state.playerShip] : [state.playerShip, ...(step.allShips ? state.threats : [])];
  const targets = ids.map((id) => game.actors.get(id)).filter((a) => a && !shipOf(a)?.hazard && hpOf(a).max > 0);
  const dmg = await new Roll(step.damage || "0").evaluate();
  await dmg.toMessage({ speaker: { alias: threat.name }, flavor: `${esc(step.name)}: ${esc(step.damage)} ${esc(step.damageType ?? "")} (DC ${step.dc} ${step.basic ? "basic " : ""}${skillLabel(step.save)})` });
  for (const t of targets) {
    if (t === player && step.skipIf === "avoid" && state.avoid && !ignoreAvoid) {
      state.avoid = false;
      lines.push(`${esc(t.name)} weaves clear of the ${esc(step.name.toLowerCase())}. Unharmed.`);
      continue;
    }
    const mod = shipOf(t)?.saves?.[step.save];
    if (mod === null || mod === undefined) {
      const res = await damageShip(t, dmg.total);
      lines.push(damageLine(t, res, step.damageType));
      continue;
    }
    const roll = await new Roll(`1d20 + ${num(mod)}`).evaluate();
    const deg = degreeOf(roll.total, d20Of(roll), num(step.dc));
    const mult = step.basic ? [2, 1, 0.5, 0][deg] : deg >= 2 ? 0 : 1;
    const amount = Math.floor(dmg.total * mult);
    await roll.toMessage({ speaker: { alias: t.name }, flavor: `<div class="sfsc-card">${skillLabel(step.save)} save vs DC ${step.dc}<br><span class="sfsc-deg-${DEGREES[deg]}">${DEGREE_LABEL[DEGREES[deg]]}</span></div>` });
    if (amount <= 0) {
      lines.push(`${esc(t.name)} takes no damage.`);
      continue;
    }
    const res = await damageShip(t, amount);
    lines.push(damageLine(t, res, step.damageType));
  }
}

function dcFor(state, vs, ctx) {
  const player = game.actors.get(state.playerShip);
  switch (vs) {
    case "shipWill":
      return { dc: shipDC(player, "will") ?? 10, label: VS_LABELS.shipWill };
    case "shipReflex":
      return { dc: shipDC(player, "reflex") ?? 10, label: VS_LABELS.shipReflex };
    case "shipFortitude":
      return { dc: shipDC(player, "fortitude") ?? 10, label: VS_LABELS.shipFortitude };
    case "ac":
      return { dc: effectiveAC(player, state) ?? 10, label: VS_LABELS.ac };
    case "pilotDC": {
      const r = state.roles.find((x) => x.role === "pilot" && x.actorId);
      if (r?.actorId === CONCIERGE) return { dc: 10 + num(state.concierge?.bonus, 7), label: "Captain Concierge's Piloting DC" };
      const a = r ? game.actors.get(r.actorId) : null;
      const dc = a?.skills?.piloting?.dc?.value;
      return dc ? { dc, label: `${a.name}'s Piloting DC` } : { dc: 10, label: "Piloting DC 10 (nobody is piloting!)" };
    }
    case "roleWill": {
      const slots = state.roles ?? [];
      const pick = slots[Math.floor(Math.random() * slots.length)];
      ctx.slot = pick?.slot;
      const a = pick?.actorId && pick.actorId !== CONCIERGE ? game.actors.get(pick.actorId) : null;
      const dc = a?.saves?.will?.dc?.value;
      if (dc) return { dc, label: `${a.name}'s Will DC (${slotLabel(state, pick.slot)})` };
      if (pick?.actorId === CONCIERGE) return { dc: 10 + num(state.concierge?.bonus, 7), label: `Captain Concierge (${slotLabel(state, pick.slot)})` };
      return { dc: shipDC(player, "will") ?? 10, label: `Starship Will DC (empty ${pick ? slotLabel(state, pick.slot) : "station"})` };
    }
    default:
      return { dc: 10, label: "DC 10" };
  }
}

async function runRoutine(state, threat) {
  const ship = shipOf(threat);
  const lines = [];
  if (!ship?.routine?.steps?.length) {
    await chat(`<h3>${esc(threat.name)}</h3><p>${esc(ship?.routine?.text || "No routine.")}</p>`, { alias: threat.name });
    return;
  }
  if (!ship.hazard && hpOf(threat).max > 0 && hpOf(threat).value <= 0) {
    ui.notifications.info(`${threat.name} is out of the fight.`);
    return;
  }
  state.onceDone ??= {};
  for (const step of ship.routine.steps) {
    const onceKey = `${threat.id}:${step.name}`;
    if (step.once && state.onceDone[onceKey]) continue;
    if (step.once) state.onceDone[onceKey] = true;
    const ctx = { threatId: threat.id };
    if (step.type === "check") {
      const st = state.statuses?.[threat.id] ?? {};
      const mod = num(ship.skills?.[step.skill] ?? step.bonus) - num(st.frightened);
      const { dc, label } = dcFor(state, step.vs, ctx);
      const roll = await new Roll(`1d20 + ${mod}`).evaluate();
      const deg = degreeOf(roll.total, d20Of(roll), dc);
      await roll.toMessage({
        speaker: { alias: threat.name },
        flavor: `<div class="sfsc-card"><strong>${esc(step.name)}</strong>: ${esc(skillLabel(step.skill))} vs ${esc(label)} ${dc}<br><span class="sfsc-deg-${DEGREES[deg]}">${DEGREE_LABEL[DEGREES[deg]]}</span></div>`
      });
      const eff = step.effects?.[DEGREES[deg]];
      if (eff) await applyEffects(state, eff, ctx, lines);
      else lines.push(`${esc(step.name)}: no effect.`);
    } else if (step.type === "strike") {
      const w = ship.weapons?.find((x) => x.id === step.weapon) ?? ship.weapons?.[0];
      if (w) await threatStrike(state, threat, w, lines);
    } else if (step.type === "save") {
      await runSaveStep(state, threat, step, lines);
    } else if (step.type === "crewSave") {
      for (const r of state.roles ?? []) {
        const a = r.actorId && r.actorId !== CONCIERGE ? game.actors.get(r.actorId) : null;
        if (!a?.saves?.[step.save]) continue;
        const shield = num(shipOf(game.actors.get(state.playerShip))?.upgradeBonus?.crewSaves);
        const modifiers = shield ? toPF2eModifiers([{ slug: "crew-shielding", label: "Crew Shielding", modifier: shield, type: "item" }]) : [];
        const roll = await a.saves[step.save].roll({ dc: { value: num(step.dc) }, label: step.name, skipDialog: true, modifiers, extraRollOptions: ["starship-scene"] });
        const deg = roll?.degreeOfSuccess ?? (roll ? degreeOf(roll.total, d20Of(roll), num(step.dc)) : null);
        if (deg !== null && deg < 2 && step.condition) {
          let applied = false;
          try {
            if (typeof a.increaseCondition === "function") {
              await a.increaseCondition(step.condition, { value: num(step.conditionValue, 1) });
              applied = true;
            }
          } catch (err) {
            console.warn(`${MOD} | could not apply ${step.condition}`, err);
          }
          lines.push(`${esc(a.name)} fails: ${esc(step.condition)} ${num(step.conditionValue, 1)}${applied ? "" : " (apply by hand)"}.`);
        }
      }
      if (step.text) lines.push(esc(step.text));
    } else if (step.text) lines.push(`<strong>${esc(step.name)}</strong>: ${esc(step.text)}`);
  }
  await chat(`<h3>${esc(threat.name)} routine</h3><p>${lines.join("<br>")}</p>`, { alias: threat.name });
}

const OPS = {
  async startScene(cfg) {
    const scene = getScenes().find((s) => s.key === cfg.sceneKey);
    if (!scene) return ui.notifications.warn("That scene no longer exists.");
    const player = shipByKey(scene.playerShip);
    if (!player) return ui.notifications.warn(`No starship with key "${scene.playerShip}". Import the adventure's ships first.`);
    const n = Math.max(1, num(cfg.partySize, 4));
    const scale = cfg.scale && n !== 4 ? n / 4 : 1;

    // Player ship: load the stat profile and repair.
    let stored = clone(rawShipOf(player));
    if (cfg.applyProfile && scene.playerProfile && stored.profiles?.[scene.playerProfile]) {
      const { label, ...prof } = stored.profiles[scene.playerProfile];
      stored = { ...stored, ...clone(prof), activeProfile: scene.playerProfile };
    }
    // The ship leaves port when the scene starts.
    stored.docked = false;
    const pShip = applyUpgrades(stored);
    const pUpdate = { [`flags.${MOD}.ship`]: stored, "system.attributes.hp.max": num(pShip.hp) };
    if (!pShip.linked) {
      // Our own stand-in vehicle mirrors the stat block. A linked actor keeps its own sheet.
      Object.assign(pUpdate, {
        "system.attributes.ac.value": num(pShip.ac),
        "system.saves.fortitude.value": num(pShip.saves?.fortitude),
        "system.details.level.value": num(pShip.level)
      });
    }
    if (cfg.repair) {
      pUpdate["system.attributes.hp.value"] = num(pShip.hp);
      pUpdate["system.attributes.hp.temp"] = num(pShip.shields?.max);
    }
    await player.update(pUpdate);

    // Threats: full HP (scaled for party size) and full shields.
    const threats = [];
    const missing = [];
    for (const key of scene.threats ?? []) {
      const a = shipByKey(key);
      if (!a) {
        missing.push(key);
        continue;
      }
      threats.push(a.id);
      const s = shipOf(a);
      const max = Math.round(num(s.hp) * scale);
      await a.update({ "system.attributes.hp.max": max, "system.attributes.hp.value": max, "system.attributes.hp.temp": num(s.shields?.max) });
    }
    if (missing.length) ui.notifications.warn(`Missing threat ships: ${missing.join(", ")}. Import or create them.`);

    const counters = (scene.counters ?? []).map((c) => ({
      ...clone(c),
      goal: c.goal ? (c.scale && scale !== 1 ? Math.round(num(c.goal) * scale) : num(c.goal)) : 0,
      value: 0,
      reached: false
    }));
    const roleCount = {};
    const prev = getState();
    const roles = (scene.roles ?? []).map((role) => {
      roleCount[role] = (roleCount[role] ?? 0) + 1;
      const slotKey = `${role}-${roleCount[role]}`;
      const keep = prev?.roles?.find((r) => r.slot === slotKey)?.actorId ?? null;
      return { slot: slotKey, role, actorId: keep };
    });
    // Empty stations go to party members who usually sit there (set on the party sheet).
    const prefs = partyOfShip(player)?.getFlag(MOD, "stations") ?? {};
    const seated = new Set(roles.map((r) => r.actorId).filter(Boolean));
    for (const r of roles) {
      if (r.actorId) continue;
      const who = Object.entries(prefs).find(([id, role]) => role === r.role && !seated.has(id) && game.actors.get(id));
      if (who) {
        r.actorId = who[0];
        seated.add(who[0]);
      }
    }

    const state = {
      sceneKey: scene.key,
      sceneName: scene.name,
      chapter: scene.chapter ?? "",
      intro: scene.intro ?? "",
      victory: scene.victory ?? "",
      optional: scene.optional ?? "",
      notes: scene.notes ?? "",
      actions: clone(scene.actions ?? []),
      round: 1,
      playerShip: player.id,
      threats,
      roles,
      allsix: null,
      counters,
      statuses: {},
      glitch: {},
      inspire: 0,
      penalty: 0,
      gunnerBonus: 0,
      avoid: false,
      objective: false,
      landed: false,
      onceDone: {},
      partySize: n,
      scaled: scale !== 1,
      concierge: pShip.concierge ?? { enabled: true, bonus: 7, allsix: 1 },
      checkMod: cfg.checkMod && num(cfg.checkMod.value) ? cfg.checkMod : null
    };
    await saveState(state);
    await logShip(player, `Starship scene: ${scene.name}.`);
    game.socket.emit(SOCKET, { op: "open" });
    await chat(
      `<h3>${esc(scene.name)}</h3><p class="sfsc-readaloud">${esc(scene.intro)}</p><p><strong>Victory</strong> ${esc(scene.victory)}</p>` +
        (scale !== 1 ? `<p><em>Scaled for ${n} PCs: threat HP and point goals x${scale}.</em></p>` : "")
    );
  },

  async endScene() {
    const state = getState();
    await saveState({});
    if (state) await chat(`<h3>${esc(state.sceneName)} ends</h3><p>The starship scene is over.</p>`);
  },

  async setCrew({ slot, actorId }, userId) {
    const state = getState();
    if (!state) return;
    const user = game.users.get(userId);
    const r = state.roles.find((x) => x.slot === slot);
    if (!r) return;
    if (!user?.isGM) {
      // Players may only seat or unseat their own characters.
      const target = actorId && actorId !== CONCIERGE ? game.actors.get(actorId) : null;
      const current = r.actorId && r.actorId !== CONCIERGE ? game.actors.get(r.actorId) : null;
      const owns = (a) => a?.testUserPermission?.(user, "OWNER");
      if (actorId && !owns(target)) return;
      if (!actorId && !owns(current)) return;
      if (actorId && r.actorId) return;
    }
    if (actorId) for (const other of state.roles) if (other.actorId === actorId) other.actorId = null;
    r.actorId = actorId || null;
    if (state.allsix && !state.roles.find((x) => x.slot === state.allsix)?.actorId) state.allsix = null;
    await saveState(state);
  },

  async setAllsix({ slot }) {
    const state = getState();
    if (!state) return;
    state.allsix = slot || null;
    await saveState(state);
  },

  async adjust({ key, delta }) {
    const state = getState();
    if (!state) return;
    const lines = [];
    adjustCounter(state, key, num(delta), lines);
    await saveState(state);
    if (lines.some((l) => l.includes("sfsc-alert"))) await chat(lines.join("<br>"));
  },

  async shipStat({ actorId, field, delta, value }) {
    const a = game.actors.get(actorId);
    if (!a) return;
    const hp = hpOf(a);
    const path = field === "temp" ? "system.attributes.hp.temp" : "system.attributes.hp.value";
    const cur = field === "temp" ? hp.temp : hp.value;
    const cap = field === "temp" ? Math.max(num(shipOf(a)?.shields?.max), cur) : hp.max;
    const next = value !== undefined ? num(value) : Math.max(0, Math.min(cap + (field === "temp" ? 99 : 0), cur + num(delta)));
    await a.update({ [path]: Math.max(0, next) });
  },

  /* Shipyard: upgrades and port repairs. Payment and changes both happen here on the GM's client. */

  async buyUpgrade({ actorId, key, payerId }, userId) {
    const user = game.users.get(userId);
    const ship = game.actors.get(actorId);
    const u = upgradeByKey(key);
    if (!ship || !u) return;
    const why = shopBlocked(ship, user);
    if (why) return notifyUser(userId, why);
    const stored = clone(rawShipOf(ship));
    const installed = installedUpgrades(stored);
    if (installed.some((x) => x.key === key)) return notifyUser(userId, `${ship.name} already has ${u.name}.`);
    const old = installed.find((x) => upgradeByKey(x.key)?.group === u.group);
    if (old && upgradeByKey(old.key)?.tier > u.tier && !user?.isGM) return notifyUser(userId, `${ship.name} already has something better than ${u.name}.`);
    if (u.level > shopLevel(ship) && !user?.isGM) return notifyUser(userId, `${u.name} is too high a level for this crew.`);
    const tradeIn = old ? Math.floor(num(old.paid) / 2) : 0;
    const price = upgradePrice(u);
    const cost = Math.max(0, price - tradeIn);
    const payer = payerId ? game.actors.get(payerId) : null;
    if (cost > 0) {
      if (!payer) return notifyUser(userId, "Pick who pays.");
      if (!canUseWallet(user, payer)) return notifyUser(userId, `You can't spend ${payer.name}'s credits.`);
      const paid = await spendCredits(payer, cost);
      if (!paid) return notifyUser(userId, `${payer.name} can't afford ${cost} credits.`);
    }
    const before = applyUpgrades(stored);
    stored.upgrades = installed.filter((x) => x !== old).concat([{ key, paid: price, payer: payer?.name ?? "" }]);
    await writeShipKeepingHull(ship, stored, before);
    const name = user?.character?.name ?? user?.name ?? "Someone";
    await logShip(ship, `${name} installed ${u.name} for ${cost.toLocaleString()} credits${payer ? ` (${payer.name})` : ""}.`);
    await chat(
      `<h3>Shipyard: ${esc(ship.name)}</h3><p>${esc(name)} installs <strong>${esc(u.name)}</strong> (${esc(effectText(u))}).</p>` +
        `<p class="sfsc-mini">${cost} credits${payer ? ` from ${esc(payer.name)}` : ""}${old ? `. Traded in ${esc(upgradeByKey(old.key)?.name)} for ${tradeIn}` : ""}.</p>`,
      { alias: ship.name }
    );
  },

  async sellUpgrade({ actorId, key, payerId }, userId) {
    const user = game.users.get(userId);
    const ship = game.actors.get(actorId);
    if (!ship) return;
    const why = shopBlocked(ship, user);
    if (why) return notifyUser(userId, why);
    const stored = clone(rawShipOf(ship));
    const installed = installedUpgrades(stored);
    const entry = installed.find((x) => x.key === key);
    if (!entry) return;
    const refund = Math.floor(num(entry.paid) / 2);
    const payer = payerId ? game.actors.get(payerId) : null;
    if (refund > 0 && payer && canUseWallet(user, payer)) await payer.inventory?.addCurrency?.({ credits: refund });
    const before = applyUpgrades(stored);
    stored.upgrades = installed.filter((x) => x !== entry);
    await writeShipKeepingHull(ship, stored, before);
    const u = upgradeByKey(key);
    await logShip(ship, `Sold ${u?.name ?? key}${refund && payer ? ` for ${refund.toLocaleString()} credits (${payer.name})` : ""}.`);
    await chat(`<h3>Shipyard: ${esc(ship.name)}</h3><p>${esc(u?.name ?? key)} is removed${refund && payer ? ` and sold for ${refund} credits to ${esc(payer.name)}` : ""}.</p>`, { alias: ship.name });
  },

  async repairShip({ actorId, amount, payerId }, userId) {
    const user = game.users.get(userId);
    const ship = game.actors.get(actorId);
    if (!ship) return;
    const why = shopBlocked(ship, user);
    if (why) return notifyUser(userId, why);
    const hp = hpOf(ship);
    const pts = Math.max(0, Math.min(hp.max - hp.value, Math.round(num(amount))));
    if (!pts) return notifyUser(userId, `${ship.name} needs no repairs.`);
    const cost = pts * repairCost(ship);
    const payer = payerId ? game.actors.get(payerId) : null;
    if (cost > 0) {
      if (!payer) return notifyUser(userId, "Pick who pays.");
      if (!canUseWallet(user, payer)) return notifyUser(userId, `You can't spend ${payer.name}'s credits.`);
      const paid = await spendCredits(payer, cost);
      if (!paid) return notifyUser(userId, `${payer.name} can't afford ${cost} credits.`);
    }
    const full = shipOf(ship);
    await ship.update({ "system.attributes.hp.value": hp.value + pts, "system.attributes.hp.temp": Math.max(hp.temp, num(full?.shields?.max)) });
    await logShip(ship, `Port repairs: ${pts} hull for ${cost.toLocaleString()} credits${payer ? ` (${payer.name})` : ""}.`);
    await chat(
      `<h3>Port repairs: ${esc(ship.name)}</h3><p>The dock crew patch ${pts} hull. ${esc(ship.name)} is at ${hp.value + pts}/${hp.max}${hp.value + pts >= hp.max ? " and good as new" : ""}.</p>` +
        `<p class="sfsc-mini">${cost} credits${payer ? ` from ${esc(payer.name)}` : ""}.</p>`,
      { alias: ship.name }
    );
  },

  async setDocked({ actorId, docked }, userId) {
    if (!game.users.get(userId)?.isGM) return;
    const ship = game.actors.get(actorId);
    if (!ship) return;
    await ship.update({ [`flags.${MOD}.ship.docked`]: !!docked });
    await logShip(ship, docked ? "Docked at port." : "Left port.");
  },

  async setPartyShip({ partyId, shipId }, userId) {
    if (!game.users.get(userId)?.isGM) return;
    const party = game.actors.get(partyId);
    if (party) await party.update({ [`flags.${MOD}.shipId`]: shipId || null });
  },

  async setStation({ partyId, actorId, role }, userId) {
    const user = game.users.get(userId);
    const party = game.actors.get(partyId);
    const member = game.actors.get(actorId);
    if (!party || !member) return;
    if (!user?.isGM && !member.testUserPermission?.(user, "OWNER")) return;
    const stations = { ...(party.getFlag(MOD, "stations") ?? {}) };
    if (role) stations[actorId] = role;
    else delete stations[actorId];
    await party.update({ [`flags.${MOD}.-=stations`]: null });
    await party.update({ [`flags.${MOD}.stations`]: stations });
  },

  async toggleStatus({ actorId, key, value }) {
    const state = getState();
    if (!state) return;
    if (key === "glitch") {
      state.glitch ??= {};
      if (state.glitch[actorId]) delete state.glitch[actorId];
      else state.glitch[actorId] = 1;
    } else if (["inspire", "penalty", "gunnerBonus"].includes(key)) state[key] = Math.max(0, num(value));
    else if (key === "avoid" || key === "objective") state[key] = !state[key];
    else {
      const st = statusOf(state, actorId);
      if (key === "offGuard") st.offGuard = !st.offGuard;
      else st[key] = Math.max(0, num(value));
    }
    await saveState(state);
  },

  async nextRound() {
    const state = getState();
    if (!state) return;
    state.round = num(state.round, 1) + 1;
    const lines = [];
    const crew = game.actors.get(state.playerShip);
    const nanites = num(shipOf(crew)?.upgradeBonus?.repair);
    if (crew && nanites) {
      const hp = hpOf(crew);
      if (hp.value > 0 && hp.value < hp.max) {
        const v = Math.min(hp.max, hp.value + nanites);
        await crew.update({ "system.attributes.hp.value": v });
        lines.push(`Nanites patch ${esc(crew.name)}: hull ${v}/${hp.max}.`);
      }
    }
    for (const id of [state.playerShip, ...state.threats]) {
      const a = game.actors.get(id);
      const s = shipOf(a);
      if (!a || !s?.shields?.max) continue;
      if (hpOf(a).max > 0 && hpOf(a).value <= 0) continue;
      const hp = hpOf(a);
      const next = Math.min(num(s.shields.max), hp.temp + num(s.shields.regen));
      if (next !== hp.temp) {
        await a.update({ "system.attributes.hp.temp": next });
        lines.push(`${esc(a.name)} shields regenerate to ${next}.`);
      }
    }
    state.statuses = {};
    state.glitch = {};
    const alert = (state.counters ?? []).find((c) => c.side === "threat" && c.reached && !c.announced);
    if (alert) {
      alert.announced = true;
      lines.push(`<span class="sfsc-alert">${esc(alert.onGoal)}</span>`);
    }
    await saveState(state);
    await chat(`<h3>Round ${state.round}</h3><p>${lines.join("<br>") || "Shields hold steady."}</p><p><em>Short effects from last round end.</em></p>`);
  },

  async runRoutine({ actorId }) {
    const state = getState();
    const threat = game.actors.get(actorId);
    if (!state || !threat) return;
    await runRoutine(state, threat);
    await saveState(state);
  },

  async runAllRoutines() {
    const state = getState();
    if (!state) return;
    for (const id of state.threats) {
      const t = game.actors.get(id);
      if (t) await runRoutine(state, t);
    }
    await saveState(state);
  },

  async addThreat({ actorId }) {
    const state = getState();
    const a = game.actors.get(actorId);
    if (!state || !a || state.threats.includes(actorId)) return;
    state.threats.push(actorId);
    const s = shipOf(a);
    const max = Math.round(num(s?.hp) * (state.scaled ? num(state.partySize, 4) / 4 : 1));
    await a.update({ "system.attributes.hp.max": max, "system.attributes.hp.value": max, "system.attributes.hp.temp": num(s?.shields?.max) });
    await saveState(state);
    await chat(`<p><strong>${esc(a.name)}</strong> joins the scene!</p>`);
  },

  async removeThreat({ actorId }) {
    const state = getState();
    if (!state) return;
    state.threats = state.threats.filter((id) => id !== actorId);
    await saveState(state);
  },

  /** A crew member rolled a role action. Apply the outcome. */
  async resolveAction({ slot, actionId, degree, targetId, consumed, rollerName }) {
    const state = getState();
    if (!state) return;
    const action = state.actions.find((a) => a.id === actionId);
    if (!action) return;
    if (consumed?.inspire) state.inspire = Math.max(0, num(state.inspire) - 1);
    if (consumed?.penalty) state.penalty = Math.max(0, num(state.penalty) - 1);
    const key = DEGREES[degree] ?? "success";
    const outcome = action.outcomes?.[key] ?? (key === "criticalSuccess" ? action.outcomes?.success : key === "criticalFailure" ? action.outcomes?.failure : null);
    const lines = [];
    if (outcome?.effects) await applyEffects(state, outcome.effects, { slot, targetId }, lines);
    await saveState(state);
    const t = targetId ? game.actors.get(targetId) : null;
    await chat(
      `<h3>${esc(action.name)}</h3>` +
        `<p class="sfsc-sub">${esc(rollerName)} as ${esc(slotLabel(state, slot))}${t ? ` targeting ${esc(t.name)}` : ""}</p>` +
        (action.checks?.length ? `<p><span class="sfsc-deg-${key}">${DEGREE_LABEL[key]}</span></p>` : "") +
        (outcome?.text ? `<p>${esc(outcome.text)}</p>` : "") +
        (lines.length ? `<p class="sfsc-auto">${lines.join("<br>")}</p>` : "")
    );
  },

  /** A gunner fired. Roll damage once and apply it to every target hit. */
  async resolveStrike({ weaponId, results, consumed, rollerName, slot }) {
    const state = getState();
    if (!state) return;
    const player = game.actors.get(state.playerShip);
    const weapon = shipOf(player)?.weapons?.find((w) => w.id === weaponId);
    if (!weapon) return;
    if (consumed?.inspire) state.inspire = Math.max(0, num(state.inspire) - 1);
    if (consumed?.penalty) state.penalty = Math.max(0, num(state.penalty) - 1);
    if (consumed?.gunner) state.gunnerBonus = 0;
    const lines = [];
    const hits = results.filter((r) => r.degree >= 2);
    if (hits.length) {
      const dmg = await new Roll(weapon.damage || "0").evaluate();
      await dmg.toMessage({ speaker: { alias: player.name }, flavor: `${esc(weapon.name)} damage` });
      for (const h of hits) {
        const t = game.actors.get(h.targetId);
        if (!t) continue;
        const amount = h.degree === 3 ? dmg.total * 2 : dmg.total;
        const res = await damageShip(t, amount);
        lines.push((h.degree === 3 ? "Critical hit! " : "") + damageLine(t, res, weapon.damageType));
      }
    }
    for (const r of results.filter((x) => x.degree < 2)) lines.push(`Miss on ${esc(game.actors.get(r.targetId)?.name ?? "target")}.`);
    await saveState(state);
    await chat(`<h3>${esc(weapon.name)}</h3><p class="sfsc-sub">${esc(rollerName)} as ${esc(slotLabel(state, slot))}</p><p class="sfsc-auto">${lines.join("<br>")}</p>`, { alias: player.name });
  }
};

/* ------------------------------------------------------------------ */
/* Crew rolls (run on the roller's own client)                         */
/* ------------------------------------------------------------------ */

function crewModifiers(state, slot, { gunner = false } = {}) {
  const mods = [];
  const consumed = {};
  if (state.checkMod?.value) mods.push({ slug: "starship-condition", label: state.checkMod.label, modifier: num(state.checkMod.value), type: state.checkMod.type ?? "circumstance" });
  if (state.allsix && state.allsix === slot) mods.push({ slug: "allsix", label: "Allsix (Captain Concierge)", modifier: num(state.concierge?.allsix, 1), type: "untyped" });
  if (state.glitch?.[slot]) mods.push({ slug: "glitching", label: "Glitching station", modifier: -num(state.glitch[slot], 1), type: "status" });
  if (num(state.inspire) > 0) {
    mods.push({ slug: "inspire-crew", label: "Inspired", modifier: 2, type: "status" });
    consumed.inspire = true;
  } else if (num(state.penalty) > 0) {
    mods.push({ slug: "inspire-crew-fail", label: "Rattled crew", modifier: -1, type: "status" });
    consumed.penalty = true;
  }
  const upg = shipOf(game.actors.get(state.playerShip))?.upgradeBonus;
  const role = state.roles?.find((x) => x.slot === slot)?.role;
  if (upg?.role?.[role]) mods.push({ slug: "station-upgrade", label: "Station upgrade", modifier: num(upg.role[role]), type: "item" });
  if (gunner && upg?.attack) mods.push({ slug: "targeting-upgrade", label: "Targeting upgrade", modifier: num(upg.attack), type: "item" });
  if (gunner && num(state.gunnerBonus) > 0) {
    mods.push({ slug: "scan-lock", label: "Scan lock", modifier: num(state.gunnerBonus), type: "circumstance" });
    consumed.gunner = true;
  }
  return { mods, consumed };
}

const toPF2eModifiers = (mods) => {
  const M = game.pf2e?.Modifier;
  return M ? mods.map((m) => new M({ slug: m.slug, label: m.label, modifier: m.modifier, type: m.type })) : [];
};

function sumMods(mods) {
  // Typed bonuses and penalties do not stack: keep the best bonus and worst penalty per type.
  const best = {};
  let total = 0;
  for (const m of mods) {
    if (m.type === "untyped") {
      total += m.modifier;
      continue;
    }
    const k = `${m.type}:${m.modifier >= 0 ? "b" : "p"}`;
    if (best[k] === undefined || Math.abs(m.modifier) > Math.abs(best[k])) best[k] = m.modifier;
  }
  return total + Object.values(best).reduce((a, b) => a + b, 0);
}

async function pickDialog({ title, content, okLabel = "Roll" }) {
  const DialogV2 = foundry.applications.api.DialogV2;
  return DialogV2.wait({
    window: { title },
    content: `<div class="sfsc-dialog">${content}</div>`,
    buttons: [
      {
        action: "ok",
        label: okLabel,
        default: true,
        callback: (event, button) => {
          const form = button.form ?? button.closest("form") ?? button.closest(".application")?.querySelector("form");
          const data = {};
          for (const el of form?.querySelectorAll("[name]") ?? []) {
            if (el.type === "radio" && !el.checked) continue;
            if (el.type === "checkbox") {
              data[el.name] ??= [];
              if (el.checked) data[el.name].push(el.value);
              continue;
            }
            data[el.name] = el.value;
          }
          return data;
        }
      },
      { action: "cancel", label: "Cancel" }
    ],
    rejectClose: false
  });
}

async function rollAction(slot, actionId) {
  const state = getState();
  if (!state) return;
  const action = state.actions.find((a) => a.id === actionId);
  if (!action) return;
  if (!canControlSlot(state, slot)) return ui.notifications.warn("That station isn't yours.");
  const r = state.roles.find((x) => x.slot === slot);
  const actor = crewActor(state, slot);
  const isConcierge = r?.actorId === CONCIERGE;
  if (!actor && !isConcierge) return ui.notifications.warn("Nobody holds that station.");
  if (action.requires?.counter) {
    const c = state.counters.find((x) => x.key === action.requires.counter);
    if (c && !c.reached) return ui.notifications.warn(`${action.name} needs ${c.goal} ${c.label} first.`);
  }
  const rollerName = isConcierge ? "Captain Concierge" : actor.name;

  if (!action.checks?.length) {
    return gm("resolveAction", { slot, actionId, degree: 2, rollerName });
  }

  const targets = action.target ? livingThreats(state).filter((a) => !shipOf(a)?.hazard) : [];
  let choice = { check: "0", target: targets[0]?.id ?? "" };
  if (action.checks.length > 1 || targets.length > 1) {
    const opts = action.checks
      .map((c, i) => {
        const mod = isConcierge ? num(state.concierge?.bonus, 7) : statMod(statisticFor(actor, c.skill));
        const modText = mod === null ? "not available" : signed(mod);
        const best = i === 0 ? "checked" : "";
        return `<label class="sfsc-opt"><input type="radio" name="check" value="${i}" ${best} ${mod === null ? "disabled" : ""}> ${esc(skillLabel(c.skill))} <span>${modText}</span> <em>DC ${c.dc}</em></label>`;
      })
      .join("");
    const tOpts = targets.length > 1
      ? `<p class="sfsc-h">Target</p>` + targets.map((t, i) => `<label class="sfsc-opt"><input type="radio" name="target" value="${t.id}" ${i === 0 ? "checked" : ""}> ${esc(t.name)}</label>`).join("")
      : "";
    const res = await pickDialog({ title: `${action.name} (${rollerName})`, content: `<p class="sfsc-h">Check</p>${opts}${tOpts}` });
    if (!res || res === "cancel") return;
    choice = { ...choice, ...res };
  }
  const check = action.checks[num(choice.check)];
  if (!check) return;
  const { mods, consumed } = crewModifiers(state, slot);
  let degree;

  if (isConcierge) {
    const bonus = num(state.concierge?.bonus, 7) + sumMods(mods);
    const roll = await new Roll(`1d20 + ${bonus}`).evaluate();
    degree = degreeOf(roll.total, d20Of(roll), check.dc);
    await roll.toMessage({
      speaker: { alias: "Captain Concierge" },
      flavor: `<div class="sfsc-card"><strong>${esc(action.name)}</strong>: ${esc(skillLabel(check.skill))} DC ${check.dc}<br>${mods.map((m) => `${esc(m.label)} ${signed(m.modifier)}`).join(", ")}<br><span class="sfsc-deg-${DEGREES[degree]}">${DEGREE_LABEL[DEGREES[degree]]}</span></div>`
    });
  } else {
    const stat = statisticFor(actor, check.skill);
    if (!stat) return ui.notifications.warn(`${actor.name} has no ${skillLabel(check.skill)}.`);
    const roll = await stat.roll({
      dc: { value: check.dc },
      label: `${action.name}: ${skillLabel(check.skill)}`,
      modifiers: toPF2eModifiers(mods),
      extraRollOptions: ["starship-scene", `starship-role:${r.role}`, `starship-action:${action.id}`],
      traits: []
    });
    if (!roll) return;
    degree = roll.degreeOfSuccess ?? degreeOf(roll.total, d20Of(roll), check.dc);
  }
  await gm("resolveAction", { slot, actionId, degree, targetId: choice.target || null, consumed, rollerName });
}

function gunnerAttackModifiers(actor) {
  const mods = [];
  const level = num(actor.system?.details?.level?.value ?? actor.level);
  const martial = actor.system?.proficiencies?.attacks?.martial;
  let prof = null;
  if (martial && Number.isFinite(Number(martial.value))) prof = Number(martial.value);
  else if (martial && Number.isFinite(Number(martial.rank))) prof = martial.rank > 0 ? level + 2 * martial.rank : 0;
  if (prof === null && actor.type === "npc") {
    // NPCs have no proficiency table. Use their best ranged Strike instead.
    const strikes = actor.system?.actions ?? [];
    const best = Math.max(...strikes.map((s) => num(s.totalModifier, -99)), -99);
    if (best > -99) return [{ slug: "npc-attack", label: "Strike modifier", modifier: best, type: "untyped" }];
  }
  mods.push({ slug: "proficiency", label: `Martial proficiency`, modifier: num(prof), type: "proficiency" });
  mods.push({ slug: "dex", label: "Dexterity", modifier: num(actor.system?.abilities?.dex?.mod), type: "ability" });
  return mods;
}

async function fireWeapon(slot, weaponId) {
  const state = getState();
  if (!state) return;
  if (!canControlSlot(state, slot)) return ui.notifications.warn("That station isn't yours.");
  const player = game.actors.get(state.playerShip);
  const weapon = shipOf(player)?.weapons?.find((w) => w.id === weaponId);
  if (!weapon) return;
  const r = state.roles.find((x) => x.slot === slot);
  const actor = crewActor(state, slot);
  const isConcierge = r?.actorId === CONCIERGE;
  if (!actor && !isConcierge) return ui.notifications.warn("Nobody holds that station.");
  const rollerName = isConcierge ? "Captain Concierge" : actor.name;
  const targets = livingThreats(state).filter((a) => !shipOf(a)?.hazard && effectiveAC(a, state) !== null);
  if (!targets.length) return ui.notifications.warn("Nothing to shoot at.");

  let chosen = [targets[0].id];
  if (targets.length > 1) {
    const type = weapon.area ? "checkbox" : "radio";
    const content =
      `<p class="sfsc-h">${weapon.area ? "Targets (area weapon: one roll against each)" : "Target"}</p>` +
      targets.map((t, i) => `<label class="sfsc-opt"><input type="${type}" name="target" value="${t.id}" ${i === 0 ? "checked" : ""}> ${esc(t.name)} <em>AC ${effectiveAC(t, state)}</em></label>`).join("");
    const res = await pickDialog({ title: `${weapon.name} (${rollerName})`, content, okLabel: "Fire" });
    if (!res || res === "cancel") return;
    chosen = Array.isArray(res.target) ? res.target : res.target ? [res.target] : [];
    if (!chosen.length) return;
  }

  const { mods: crewMods, consumed } = crewModifiers(state, slot, { gunner: true });
  const fixed = typeof weapon.attack === "number" || /^\d+$/.test(String(weapon.attack ?? ""));
  let baseMods;
  if (fixed) baseMods = [{ slug: "weapon", label: "Weapon attack", modifier: num(weapon.attack), type: "untyped" }];
  else if (isConcierge) baseMods = [{ slug: "concierge", label: "Captain Concierge", modifier: num(state.concierge?.bonus, 7), type: "untyped" }];
  else baseMods = gunnerAttackModifiers(actor);
  const mods = [...baseMods, ...crewMods];
  const results = [];

  const tActors = chosen.map((id) => game.actors.get(id)).filter(Boolean);
  let total;
  let d20;
  const firstAC = effectiveAC(tActors[0], state);
  let usedSystem = false;
  if (!isConcierge && game.pf2e?.Check?.roll && game.pf2e?.CheckModifier) {
    try {
      const check = new game.pf2e.CheckModifier(`${weapon.name}`, { modifiers: [] }, toPF2eModifiers(mods));
      const roll = await game.pf2e.Check.roll(check, {
        actor,
        type: "check",
        title: `${weapon.name} Strike`,
        dc: tActors.length === 1 ? { value: firstAC, label: `${tActors[0].name} AC` } : null,
        traits: [],
        options: new Set(["starship-scene", "starship-strike", ...(weapon.traits ?? []).map((t) => `starship-weapon:${t}`)]),
        createMessage: true
      });
      if (!roll) return;
      total = roll.total;
      d20 = d20Of(roll);
      usedSystem = true;
    } catch (err) {
      console.warn(`${MOD} | system attack roll failed, using a plain roll`, err);
    }
  }
  if (!usedSystem) {
    const bonus = sumMods(mods);
    const roll = await new Roll(`1d20 + ${bonus}`).evaluate();
    total = roll.total;
    d20 = d20Of(roll);
    await roll.toMessage({
      speaker: { alias: rollerName },
      flavor: `<div class="sfsc-card"><strong>${esc(weapon.name)} Strike</strong><br>${mods.map((m) => `${esc(m.label)} ${signed(m.modifier)}`).join(", ")}</div>`
    });
  }
  for (const t of tActors) results.push({ targetId: t.id, degree: degreeOf(total, d20, effectiveAC(t, state)) });
  await gm("resolveStrike", { weaponId, results, consumed, rollerName, slot });
}

/* ------------------------------------------------------------------ */
/* Starship Scene panel                                                */
/* ------------------------------------------------------------------ */

const ApplicationV2 = () => foundry.applications.api.ApplicationV2;
let panel = null;

function bar(value, max, cls, hidden = false) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return `<div class="sfsc-bar ${cls}"><div style="width:${pct}%"></div><span>${hidden ? "" : `${value}/${max}`}</span></div>`;
}

function statusChips(state, actor) {
  const st = state.statuses?.[actor.id] ?? {};
  const chips = [];
  if (st.offGuard) chips.push(`<span class="sfsc-chip bad" data-action="toggleStatus" data-actor="${actor.id}" data-key="offGuard">Off-guard</span>`);
  if (st.acBonus) chips.push(`<span class="sfsc-chip good" data-action="toggleStatus" data-actor="${actor.id}" data-key="acBonus" data-value="0">AC +${st.acBonus}</span>`);
  if (st.frightened) chips.push(`<span class="sfsc-chip bad" data-action="toggleStatus" data-actor="${actor.id}" data-key="frightened" data-value="0">Frightened ${st.frightened}</span>`);
  return chips.join("");
}

function shipCard(state, actor, { player = false } = {}) {
  const s = shipOf(actor) ?? {};
  const hp = hpOf(actor);
  const isGM = game.user.isGM;
  const down = !s.hazard && hp.max > 0 && hp.value <= 0;
  const ac = effectiveAC(actor, state);
  const SAVE_ABBR = { fortitude: "Fort", reflex: "Ref", will: "Will" };
  const saves = Object.keys(SAVE_ABBR).filter((k) => s.saves?.[k] !== null && s.saves?.[k] !== undefined).map((k) => `${SAVE_ABBR[k]} ${signed(num(s.saves[k]))}`).join(" ");
  const hideNums = !isGM && !player;
  const gmBtns = (field) =>
    isGM ? `<span class="sfsc-adj"><a data-action="shipStat" data-actor="${actor.id}" data-field="${field}" data-delta="-1">-</a><a data-action="shipStat" data-actor="${actor.id}" data-field="${field}" data-delta="1">+</a><a data-action="shipStatSet" data-actor="${actor.id}" data-field="${field}" title="Set value"><i class="fa-solid fa-pen"></i></a></span>` : "";
  let html = `<div class="sfsc-ship ${player ? "player" : "threat"} ${down ? "down" : ""}">`;
  html += `<div class="sfsc-ship-head"><img src="${esc(actor.img)}" alt=""><div><div class="sfsc-ship-name">${esc(actor.name)}</div>`;
  html += `<div class="sfsc-ship-sub">${ac !== null ? `AC <strong>${ac}</strong>${ac !== num(s.ac) ? ` <em>(${s.ac})</em>` : ""} ` : ""}${saves}</div></div>`;
  if (isGM) html += `<a class="sfsc-icon" data-action="editShip" data-actor="${actor.id}" title="Edit starship"><i class="fa-solid fa-sliders"></i></a>`;
  if (isGM && !player) html += `<a class="sfsc-icon" data-action="removeThreat" data-actor="${actor.id}" title="Remove from scene"><i class="fa-solid fa-xmark"></i></a>`;
  html += `</div>`;
  if (hp.max > 0) {
    html += `<div class="sfsc-row"><label>Hull</label>${bar(hp.value, hp.max, "hp", hideNums)}${gmBtns("value")}</div>`;
    if (num(s.shields?.max) > 0) html += `<div class="sfsc-row"><label>Shields</label>${bar(hp.temp, num(s.shields.max), "sh", hideNums)}${gmBtns("temp")}</div><div class="sfsc-mini">Regains ${num(s.shields.regen)} per round</div>`;
  } else if (s.hazard) html += `<div class="sfsc-mini">Hazard. It can't be destroyed.</div>`;
  html += `<div class="sfsc-chips">${statusChips(state, actor)}</div>`;
  if (!player && isGM) {
    const r = s.routine ?? {};
    html += `<details class="sfsc-routine"><summary>Routine (${actionGlyph(r.actions ?? 0)} action${r.actions === 1 ? "" : "s"})</summary><p>${esc(r.text)}</p>`;
    if (s.initiative) html += `<p class="sfsc-mini">Initiative ${esc(skillLabel(s.initiative.skill))} ${signed(num(s.initiative.mod))}. Skills ${esc(Object.entries(s.skills ?? {}).map(([k, v]) => `${skillLabel(k)} ${signed(v)}`).join(", "))}</p>`;
    for (const w of s.weapons ?? []) html += `<p class="sfsc-mini"><strong>${esc(w.name)}</strong> ${signed(num(w.attack))}, ${esc(w.damage)} ${esc(w.damageType)}</p>`;
    for (const ab of s.abilities ?? []) html += `<p class="sfsc-mini"><strong>${esc(ab.name)}</strong> ${esc(ab.text)}</p>`;
    html += `</details>`;
    html += `<div class="sfsc-btns"><button type="button" data-action="runRoutine" data-actor="${actor.id}" ${down ? "disabled" : ""}><i class="fa-solid fa-skull"></i> Run routine</button>`;
    html += `<button type="button" data-action="statusMenu" data-actor="${actor.id}" title="Add a status"><i class="fa-solid fa-tags"></i></button></div>`;
  }
  if (player && isGM) html += `<div class="sfsc-btns"><button type="button" data-action="statusMenu" data-actor="${actor.id}"><i class="fa-solid fa-tags"></i> Status</button></div>`;
  html += `</div>`;
  return html;
}

function crewSection(state) {
  const isGM = game.user.isGM;
  const player = game.actors.get(state.playerShip);
  const pShip = shipOf(player) ?? {};
  const pcs = game.actors.filter((a) => a.type === "character" && (a.hasPlayerOwner || isGM)).sort((a, b) => a.name.localeCompare(b.name));
  let html = `<div class="sfsc-crew">`;
  for (const r of state.roles) {
    const holder = r.actorId === CONCIERGE ? null : r.actorId ? game.actors.get(r.actorId) : null;
    const mine = canControlSlot(state, r.slot);
    const label = slotLabel(state, r.slot);
    html += `<div class="sfsc-role ${mine ? "mine" : ""} ${state.allsix === r.slot ? "allsix" : ""}">`;
    html += `<div class="sfsc-role-head"><i class="${ROLE_ICONS[r.role] ?? "fa-solid fa-user"}"></i><span class="sfsc-role-name">${esc(label)}</span>`;
    if (state.glitch?.[r.slot]) html += `<span class="sfsc-chip bad" ${isGM ? `data-action="toggleStatus" data-actor="${r.slot}" data-key="glitch"` : ""}>Glitching 1</span>`;
    if (state.allsix === r.slot) html += `<span class="sfsc-chip good" title="Allsix: +${num(state.concierge?.allsix, 1)}">Allsix</span>`;
    if (mine && r.actorId) html += `<button type="button" class="sfsc-small sfsc-myacts" data-action="stationCard" data-slot="${r.slot}" title="Everything this station can do"><i class="fa-solid fa-list"></i> My actions</button>`;
    else html += `<a class="sfsc-icon" data-action="stationCard" data-slot="${r.slot}" title="What this station can do"><i class="fa-solid fa-circle-info"></i></a>`;
    html += `</div>`;
    if (isGM) {
      html += `<select data-change="setCrew" data-slot="${r.slot}"><option value="">Empty</option>`;
      if (state.concierge?.enabled !== false) html += `<option value="${CONCIERGE}" ${r.actorId === CONCIERGE ? "selected" : ""}>Captain Concierge (VI ${signed(num(state.concierge?.bonus, 7))})</option>`;
      for (const a of pcs) html += `<option value="${a.id}" ${r.actorId === a.id ? "selected" : ""}>${esc(a.name)}</option>`;
      html += `</select>`;
    } else {
      const who = r.actorId === CONCIERGE ? "Captain Concierge" : holder?.name ?? "Empty";
      html += `<div class="sfsc-holder">${esc(who)}</div>`;
      const myPC = game.user.character;
      if (!r.actorId && myPC) html += `<button type="button" class="sfsc-small" data-action="claimRole" data-slot="${r.slot}">Take station as ${esc(myPC.name)}</button>`;
      if (holder?.isOwner) html += `<button type="button" class="sfsc-small" data-action="leaveRole" data-slot="${r.slot}">Leave station</button>`;
    }
    // Actions for this role
    const acts = state.actions.filter((a) => (a.roles ?? []).includes(r.role));
    const occupied = !!r.actorId;
    html += `<div class="sfsc-acts">`;
    for (const a of acts) {
      const locked = a.requires?.counter && !state.counters.find((c) => c.key === a.requires.counter)?.reached;
      const checks = (a.checks ?? []).map((c) => `${skillLabel(c.skill)} ${c.dc}`).join(", ");
      html += `<button type="button" data-action="rollAction" data-slot="${r.slot}" data-id="${esc(a.id)}" ${!occupied || !mine || locked ? "disabled" : ""} title="${esc(a.text)}${checks ? `\n${esc(checks)}` : ""}">` +
        `<span class="sfsc-glyph">${actionGlyph(a.actions)}</span>${esc(a.name)}${locked ? ` <i class="fa-solid fa-lock"></i>` : ""}</button>`;
    }
    if (r.role === "gunner") {
      for (const w of pShip.weapons ?? []) {
        const t = [...(w.traits ?? [])].join(", ");
        html += `<button type="button" class="fire" data-action="fireWeapon" data-slot="${r.slot}" data-id="${esc(w.id)}" ${!occupied || !mine ? "disabled" : ""} title="${esc(w.name)}${t ? ` (${esc(t)})` : ""}: ${esc(w.damage)} ${esc(w.damageType)}">` +
          `<span class="sfsc-glyph">${actionGlyph(w.actions)}</span>${esc(w.name)}</button>`;
      }
    }
    if (!acts.length && r.role !== "gunner") html += `<span class="sfsc-mini">No actions in this scene.</span>`;
    html += `</div></div>`;
  }
  html += `</div>`;
  return html;
}

function sceneView(state) {
  const isGM = game.user.isGM;
  const player = game.actors.get(state.playerShip);
  const threats = state.threats.map((id) => game.actors.get(id)).filter(Boolean);
  let html = `<header class="sfsc-top"><div><div class="sfsc-title">${esc(state.sceneName)}</div><div class="sfsc-sub">${esc(state.chapter)}${state.scaled ? ` | scaled for ${state.partySize} PCs` : ""}</div></div>`;
  html += `<div class="sfsc-round">Round <strong>${state.round}</strong></div>`;
  if (isGM) {
    html += `<div class="sfsc-gm"><button type="button" data-action="nextRound"><i class="fa-solid fa-forward"></i> Next round</button>`;
    html += `<button type="button" data-action="runAll" title="Run every threat's routine"><i class="fa-solid fa-skull-crossbones"></i> All routines</button>`;
    html += `<button type="button" data-action="initiative" title="Roll threat initiative"><i class="fa-solid fa-dice-d20"></i></button>`;
    html += `<button type="button" data-action="addThreat" title="Add a threat"><i class="fa-solid fa-plus"></i></button>`;
    html += `<button type="button" data-action="endScene" title="End the scene"><i class="fa-solid fa-power-off"></i></button></div>`;
  }
  html += `</header>`;

  // Counters and scene flags
  html += `<div class="sfsc-counters">`;
  for (const c of state.counters ?? []) {
    html += `<div class="sfsc-counter ${c.side} ${c.reached ? "reached" : ""}"><label>${esc(c.label)}</label><span>${c.value}${c.goal ? `/${c.goal}` : ""}</span>`;
    if (isGM) html += `<a data-action="adjust" data-key="${esc(c.key)}" data-delta="-1">-</a><a data-action="adjust" data-key="${esc(c.key)}" data-delta="1">+</a>`;
    html += `</div>`;
  }
  const flags = [];
  if (state.checkMod?.value) flags.push(`<span class="sfsc-chip ${state.checkMod.value > 0 ? "good" : "bad"}">${esc(state.checkMod.label)} ${signed(state.checkMod.value)}</span>`);
  if (num(state.inspire)) flags.push(`<span class="sfsc-chip good" ${isGM ? `data-action="toggleStatus" data-key="inspire" data-value="0"` : ""}>Inspired x${state.inspire}</span>`);
  if (num(state.penalty)) flags.push(`<span class="sfsc-chip bad" ${isGM ? `data-action="toggleStatus" data-key="penalty" data-value="0"` : ""}>Rattled x${state.penalty}</span>`);
  if (num(state.gunnerBonus)) flags.push(`<span class="sfsc-chip good" ${isGM ? `data-action="toggleStatus" data-key="gunnerBonus" data-value="0"` : ""}>Scan lock +${state.gunnerBonus}</span>`);
  if (state.avoid) flags.push(`<span class="sfsc-chip good" ${isGM ? `data-action="toggleStatus" data-key="avoid"` : ""}>Dodging hazards</span>`);
  if (state.optional) flags.push(`<span class="sfsc-chip ${state.objective ? "good" : ""}" ${isGM ? `data-action="toggleStatus" data-key="objective"` : ""} title="${esc(state.optional)}">Optional objective ${state.objective ? "met" : "open"}</span>`);
  if (state.landed) flags.push(`<span class="sfsc-chip good">Landed</span>`);
  html += flags.join("") + `</div>`;

  html += `<div class="sfsc-grid"><section class="sfsc-left">`;
  if (player) html += shipCard(state, player, { player: true });
  const pShip = shipOf(player) ?? {};
  if (state.concierge?.enabled !== false && pShip.concierge) {
    html += `<div class="sfsc-allsix"><label><i class="fa-solid fa-robot"></i> Allsix target</label>`;
    if (isGM) {
      html += `<select data-change="setAllsix"><option value="">None</option>`;
      for (const r of state.roles.filter((x) => x.actorId)) html += `<option value="${r.slot}" ${state.allsix === r.slot ? "selected" : ""}>${esc(slotLabel(state, r.slot))}</option>`;
      html += `</select>`;
    } else html += `<span>${state.allsix ? esc(slotLabel(state, state.allsix)) : "None"}</span>`;
    html += `</div>`;
  }
  html += crewSection(state);
  html += `</section><section class="sfsc-right">`;
  html += threats.length ? threats.map((t) => shipCard(state, t)).join("") : `<p class="sfsc-mini">No threats in the scene.</p>`;
  html += `</section></div>`;

  html += `<details class="sfsc-notes" ${isGM ? "" : "open"}><summary>Scene</summary><p class="sfsc-readaloud">${esc(state.intro)}</p><p><strong>Victory</strong> ${esc(state.victory)}</p>`;
  if (state.optional) html += `<p><strong>Optional objective</strong> ${esc(state.optional)}</p>`;
  if (isGM && state.notes) html += `<div class="sfsc-gmnotes">${state.notes}</div>`;
  html += `</details>`;
  return html;
}

function scenesView() {
  const scenes = getScenes();
  let html = `<div class="sfsc-list">`;
  if (!scenes.length) html += `<p>No scenes yet. Click <strong>Set up adventure ships and scenes</strong> below.</p>`;
  for (const s of scenes) {
    const ship = shipByKey(s.playerShip);
    const threats = (s.threats ?? []).map((k) => shipByKey(k)?.name ?? `<span class="sfsc-bad">${esc(k)}?</span>`);
    html += `<div class="sfsc-item"><div><div class="sfsc-item-name">${esc(s.name)}</div><div class="sfsc-mini">${esc(s.chapter ?? "")} | ${esc(ship?.name ?? s.playerShip)} vs ${threats.join(", ") || "nothing"}</div></div>`;
    html += `<div class="sfsc-btns"><button type="button" data-action="startScene" data-key="${esc(s.key)}"><i class="fa-solid fa-play"></i> Start</button>`;
    html += `<button type="button" data-action="editScene" data-key="${esc(s.key)}" title="Edit"><i class="fa-solid fa-pen"></i></button>`;
    html += `<button type="button" data-action="copyScene" data-key="${esc(s.key)}" title="Duplicate"><i class="fa-solid fa-copy"></i></button>`;
    html += `<button type="button" data-action="deleteScene" data-key="${esc(s.key)}" title="Delete"><i class="fa-solid fa-trash"></i></button></div></div>`;
  }
  html += `</div><div class="sfsc-btns sfsc-foot"><button type="button" data-action="newScene"><i class="fa-solid fa-plus"></i> New scene</button>`;
  html += `<button type="button" data-action="importData"><i class="fa-solid fa-download"></i> Set up adventure ships and scenes</button>`;
  html += `<button type="button" data-action="restoreScenes" title="Overwrite the adventure's scenes with the defaults"><i class="fa-solid fa-rotate-left"></i> Restore default scenes</button></div>`;
  return html;
}

function shipsView() {
  const ships = allShips().sort((a, b) => a.name.localeCompare(b.name));
  const groups = { player: "Crew starships", threat: "Threats", ally: "Other ships (no statistics)" };
  let html = "";
  for (const [kind, label] of Object.entries(groups)) {
    const list = ships.filter((a) => (shipOf(a).kind ?? "threat") === kind);
    html += `<h3 class="sfsc-h">${label}</h3><div class="sfsc-list">`;
    if (!list.length) html += `<p class="sfsc-mini">None.</p>`;
    for (const a of list) {
      const s = shipOf(a);
      const hp = hpOf(a);
      html += `<div class="sfsc-item"><img src="${esc(a.img)}" alt=""><div><div class="sfsc-item-name">${esc(a.name)}${s.linked ? ` <span class="sfsc-chip" title="Your own actor">${esc(a.type)}</span>` : ""}</div><div class="sfsc-mini">${s.ac !== null && s.ac !== undefined ? `AC ${s.ac} | ` : ""}${hp.max ? `HP ${hp.value}/${hp.max} | ` : ""}${(s.weapons ?? []).map((w) => esc(w.name)).join(", ") || "no weapons"}</div></div>`;
      const yard = kind === "player" ? `<button type="button" data-action="openShipyard" data-actor="${a.id}" title="Shipyard: buy upgrades"><i class="fa-solid fa-store"></i></button><button type="button" data-action="repairShip" data-actor="${a.id}" title="Port repairs for credits"><i class="fa-solid fa-wrench"></i></button>` : "";
      html += `<div class="sfsc-btns">${yard}<button type="button" data-action="editShip" data-actor="${a.id}" title="Edit"><i class="fa-solid fa-sliders"></i></button><button type="button" data-action="openSheet" data-actor="${a.id}" title="Actor sheet"><i class="fa-solid fa-id-card"></i></button></div></div>`;
    }
    html += `</div>`;
  }
  const custom = getList("templates");
  html += `<h3 class="sfsc-h">Your templates</h3><div class="sfsc-list">`;
  if (!custom.length) html += `<p class="sfsc-mini">None yet. Open a ship and click Save as template.</p>`;
  custom.forEach((t, i) => {
    html += `<div class="sfsc-item"><img src="${esc(t.img)}" alt=""><div><div class="sfsc-item-name">${esc(t.name)}</div><div class="sfsc-mini">${esc(t.kind === "player" ? "Crew ship" : t.kind === "ally" ? "Other ship" : "Threat")} | level ${esc(t.level)}${t.ac !== null && t.ac !== undefined ? ` | AC ${t.ac}` : ""}${t.hp ? ` | HP ${t.hp}` : ""}</div></div>`;
    html += `<div class="sfsc-btns"><button type="button" data-action="deleteTemplate" data-index="${i}" title="Delete template"><i class="fa-solid fa-trash"></i></button></div></div>`;
  });
  html += `</div>`;
  html += `<div class="sfsc-btns sfsc-foot"><button type="button" data-action="newFromTemplate"><i class="fa-solid fa-shapes"></i> New from template</button><button type="button" data-action="linkActor"><i class="fa-solid fa-link"></i> Use an existing actor</button></div>`;
  html += `<div class="sfsc-btns sfsc-foot"><button type="button" data-action="newShip" data-kind="player"><i class="fa-solid fa-plus"></i> New crew ship</button><button type="button" data-action="newShip" data-kind="threat"><i class="fa-solid fa-plus"></i> New threat</button><button type="button" data-action="newShip" data-kind="ally"><i class="fa-solid fa-plus"></i> New other ship</button></div>`;
  return html;
}

/* ------------------------------------------------------------------ */
/* Hangar and shipyard                                                 */
/* ------------------------------------------------------------------ */

function partyLevel() {
  const pcs = game.actors.filter((a) => a.type === "character" && a.hasPlayerOwner);
  const lv = pcs.map((a) => num(a.system?.details?.level?.value ?? a.level));
  return lv.length ? Math.max(...lv) : null;
}
/** Highest upgrade level the crew can buy: the higher of party level and ship level. */
const shopLevel = (ship) => Math.max(partyLevel() ?? -1, shipLevel(ship));

function hangarView() {
  const ships = allShips().filter((a) => shipOf(a).kind === "player").sort((a, b) => a.name.localeCompare(b.name));
  let html = `<p class="sfsc-mini">The crew's starships. Buy upgrades at a shipyard and pay the dock crew to patch the hull. ${game.user.isGM ? "Players can do this while a ship is docked." : "Your ship must be docked at a port."}</p>`;
  if (!ships.length) return html + `<p class="sfsc-mini">No crew starship yet.</p>`;
  for (const a of ships) html += hangarCard(a);
  return html;
}

function hangarCard(a) {
  const s = shipOf(a);
  const hp = hpOf(a);
  const docked = isDocked(a);
  const blocked = shopBlocked(a, game.user);
  const ups = installedUpgrades(s).map((x) => upgradeByKey(x.key)).filter(Boolean);
  let html = `<div class="sfsc-hangar"><img src="${esc(a.img)}" alt=""><div class="sfsc-hangar-body">`;
  html += `<div class="sfsc-item-name">${esc(a.name)} <span class="sfsc-chip">level ${esc(s.level ?? "?")}</span> <span class="sfsc-chip ${docked ? "good" : ""}">${docked ? "Docked" : "In space"}</span></div>`;
  html += `<div class="sfsc-mini">${s.ac !== null && s.ac !== undefined ? `AC ${s.ac} | ` : ""}${["fortitude", "reflex", "will"].filter((k) => s.saves?.[k] !== null && s.saves?.[k] !== undefined).map((k) => `${{ fortitude: "Fort", reflex: "Ref", will: "Will" }[k]} ${signed(num(s.saves[k]))}`).join(" ")} | Shields ${num(s.shields?.max)} (regen ${num(s.shields?.regen)})</div>`;
  html += `<div class="sfsc-row"><label>Hull</label>${bar(hp.value, hp.max, "hp")}</div>`;
  if (num(s.shields?.max) > 0) html += `<div class="sfsc-row"><label>Shields</label>${bar(hp.temp, num(s.shields.max), "sh")}</div>`;
  html += `<div class="sfsc-chips">${ups.length ? ups.map((u) => `<span class="sfsc-chip good" title="${esc(effectText(u))}"><i class="${esc(u.icon)}"></i> ${esc(u.name)}</span>`).join("") : `<span class="sfsc-mini">No upgrades installed.</span>`}</div>`;
  html += `<div class="sfsc-btns">`;
  html += `<button type="button" data-action="openShipyard" data-actor="${a.id}" ${blocked ? `title="${esc(blocked)}"` : ""}><i class="fa-solid fa-store"></i> Shipyard</button>`;
  html += `<button type="button" data-action="repairShip" data-actor="${a.id}" ${hp.value >= hp.max ? "disabled" : ""} ${blocked ? `title="${esc(blocked)}"` : ""}><i class="fa-solid fa-wrench"></i> Repair${hp.value < hp.max ? ` (${(hp.max - hp.value) * repairCost(a)} cr)` : ""}</button>`;
  if (game.user.isGM) html += `<button type="button" data-action="toggleDock" data-actor="${a.id}"><i class="fa-solid fa-anchor"></i> ${docked ? "Leave port" : "Dock at port"}</button>`;
  html += `</div></div></div>`;
  return html;
}

function walletOptions(selected, user = game.user) {
  const list = walletsFor(user);
  return list.map((w) => `<option value="${w.id}" ${w.id === selected ? "selected" : ""}>${esc(w.name)}${w.type === "party" ? " (party)" : ""}: ${creditsOf(w)} credits</option>`).join("");
}

async function repairDialog(actor) {
  if (!actor) return;
  const why = shopBlocked(actor, game.user);
  if (why) return ui.notifications.warn(why);
  const hp = hpOf(actor);
  const missing = hp.max - hp.value;
  if (missing <= 0) return ui.notifications.info(`${actor.name} needs no repairs.`);
  const rate = repairCost(actor);
  const wallets = walletsFor();
  if (!wallets.length) return ui.notifications.warn("You have no character or party with credits to pay.");
  const first = wallets[0];
  const affordable = Math.min(missing, Math.floor(creditsOf(first) / rate));
  const content =
    `<p>The dock crew charge <strong>${rate} credits</strong> per hull point. ${esc(actor.name)} is at ${hp.value}/${hp.max}. A full repair costs <strong>${missing * rate}</strong> credits.</p>` +
    `<label class="sfsc-opt">Paid by <select name="payer">${walletOptions(first.id)}</select></label>` +
    `<label class="sfsc-opt">Hull to repair <input type="number" name="amount" value="${affordable > 0 ? affordable : missing}" min="1" max="${missing}"></label>`;
  const res = await pickDialog({ title: `Port repairs: ${actor.name}`, okLabel: "Repair", content });
  if (!res || res === "cancel") return;
  await gm("repairShip", { actorId: actor.id, amount: num(res.amount), payerId: res.payer });
}

let shipyard = null;
let ShipyardClass = null;

function openShipyard(actor) {
  if (!actor) return;
  const why = shopBlocked(actor, game.user);
  if (why) return ui.notifications.warn(why);
  ShipyardClass ??= makeShipyardClass();
  if (shipyard && shipyard.actorId !== actor.id) shipyard.close();
  if (!shipyard || shipyard.actorId !== actor.id) shipyard = new ShipyardClass({ actorId: actor.id });
  shipyard.render(true);
  return shipyard;
}

function shipyardHTML(app) {
  const a = game.actors.get(app.actorId);
  if (!a) return `<p>The starship is gone.</p>`;
  const s = shipOf(a);
  const hp = hpOf(a);
  const wallets = walletsFor();
  if (!wallets.some((w) => w.id === app.payerId)) app.payerId = wallets[0]?.id ?? null;
  const payer = game.actors.get(app.payerId);
  const funds = payer ? creditsOf(payer) : 0;
  const maxLv = shopLevel(a);
  const installed = installedUpgrades(rawShipOf(a));
  const byGroup = Object.fromEntries(installed.map((x) => [upgradeByKey(x.key)?.group, x]));
  const isGM = game.user.isGM;

  let html = `<div class="sfsc-yard-head"><img src="${esc(a.img)}" alt=""><div><div class="sfsc-item-name">${esc(a.name)}</div>`;
  html += `<div class="sfsc-mini">Level ${esc(s.level)} | AC ${esc(s.ac)} | Shields ${num(s.shields?.max)} | Upgrades up to level ${maxLv}</div>`;
  html += `<div class="sfsc-row">Hull ${bar(hp.value, hp.max, "hp")}</div></div>`;
  html += `<div class="sfsc-yard-pay"><label>Paid by <select name="payer" data-change="payer">${walletOptions(app.payerId)}</select></label>`;
  html += `<button type="button" data-action="repair" ${hp.value >= hp.max ? "disabled" : ""}><i class="fa-solid fa-wrench"></i> Repair hull</button></div></div>`;
  if (!wallets.length) html += `<p class="sfsc-bad">You have no character or party to pay with.</p>`;

  html += `<h3 class="sfsc-h">Installed</h3><div class="sfsc-list">`;
  if (!installed.length) html += `<p class="sfsc-mini">Nothing yet.</p>`;
  for (const x of installed) {
    const u = upgradeByKey(x.key);
    if (!u) continue;
    html += `<div class="sfsc-shop-row installed"><i class="${esc(u.icon)}"></i><div><div class="sfsc-item-name">${esc(u.name)} <span class="sfsc-chip">level ${u.level}</span></div><div class="sfsc-mini">${esc(effectText(u))}</div></div>`;
    html += `<div class="sfsc-price">Sells for ${Math.floor(num(x.paid) / 2)}</div><button type="button" data-action="sell" data-key="${esc(u.key)}" title="Remove and sell for half what it cost"><i class="fa-solid fa-right-from-bracket"></i> Sell</button></div>`;
  }
  html += `</div>`;

  html += `<nav class="sfsc-tabs sfsc-yard-tabs">` + [["all", "All"], ...Object.entries(CATEGORIES).map(([k, c]) => [k, c.label])]
    .map(([k, l]) => `<a data-action="category" data-cat="${k}" class="${app.category === k ? "active" : ""}">${esc(l)}</a>`).join("") + `</nav>`;
  html += `<div class="sfsc-yard-filter"><input type="search" name="search" placeholder="Search upgrades" value="${esc(app.search)}"><label><input type="checkbox" name="showAll" ${app.showAll ? "checked" : ""}> Show higher levels</label></div>`;
  html += `<div class="sfsc-list sfsc-shop">`;
  const rows = UPGRADES.filter((u) => (app.category === "all" || u.category === app.category) && (u.requires !== "concierge" || s.concierge))
    .filter((u) => app.showAll || u.level <= maxLv)
    .sort((x, y) => x.level - y.level || x.name.localeCompare(y.name));
  if (!rows.length) html += `<p class="sfsc-mini">Nothing here at this level. Tick Show higher levels to browse.</p>`;
  for (const u of rows) {
    const owned = byGroup[u.group];
    const ownedU = owned ? upgradeByKey(owned.key) : null;
    const price = upgradePrice(u);
    const tradeIn = owned && ownedU && ownedU.key !== u.key && ownedU.tier < u.tier ? Math.floor(num(owned.paid) / 2) : 0;
    const cost = Math.max(0, price - tradeIn);
    let block = null;
    if (ownedU?.key === u.key) block = "Installed";
    else if (ownedU && ownedU.tier > u.tier) block = `Has ${ownedU.name}`;
    else if (u.level > maxLv && !isGM) block = "Level too high";
    else if (!payer || funds < cost) block = "Can't afford";
    const tooHigh = u.level > maxLv;
    html += `<div class="sfsc-shop-row ${block ? "blocked" : ""}" data-name="${esc(`${u.name} ${effectText(u)} ${u.text}`.toLowerCase())}"><i class="${esc(u.icon)}"></i><div><div class="sfsc-item-name">${esc(u.name)} <span class="sfsc-chip ${tooHigh ? "bad" : ""}">level ${u.level}</span></div><div class="sfsc-mini">${esc(u.text)}</div></div>`;
    html += `<div class="sfsc-price">${price.toLocaleString()} cr${tradeIn ? `<br><span class="sfsc-mini">${cost.toLocaleString()} with trade-in</span>` : ""}</div>`;
    html += `<button type="button" data-action="buy" data-key="${esc(u.key)}" ${block && !(isGM && block === "Level too high") ? `disabled title="${esc(block)}"` : ""}><i class="fa-solid fa-cart-shopping"></i> ${block === "Installed" ? "Installed" : ownedU && ownedU.tier > u.tier ? "Has better" : ownedU ? "Upgrade" : "Buy"}</button></div>`;
  }
  html += `</div><p class="sfsc-mini">Homebrew catalog. One upgrade per line: a better one trades in the old for half its price. Selling pays back half. Prices follow the item price for each level.</p>`;
  return html;
}

function makeShipyardClass() {
  const Base = ApplicationV2();
  return class Shipyard extends Base {
    static DEFAULT_OPTIONS = {
      id: "sfsc-shipyard",
      classes: ["sfsc", "sfsc-shipyard"],
      tag: "div",
      window: { title: "Shipyard", icon: "fa-solid fa-store", resizable: true },
      position: { width: 640, height: 720 },
      actions: {
        category: function (e, t) {
          this.category = t.dataset.cat;
          this.render();
        },
        buy: Shipyard.#buy,
        sell: Shipyard.#sell,
        repair: function () {
          repairDialog(game.actors.get(this.actorId));
        }
      }
    };

    constructor(options = {}) {
      super(options);
      this.actorId = options.actorId;
      this.payerId = null;
      this.category = "all";
      this.search = "";
      this.showAll = false;
    }

    get title() {
      return `Shipyard: ${game.actors.get(this.actorId)?.name ?? ""}`;
    }

    async _renderHTML() {
      return shipyardHTML(this);
    }

    _replaceHTML(result, content) {
      content.innerHTML = result;
      content.querySelector('[data-change="payer"]')?.addEventListener("change", (ev) => {
        this.payerId = ev.currentTarget.value;
        this.render();
      });
      const filter = () => {
        const q = this.search.trim().toLowerCase();
        for (const row of content.querySelectorAll(".sfsc-shop [data-name]")) row.style.display = !q || row.dataset.name.includes(q) ? "" : "none";
      };
      content.querySelector('input[name="search"]')?.addEventListener("input", (ev) => {
        this.search = ev.currentTarget.value;
        filter();
      });
      content.querySelector('input[name="showAll"]')?.addEventListener("change", (ev) => {
        this.showAll = ev.currentTarget.checked;
        this.render();
      });
      filter();
    }

    static async #buy(event, target) {
      const a = game.actors.get(this.actorId);
      const u = upgradeByKey(target.dataset.key);
      if (!a || !u) return;
      const owned = installedUpgrades(rawShipOf(a)).find((x) => upgradeByKey(x.key)?.group === u.group);
      const tradeIn = owned ? Math.floor(num(owned.paid) / 2) : 0;
      const cost = Math.max(0, upgradePrice(u) - tradeIn);
      const payer = game.actors.get(this.payerId);
      const ok = await foundry.applications.api.DialogV2.confirm({
        window: { title: `Buy ${u.name}` },
        content: `<p>Install <strong>${esc(u.name)}</strong> on ${esc(a.name)} for <strong>${cost.toLocaleString()} credits</strong>${payer ? ` from ${esc(payer.name)}` : ""}?</p><p class="sfsc-mini">${esc(effectText(u))}${owned ? `. Trades in ${esc(upgradeByKey(owned.key)?.name)}.` : ""}</p>`
      });
      if (ok) await gm("buyUpgrade", { actorId: a.id, key: u.key, payerId: this.payerId });
    }

    static async #sell(event, target) {
      const a = game.actors.get(this.actorId);
      const u = upgradeByKey(target.dataset.key);
      if (!a || !u) return;
      const payer = game.actors.get(this.payerId);
      const ok = await foundry.applications.api.DialogV2.confirm({
        window: { title: `Sell ${u.name}` },
        content: `<p>Remove ${esc(u.name)} from ${esc(a.name)}${payer ? ` and pay half its price to ${esc(payer.name)}` : ""}?</p>`
      });
      if (ok) await gm("sellUpgrade", { actorId: a.id, key: u.key, payerId: this.payerId });
    }

    async close(options) {
      if (shipyard === this) shipyard = null;
      return super.close(options);
    }
  };
}

/* ------------------------------------------------------------------ */
/* Starship tab on the party sheet                                     */
/* ------------------------------------------------------------------ */

const PARTY_TAB = "sfsc-starship";

function partyTabHTML(party) {
  const isGM = game.user.isGM;
  const ship = partyShip(party);
  const ships = crewShips();
  let h = `<div class="sfsc sfsc-partytab">`;
  if (isGM && ships.length > 1) {
    h += `<label class="sfsc-row">Party starship <select data-sfsc-change="partyShip">${ships.map((a) => `<option value="${a.id}" ${a.id === ship?.id ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select></label>`;
  }
  if (!ship) {
    h += `<div class="sfsc-empty"><i class="fa-solid fa-rocket"></i><p>The party has no starship yet.</p>`;
    if (isGM) h += `<button type="button" data-sfsc="openPanel"><i class="fa-solid fa-rocket"></i> Open Starship Scenes</button>`;
    return h + `</div></div>`;
  }
  const s = shipOf(ship);
  const hp = hpOf(ship);
  const state = getState();
  const inScene = state?.playerShip === ship.id;

  h += hangarCard(ship).replace(/data-action="/g, 'data-sfsc="');

  // Weapons and abilities
  h += `<div class="sfsc-cols2"><div><h3 class="sfsc-h">Weapons</h3><div class="sfsc-list">`;
  if (!(s.weapons ?? []).length) h += `<p class="sfsc-mini">None.</p>`;
  for (const w of s.weapons ?? []) {
    h += `<div class="sfsc-item"><i class="fa-solid ${w.area ? "fa-burst" : "fa-crosshairs"}"></i><div><div class="sfsc-item-name">${esc(w.name)}</div><div class="sfsc-mini">${w.actions ?? 2} actions | ${typeof w.attack === "number" ? `attack ${signed(w.attack)}` : "gunner's attack"} | ${esc(w.damage)}${w.damageType ? ` ${esc(w.damageType)}` : ""}${w.area ? " | area" : ""}</div></div></div>`;
  }
  h += `</div></div><div><h3 class="sfsc-h">Stations</h3><div class="sfsc-chips">`;
  const roleCounts = {};
  for (const r of s.roles ?? []) roleCounts[r] = (roleCounts[r] ?? 0) + 1;
  h += Object.entries(roleCounts).map(([r, n]) => `<span class="sfsc-chip"><i class="${ROLE_ICONS[r] ?? "fa-solid fa-user"}"></i> ${esc(ROLE_LABELS[r] ?? r)}${n > 1 ? ` x${n}` : ""}</span>`).join("") || `<span class="sfsc-mini">Any.</span>`;
  h += `</div>`;
  for (const ab of s.abilities ?? []) h += `<p class="sfsc-mini"><strong>${esc(ab.name)}</strong> ${esc(ab.text)}</p>`;
  h += `</div></div>`;

  // Crew stations
  const prefs = party.getFlag(MOD, "stations") ?? {};
  const roleOpts = [...new Set([...(s.roles ?? []), ...Object.keys(ROLE_LABELS)])];
  h += `<h3 class="sfsc-h">Crew stations</h3><p class="sfsc-mini">Where each member usually sits. Starting a starship scene seats them there if the scene has that station.</p><div class="sfsc-list">`;
  for (const m of partyMembers(party)) {
    const can = isGM || m.testUserPermission?.(game.user, "OWNER");
    const cur = prefs[m.id] ?? "";
    const seat = inScene ? state.roles.find((r) => r.actorId === m.id) : null;
    h += `<div class="sfsc-item"><img src="${esc(m.img)}" alt=""><div><div class="sfsc-item-name">${esc(m.name)}</div>${seat ? `<div class="sfsc-mini">Now at ${esc(slotLabel(state, seat.slot))}</div>` : ""}</div>`;
    h += `<select data-sfsc-change="station" data-actor="${m.id}" ${can ? "" : "disabled"}><option value="">No usual station</option>${roleOpts.map((r) => `<option value="${r}" ${r === cur ? "selected" : ""}>${esc(ROLE_LABELS[r] ?? r)}</option>`).join("")}</select></div>`;
  }
  if (!partyMembers(party).length) h += `<p class="sfsc-mini">The party has no members.</p>`;
  h += `</div>`;

  // Scene and rules
  h += `<div class="sfsc-btns sfsc-foot">`;
  h += inScene ? `<button type="button" data-sfsc="openPanel"><i class="fa-solid fa-rocket"></i> Open the running scene: ${esc(state.sceneName)}</button>` : isGM ? `<button type="button" data-sfsc="startScenes"><i class="fa-solid fa-play"></i> Start a starship scene</button>` : "";
  h += `<button type="button" data-sfsc="rules"><i class="fa-solid fa-book"></i> Rules</button>`;
  if (isGM) h += `<button type="button" data-sfsc="editShip" data-actor="${ship.id}"><i class="fa-solid fa-sliders"></i> Edit starship</button>`;
  h += `<button type="button" data-sfsc="openSheet" data-actor="${ship.id}"><i class="fa-solid fa-id-card"></i> Actor sheet</button></div>`;

  // Log
  const log = rawShipOf(ship)?.log ?? [];
  h += `<h3 class="sfsc-h">Ship's log</h3><div class="sfsc-log">`;
  h += log.length ? log.map((e) => `<div><span class="sfsc-mini">${esc(new Date(e.t).toLocaleDateString())}</span> ${esc(e.text)}</div>`).join("") : `<p class="sfsc-mini">Nothing logged yet. Purchases, repairs, docking and scenes show up here.</p>`;
  h += `</div></div>`;
  void hp;
  return h;
}

function bindPartyTab(app, root, party) {
  const pane = root.querySelector(`.tab[data-tab="${PARTY_TAB}"]`);
  if (!pane) return;
  pane.addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-sfsc]");
    if (!t || t.disabled) return;
    ev.preventDefault();
    const a = t.dataset.actor ? game.actors.get(t.dataset.actor) : null;
    switch (t.dataset.sfsc) {
      case "openShipyard": return openShipyard(a);
      case "repairShip": return repairDialog(a);
      case "toggleDock": return a && gm("setDocked", { actorId: a.id, docked: !isDocked(a) });
      case "openPanel": return openPanel();
      case "startScenes": {
        const p = openPanel();
        p.tabName = "scenes";
        return p.render();
      }
      case "rules": return openRules();
      case "editShip": return openShipEditor(a);
      case "openSheet": return a?.sheet?.render(true);
    }
  });
  pane.addEventListener("change", (ev) => {
    const t = ev.target.closest("[data-sfsc-change]");
    if (!t) return;
    if (t.dataset.sfscChange === "partyShip") gm("setPartyShip", { partyId: party.id, shipId: t.value });
    if (t.dataset.sfscChange === "station") gm("setStation", { partyId: party.id, actorId: t.dataset.actor, role: t.value });
  });
}

/** Add a Starship tab to the system's party sheet. */
function injectPartyTab(app, html) {
  const party = app?.actor;
  if (party?.type !== "party") return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  const form = root?.matches?.("form") ? root : root?.querySelector?.("form") ?? root;
  const nav = form?.querySelector?.("nav.sub-nav") ?? form?.querySelector?.("nav");
  const container = form?.querySelector?.(".container") ?? form?.querySelector?.("section.container");
  if (!nav || !container) return;
  if (!nav.querySelector(`[data-tab="${PARTY_TAB}"]`)) {
    const a = document.createElement("a");
    a.dataset.tab = PARTY_TAB;
    a.innerHTML = `<i class="fa-solid fa-rocket"></i> Starship`;
    nav.append(a);
  }
  container.querySelector(`.tab[data-tab="${PARTY_TAB}"]`)?.remove();
  const pane = document.createElement("div");
  pane.className = "tab sfsc-party-pane";
  pane.dataset.tab = PARTY_TAB;
  pane.innerHTML = partyTabHTML(party);
  container.append(pane);
  bindPartyTab(app, form, party);
  // Tabs are bound before this hook runs. Re-activate so a remembered Starship tab shows.
  const tabs = app._tabs?.[0];
  if (tabs?.active === PARTY_TAB) tabs.activate(PARTY_TAB);
}

function makePanelClass() {
  const Base = ApplicationV2();
  return class StarshipPanel extends Base {
    static DEFAULT_OPTIONS = {
      id: "sfsc-panel",
      classes: ["sfsc", "sfsc-panel"],
      tag: "div",
      window: { title: "Starship Scene", icon: "fa-solid fa-rocket", resizable: true },
      position: { width: 860, height: 760 },
      actions: {
        sfscTab: StarshipPanel.#tab,
        rules: () => openRules(),
        stationCard: (e, t) => showStationCard(t.dataset.slot),
        nextRound: () => gm("nextRound"),
        runAll: () => gm("runAllRoutines"),
        runRoutine: (e, t) => gm("runRoutine", { actorId: t.dataset.actor }),
        endScene: StarshipPanel.#endScene,
        initiative: StarshipPanel.#initiative,
        addThreat: StarshipPanel.#addThreat,
        removeThreat: (e, t) => gm("removeThreat", { actorId: t.dataset.actor }),
        adjust: (e, t) => gm("adjust", { key: t.dataset.key, delta: num(t.dataset.delta) }),
        shipStat: (e, t) => gm("shipStat", { actorId: t.dataset.actor, field: t.dataset.field, delta: num(t.dataset.delta) }),
        shipStatSet: StarshipPanel.#shipStatSet,
        toggleStatus: (e, t) => gm("toggleStatus", { actorId: t.dataset.actor, key: t.dataset.key, value: t.dataset.value }),
        statusMenu: StarshipPanel.#statusMenu,
        claimRole: (e, t) => gm("setCrew", { slot: t.dataset.slot, actorId: game.user.character?.id }),
        leaveRole: (e, t) => gm("setCrew", { slot: t.dataset.slot, actorId: null }),
        rollAction: (e, t) => rollAction(t.dataset.slot, t.dataset.id),
        fireWeapon: (e, t) => fireWeapon(t.dataset.slot, t.dataset.id),
        startScene: StarshipPanel.#startScene,
        editScene: (e, t) => new (sceneEditorClass())({ sceneKey: t.dataset.key }).render(true),
        newScene: () => new (sceneEditorClass())({ sceneKey: null }).render(true),
        copyScene: StarshipPanel.#copyScene,
        deleteScene: StarshipPanel.#deleteScene,
        importData: async function () {
          await importAdventureData();
          this.tabName = "scenes";
          this.render();
        },
        restoreScenes: StarshipPanel.#restoreScenes,
        editShip: (e, t) => openShipEditor(game.actors.get(t.dataset.actor)),
        openSheet: (e, t) => game.actors.get(t.dataset.actor)?.sheet?.render(true),
        newShip: StarshipPanel.#newShip,
        newFromTemplate: () => newFromTemplateDialog().then(() => panel?.render()),
        linkActor: () => linkActorDialog().then(() => panel?.render()),
        deleteTemplate: StarshipPanel.#deleteTemplate,
        openShipyard: (e, t) => openShipyard(game.actors.get(t.dataset.actor)),
        repairShip: (e, t) => repairDialog(game.actors.get(t.dataset.actor)),
        toggleDock: (e, t) => {
          const a = game.actors.get(t.dataset.actor);
          if (a) gm("setDocked", { actorId: a.id, docked: !isDocked(a) });
        }
      }
    };

    tabName = "scene";

    async _prepareContext() {
      return { state: getState() };
    }

    async _renderHTML(context) {
      const state = context.state;
      const isGM = game.user.isGM;
      if (!isGM && !["scene", "hangar"].includes(this.tabName)) this.tabName = "scene";
      let html = "";
      if (isGM) {
        html += `<nav class="sfsc-tabs">` +
          [["scene", "Scene"], ["scenes", "Scenes"], ["ships", "Starships"], ["hangar", "Hangar"]].map(([k, l]) => `<a data-action="sfscTab" data-tab="${k}" class="${this.tabName === k ? "active" : ""}">${l}</a>`).join("") +
          `<a class="sfsc-rules" data-action="rules"><i class="fa-solid fa-book"></i> Rules</a></nav>`;
      } else {
        html += `<nav class="sfsc-tabs">` +
          [["scene", "Scene"], ["hangar", "Hangar"]].map(([k, l]) => `<a data-action="sfscTab" data-tab="${k}" class="${this.tabName === k ? "active" : ""}">${l}</a>`).join("") +
          `<a class="sfsc-rules" data-action="rules"><i class="fa-solid fa-book"></i> Rules</a></nav>`;
      }
      html += `<div class="sfsc-body">`;
      if (this.tabName === "scenes") html += scenesView();
      else if (this.tabName === "ships") html += shipsView();
      else if (this.tabName === "hangar") html += hangarView();
      else if (state) html += sceneView(state);
      else {
        const ready = getScenes().length > 0;
        html += `<div class="sfsc-empty"><i class="fa-solid fa-rocket"></i><p>No starship scene is running.</p>`;
        if (isGM && !ready) html += `<p>Start by setting up the Guilt of the Grave World ships and scenes.</p><button type="button" class="sfsc-big" data-action="importData"><i class="fa-solid fa-download"></i> Set up ships and scenes</button>`;
        else if (isGM) html += `<button type="button" class="sfsc-big" data-action="sfscTab" data-tab="scenes"><i class="fa-solid fa-play"></i> Pick a scene to start</button>`;
        html += `</div>`;
      }
      html += `</div>`;
      return html;
    }

    _replaceHTML(result, content) {
      content.innerHTML = result;
      for (const el of content.querySelectorAll("[data-change]")) {
        el.addEventListener("change", (ev) => {
          const t = ev.currentTarget;
          if (t.dataset.change === "setCrew") gm("setCrew", { slot: t.dataset.slot, actorId: t.value || null });
          if (t.dataset.change === "setAllsix") gm("setAllsix", { slot: t.value || null });
        });
      }
    }

    static #tab(event, target) {
      this.tabName = target.dataset.tab;
      this.render();
    }

    static async #endScene() {
      const ok = await foundry.applications.api.DialogV2.confirm({ window: { title: "End starship scene" }, content: "<p>End the scene? Ship damage stays as it is.</p>" });
      if (ok) gm("endScene");
    }

    static async #initiative() {
      const state = getState();
      if (!state) return;
      const rows = [];
      for (const id of state.threats) {
        const a = game.actors.get(id);
        const ini = shipOf(a)?.initiative;
        if (!a || !ini) continue;
        const roll = await new Roll(`1d20 + ${num(ini.mod)}`).evaluate();
        rows.push(`${esc(a.name)}: <strong>${roll.total}</strong> (${esc(skillLabel(ini.skill))})`);
      }
      await chat(`<h3>Threat initiative</h3><p>${rows.join("<br>")}</p><p class="sfsc-mini">PCs roll initiative with the skill that fits how they entered the scene. A pilot likely rolls Piloting.</p>`, { whisperGM: true });
    }

    static async #addThreat() {
      const state = getState();
      const options = allShips().filter((a) => shipOf(a).kind === "threat" && !state?.threats?.includes(a.id));
      if (!options.length) return ui.notifications.info("No other threat ships exist. Create one on the Starships tab.");
      const res = await pickDialog({
        title: "Add a threat",
        okLabel: "Add",
        content: options.map((a, i) => `<label class="sfsc-opt"><input type="radio" name="actor" value="${a.id}" ${i === 0 ? "checked" : ""}> ${esc(a.name)}</label>`).join("")
      });
      if (res?.actor) gm("addThreat", { actorId: res.actor });
    }

    static async #shipStatSet(event, target) {
      const a = game.actors.get(target.dataset.actor);
      if (!a) return;
      const field = target.dataset.field;
      const cur = field === "temp" ? hpOf(a).temp : hpOf(a).value;
      const res = await pickDialog({ title: `${a.name}: ${field === "temp" ? "Shields" : "Hull"}`, okLabel: "Set", content: `<label class="sfsc-opt">Value <input type="number" name="value" value="${cur}"></label>` });
      if (res && res.value !== undefined) gm("shipStat", { actorId: a.id, field, value: num(res.value) });
    }

    static async #statusMenu(event, target) {
      const id = target.dataset.actor;
      const state = getState();
      const st = state?.statuses?.[id] ?? {};
      const res = await pickDialog({
        title: "Status",
        okLabel: "Apply",
        content:
          `<label class="sfsc-opt"><input type="checkbox" name="offGuard" value="1" ${st.offGuard ? "checked" : ""}> Off-guard (-2 AC)</label>` +
          `<label class="sfsc-opt">AC bonus <input type="number" name="acBonus" value="${num(st.acBonus)}" min="0" max="5"></label>` +
          `<label class="sfsc-opt">Frightened <input type="number" name="frightened" value="${num(st.frightened)}" min="0" max="4"></label>`
      });
      if (!res || res === "cancel") return;
      if (!!res.offGuard?.length !== !!st.offGuard) await gm("toggleStatus", { actorId: id, key: "offGuard" });
      await gm("toggleStatus", { actorId: id, key: "acBonus", value: res.acBonus });
      await gm("toggleStatus", { actorId: id, key: "frightened", value: res.frightened });
    }

    static async #startScene(event, target) {
      const scene = getScenes().find((s) => s.key === target.dataset.key);
      if (!scene) return;
      const pcs = game.actors.filter((a) => a.type === "character" && a.hasPlayerOwner);
      const party = game.actors.find((a) => a.type === "party");
      const partySize = party?.members?.length || pcs.length || num(game.settings.get(MOD, "partySize"), 5);
      const player = shipByKey(scene.playerShip);
      const profile = scene.playerProfile ? shipOf(player)?.profiles?.[scene.playerProfile] : null;
      let content = `<p class="sfsc-readaloud">${esc(scene.intro)}</p>`;
      content += `<label class="sfsc-opt">Party size <input type="number" name="partySize" value="${partySize}" min="1" max="8"></label>`;
      content += `<label class="sfsc-opt"><input type="checkbox" name="scale" value="1" ${game.settings.get(MOD, "scaleDefault") ? "checked" : ""}> Scale threat HP and point goals for party size (the adventure assumes 4)</label>`;
      if (profile) content += `<label class="sfsc-opt"><input type="checkbox" name="applyProfile" value="1" checked> Load the ${esc(profile.label ?? scene.playerProfile)} stat block for ${esc(player.name)}</label>`;
      content += `<label class="sfsc-opt"><input type="checkbox" name="repair" value="1" checked> Repair ${esc(player?.name ?? "the crew's ship")} to full hull and shields</label>`;
      if (scene.driftPrep) {
        content += `<p class="sfsc-h">Diaspora Drifting failures</p><select name="drift">` +
          `<option value="primed">0 failures: Starship Primed (+1 item)</option><option value="none" selected>1 to 2 failures: no change</option>` +
          `<option value="minor">3 to 4 failures: Minor Starship Damage (-1 circumstance)</option><option value="major">5 to 6 failures: Major Starship Damage (-2 circumstance)</option></select>`;
      }
      const res = await pickDialog({ title: `Start: ${scene.name}`, okLabel: "Start", content });
      if (!res || res === "cancel") return;
      const drift = {
        primed: { value: 1, type: "item", label: "Starship Primed" },
        minor: { value: -1, type: "circumstance", label: "Minor Starship Damage" },
        major: { value: -2, type: "circumstance", label: "Major Starship Damage" }
      }[res.drift];
      await gm("startScene", {
        sceneKey: scene.key,
        partySize: num(res.partySize, partySize),
        scale: !!res.scale?.length,
        applyProfile: !!res.applyProfile?.length,
        repair: !!res.repair?.length,
        checkMod: drift ?? null
      });
      this.tabName = "scene";
      this.render();
    }

    static async #copyScene(event, target) {
      const scenes = getScenes();
      const s = scenes.find((x) => x.key === target.dataset.key);
      if (!s) return;
      const copy = clone(s);
      copy.key = `${s.key}-copy-${fu().randomID(4).toLowerCase()}`;
      copy.name = `${s.name} (copy)`;
      scenes.push(copy);
      await setList("scenes", scenes);
      this.render();
    }

    static async #deleteScene(event, target) {
      const scenes = getScenes();
      const s = scenes.find((x) => x.key === target.dataset.key);
      if (!s) return;
      const ok = await foundry.applications.api.DialogV2.confirm({ window: { title: "Delete scene" }, content: `<p>Delete the scene <strong>${esc(s.name)}</strong>? Ships are not touched.</p>` });
      if (!ok) return;
      await setList("scenes", scenes.filter((x) => x.key !== s.key));
      this.render();
    }

    static async #restoreScenes() {
      const ok = await foundry.applications.api.DialogV2.confirm({ window: { title: "Restore default scenes" }, content: "<p>Overwrite the adventure's scenes with the defaults? Your own scenes stay. Ships are not touched.</p>" });
      if (!ok) return;
      await importAdventureData({ overwriteScenes: true });
      this.render();
    }

    static async #deleteTemplate(event, target) {
      const list = getList("templates");
      const t = list[num(target.dataset.index)];
      if (!t) return;
      const ok = await foundry.applications.api.DialogV2.confirm({ window: { title: "Delete template" }, content: `<p>Delete the template <strong>${esc(t.name)}</strong>? Ships built from it stay.</p>` });
      if (!ok) return;
      list.splice(num(target.dataset.index), 1);
      await setList("templates", list);
      this.render();
    }

    static async #newShip(event, target) {
      const kind = target.dataset.kind;
      const folder = await ensureFolder();
      const base = {
        key: `custom-${fu().randomID(6).toLowerCase()}`,
        name: kind === "player" ? "New Starship" : kind === "threat" ? "New Threat" : "New Ship",
        kind,
        img: `modules/${MOD}/assets/ships/${kind === "player" ? "explorer" : kind === "threat" ? "fighter" : "transport"}.webp`,
        size: "grg",
        level: 1,
        description: "",
        ac: kind === "ally" ? null : 15,
        saves: { fortitude: 8, reflex: 6, will: kind === "player" ? 4 : null },
        hp: kind === "ally" ? 0 : 30,
        shields: { max: kind === "player" ? 5 : 0, regen: kind === "player" ? 3 : 0 },
        weapons: [],
        abilities: [],
        roles: kind === "player" ? ["captain", "engineer", "gunner", "gunner", "magic-officer", "pilot", "science-officer"] : undefined,
        concierge: kind === "player" ? { enabled: false, bonus: 7, allsix: 1 } : undefined,
        initiative: kind === "threat" ? { skill: "piloting", mod: 8 } : undefined,
        skills: kind === "threat" ? { piloting: 8 } : undefined,
        routine: kind === "threat" ? { actions: 2, text: "", steps: [] } : undefined
      };
      const [actor] = await Actor.createDocuments([shipToActorData(base, folder?.id)]);
      if (actor) openShipEditor(actor);
      this.render();
    }
  };
}

/** Create a ship actor from a frame template or a saved template. */
async function createFromTemplate({ source, level, kind, name }) {
  if (!game.user.isGM) return ui.notifications.warn("GM only.");
  let ship;
  if (source?.startsWith("custom:")) {
    const t = getList("templates")[num(source.slice(7))];
    if (!t) return ui.notifications.warn("That template no longer exists.");
    ship = clone(t);
    ship.key = `custom-${fu().randomID(6).toLowerCase()}`;
    if (name) ship.name = name;
  } else {
    ship = buildFromTemplate(source, level, kind, name);
    if (!ship) return ui.notifications.warn("Unknown template.");
    ship.key = `custom-${source}-${fu().randomID(6).toLowerCase()}`;
  }
  const folder = await ensureFolder();
  const [actor] = await Actor.createDocuments([shipToActorData(ship, folder?.id)]);
  if (actor) ui.notifications.info(`Created ${actor.name}.`);
  return actor;
}

async function newFromTemplateDialog() {
  const custom = getList("templates");
  let content = `<p class="sfsc-mini">${esc(TEMPLATE_TABLE_NOTE)}</p><p class="sfsc-h">Template</p><select name="source">`;
  content += `<optgroup label="Frames (scale to any level)">` + TEMPLATES.map((t) => `<option value="${t.key}">${esc(t.label)}${t.threatOnly ? " (threat only)" : ""}</option>`).join("") + `</optgroup>`;
  if (custom.length) content += `<optgroup label="Your templates (fixed stats)">` + custom.map((t, i) => `<option value="custom:${i}">${esc(t.name)}</option>`).join("") + `</optgroup>`;
  content += `</select>`;
  content += `<label class="sfsc-opt">Name <input type="text" name="name" placeholder="Leave empty for the template name"></label>`;
  content += `<label class="sfsc-opt">Level <input type="number" name="level" value="4" min="-1" max="20"></label>`;
  content += `<label class="sfsc-opt">Use as <select name="kind"><option value="threat">Threat</option><option value="player">Crew ship</option></select></label>`;
  content += `<p class="sfsc-mini">Level and Use as only apply to frames.</p>`;
  content += `<div class="sfsc-mini">${TEMPLATES.map((t) => `<p><strong>${esc(t.label)}</strong> ${esc(t.blurb)}</p>`).join("")}</div>`;
  const res = await pickDialog({ title: "New starship from template", okLabel: "Create", content });
  if (!res || res === "cancel") return null;
  const actor = await createFromTemplate({ source: res.source, level: num(res.level, 4), kind: res.kind, name: res.name?.trim() });
  if (actor) openShipEditor(actor);
  return actor;
}

/* ------------------------------------------------------------------ */
/* Action library, rules journal and station cards                     */
/* ------------------------------------------------------------------ */

/** Every role action from the adventure's scenes and your own scenes, without duplicates. */
function actionLibrary() {
  const out = new Map();
  const add = (scene, a) => {
    const sig = `${a.name}|${JSON.stringify(a.outcomes ?? {})}|${JSON.stringify(a.checks ?? [])}`;
    const e = out.get(sig) ?? { action: clone(a), scenes: [] };
    if (!e.scenes.includes(scene.name)) e.scenes.push(scene.name);
    out.set(sig, e);
  };
  for (const sc of SCENES) for (const a of sc.actions ?? []) add(sc, a);
  for (const sc of getScenes()) for (const a of sc.actions ?? []) add(sc, a);
  return [...out.values()];
}

async function openRules() {
  let entry = game.journal?.find((j) => j.getFlag?.(MOD, "rules"));
  if (game.user.isGM && (!entry || num(entry.getFlag(MOD, "rules")) < RULES_VERSION)) {
    const pages = rulesPages(actionLibrary()).map((pg, i) => ({ name: pg.name, type: "text", sort: (i + 1) * 100, text: { content: pg.content, format: 1 } }));
    const ownership = { default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER };
    if (entry) {
      const old = entry.pages?.map((pg) => pg.id) ?? [];
      if (old.length) await entry.deleteEmbeddedDocuments("JournalEntryPage", old);
      await entry.createEmbeddedDocuments("JournalEntryPage", pages);
      await entry.update({ [`flags.${MOD}.rules`]: RULES_VERSION, ownership });
    } else {
      entry = await JournalEntry.create({ name: RULES_NAME, ownership, pages, flags: { [MOD]: { rules: RULES_VERSION } } });
    }
  }
  if (!entry) return ui.notifications.warn("The GM hasn't opened the starship rules yet. Ask them to click Rules once.");
  entry.sheet?.render(true);
}

/** A card with everything a station can do, with the seated PC's modifiers. */
async function showStationCard(slot) {
  const state = getState();
  if (!state) return;
  const r = state.roles.find((x) => x.slot === slot);
  if (!r) return;
  const actor = crewActor(state, slot);
  const isConcierge = r.actorId === CONCIERGE;
  const who = isConcierge ? "Captain Concierge" : actor?.name ?? "Empty";
  const { mods } = crewModifiers(state, slot);
  const extra = sumMods(mods);
  const modFor = (skill) => {
    const base = isConcierge ? num(state.concierge?.bonus, 7) : statMod(statisticFor(actor, skill));
    return base === null ? null : base + extra;
  };
  const here = state.actions.filter((a) => (a.roles ?? []).includes(r.role));
  let h = `<div class="sfsc-card-body"><p class="sfsc-sub">${esc(slotLabel(state, slot))}: ${esc(who)}${mods.length ? ` | ${mods.map((m) => `${esc(m.label)} ${signed(m.modifier)}`).join(", ")}` : ""}</p>`;
  h += `<h3 class="sfsc-h">In this scene</h3>`;
  if (r.role === "gunner") {
    const player = game.actors.get(state.playerShip);
    for (const w of shipOf(player)?.weapons ?? []) {
      let atk;
      if (typeof w.attack === "number" || /^\d+$/.test(String(w.attack))) atk = num(w.attack);
      else if (isConcierge) atk = num(state.concierge?.bonus, 7);
      else if (actor) atk = gunnerAttackModifiers(actor).reduce((t, m) => t + m.modifier, 0);
      const total = atk === undefined ? null : atk + extra + num(state.gunnerBonus);
      h += `<div class="sfsc-card-act"><strong>${esc(w.name)}</strong> <span class="sfsc-glyph">${actionGlyph(w.actions)}</span> Attack ${total === null ? "?" : signed(total)} vs AC. Damage ${esc(w.damage)} ${esc(w.damageType)}${(w.traits ?? []).length ? ` (${esc(w.traits.join(", "))})` : ""}.${w.area ? " One roll against each target you pick." : ""}</div>`;
    }
  }
  if (!here.length && r.role !== "gunner") h += `<p>No actions for this station in this scene.</p>`;
  for (const a of here) {
    const checks = (a.checks ?? []).map((c) => {
      const m = modFor(c.skill);
      return `${esc(skillLabel(c.skill))} <strong>${m === null ? "n/a" : signed(m)}</strong> vs DC ${c.dc}`;
    });
    h += `<div class="sfsc-card-act"><strong>${esc(a.name)}</strong> <span class="sfsc-glyph">${actionGlyph(a.actions)}</span> ${esc(a.text)}`;
    if (checks.length) h += `<br>${checks.join(" | ")}`;
    for (const d of DEGREES.slice().reverse()) if (a.outcomes?.[d]?.text) h += `<br><span class="sfsc-deg-${d}">${DEGREE_LABEL[d]}</span> ${esc(a.outcomes[d].text)}`;
    h += `</div>`;
  }
  const sigs = new Set(here.map((a) => a.name));
  const elsewhere = actionLibrary().filter((e) => (e.action.roles ?? []).includes(r.role) && !sigs.has(e.action.name));
  if (elsewhere.length) {
    h += `<details><summary class="sfsc-h">Elsewhere in the adventure (${elsewhere.length})</summary><p class="sfsc-mini">Not in this scene. The GM can add them from the scene editor.</p>`;
    h += elsewhere.map((e) => `<div class="sfsc-card-act dim">${actionHTML(e.action, { scenes: e.scenes })}</div>`).join("");
    h += `</details>`;
  }
  h += `<p class="sfsc-mini">You also have 1 action left over each turn for something small.</p></div>`;
  await foundry.applications.api.DialogV2.wait({
    window: { title: `${ROLE_LABELS[r.role] ?? r.role}: what you can do`, icon: ROLE_ICONS[r.role] },
    position: { width: 560 },
    content: h,
    buttons: [{ action: "ok", label: "Close", default: true }],
    rejectClose: false
  });
}

let PanelClass = null;
function openPanel() {
  PanelClass ??= makePanelClass();
  panel ??= new PanelClass();
  panel.render(true);
  return panel;
}
let refreshTimer = null;
function refreshPanels() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    if (panel?.rendered) panel.render();
    if (shipyard?.rendered) shipyard.render();
    for (const app of Object.values(ui.windows ?? {})) {
      if (app?.actor?.type === "party" && app.rendered && app._tabs?.[0]?.active === PARTY_TAB) app.render(false);
    }
  }, 50);
}

/* ------------------------------------------------------------------ */
/* Ship editor                                                         */
/* ------------------------------------------------------------------ */

const ROLE_KEYS = Object.keys(ROLE_LABELS);
const STEP_TYPES = { check: "Check vs DC", strike: "Strike", save: "Hazard save (ships)", crewSave: "Crew saves", note: "Note only" };

function input(name, value, { type = "text", cls = "", placeholder = "", attrs = "" } = {}) {
  return `<input type="${type}" name="${name}" value="${esc(value ?? "")}" class="${cls}" placeholder="${esc(placeholder)}" ${attrs}>`;
}
function select(name, value, options) {
  return `<select name="${name}">${Object.entries(options).map(([k, l]) => `<option value="${esc(k)}" ${String(value ?? "") === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
}

let ShipEditorClass = null;
function openShipEditor(actor) {
  if (!actor) return;
  if (!game.user.isGM) return ui.notifications.warn("GM only.");
  ShipEditorClass ??= makeShipEditorClass();
  new ShipEditorClass({ actorId: actor.id }).render(true);
}

function readForm(root) {
  const data = {};
  for (const el of root.querySelectorAll("[name]")) {
    if (el.type === "checkbox") data[el.name] = el.checked;
    else data[el.name] = el.value;
  }
  return fu().expandObject(data);
}

function makeShipEditorClass() {
  const Base = ApplicationV2();
  return class ShipEditor extends Base {
    static DEFAULT_OPTIONS = {
      classes: ["sfsc", "sfsc-editor"],
      tag: "div",
      window: { title: "Starship", icon: "fa-solid fa-sliders", resizable: true },
      position: { width: 720, height: 780 },
      actions: {
        save: ShipEditor.#save,
        addWeapon: ShipEditor.#add("weapons", () => ({ id: fu().randomID(6).toLowerCase(), name: "New Weapon", actions: 2, attack: "gunner", traits: [], damage: "1d6+3", damageType: "", area: false })),
        addAbility: ShipEditor.#add("abilities", () => ({ name: "New Ability", actions: 2, text: "" })),
        addStep: ShipEditor.#add("routine.steps", () => ({ name: "New Step", type: "check", skill: "piloting", vs: "shipWill", effects: {} })),
        remove: ShipEditor.#remove,
        pickImg: ShipEditor.#pickImg,
        saveTemplate: ShipEditor.#saveTemplate,
        relevel: ShipEditor.#relevel
      }
    };

    constructor(options) {
      super({ ...options, id: `sfsc-ship-${options.actorId}` });
      this.actorId = options.actorId;
      this.draft = null;
    }

    get actor() {
      return game.actors.get(this.actorId);
    }
    get title() {
      return `Starship: ${this.actor?.name ?? ""}`;
    }

    async _prepareContext() {
      if (!this.draft) {
        const a = this.actor;
        const s = clone(rawShipOf(a)) ?? {};
        s.name = a.name;
        s.img = a.img;
        s.hp = num(s.hp ?? hpOf(a).max);
        s.saves ??= {};
        s.shields ??= { max: 0, regen: 0 };
        s.weapons ??= [];
        s.abilities ??= [];
        if (s.kind === "threat") s.routine ??= { actions: 2, text: "", steps: [] };
        this.draft = s;
      }
      return { s: this.draft };
    }

    /** Pull the current form values into the draft before re-rendering. */
    _syncDraft() {
      if (!this.element) return;
      const root = this.element.querySelector(".sfsc-form");
      if (!root) return;
      this.draft = formToShip(readForm(root), this.draft);
    }

    async _renderHTML({ s }) {
      const kind = s.kind ?? "threat";
      let h = `<div class="sfsc-form">`;
      h += `<div class="sfsc-ed-head"><img src="${esc(s.img)}" data-action="pickImg" title="Change image">`;
      h += `<div class="sfsc-ed-fields"><label>Name ${input("name", s.name)}</label>`;
      h += `<label>Kind ${select("kind", kind, { player: "Crew starship", threat: "Threat", ally: "Other ship (no stats)" })}</label>`;
      h += `<label>Level ${input("level", s.level, { type: "number" })}</label>`;
      h += `<label>Key ${input("key", s.key, { attrs: "readonly" })}</label></div></div>`;
      h += `<input type="hidden" name="img" value="${esc(s.img)}">`;
      h += `<label class="sfsc-wide">Description (HTML)<textarea name="description" rows="3">${esc(s.description)}</textarea></label>`;

      h += `<fieldset><legend>Defenses</legend><div class="sfsc-cols">`;
      h += `<label>AC ${input("ac", s.ac, { type: "number", placeholder: "none" })}</label>`;
      h += `<label>Fort ${input("saves.fortitude", s.saves?.fortitude, { type: "number", placeholder: "none" })}</label>`;
      h += `<label>Ref ${input("saves.reflex", s.saves?.reflex, { type: "number", placeholder: "none" })}</label>`;
      h += `<label>Will ${input("saves.will", s.saves?.will, { type: "number", placeholder: "none" })}</label>`;
      h += `<label>HP ${input("hp", s.hp, { type: "number" })}</label>`;
      h += `<label>Shields ${input("shields.max", s.shields?.max, { type: "number" })}</label>`;
      h += `<label>Regen ${input("shields.regen", s.shields?.regen, { type: "number" })}</label>`;
      h += `<label><input type="checkbox" name="hazard" ${s.hazard ? "checked" : ""}> Hazard</label>`;
      h += `</div></fieldset>`;

      if (kind === "player") {
        h += `<fieldset><legend>Crew</legend>`;
        h += `<label class="sfsc-wide">Default roles (comma list: ${ROLE_KEYS.join(", ")}) ${input("rolesText", (s.roles ?? []).join(", "))}</label>`;
        h += `<div class="sfsc-cols"><label><input type="checkbox" name="concierge.enabled" ${s.concierge?.enabled !== false && s.concierge ? "checked" : ""}> VI crew (Captain Concierge)</label>`;
        h += `<label>VI skill bonus ${input("concierge.bonus", s.concierge?.bonus ?? 7, { type: "number" })}</label>`;
        h += `<label>Allsix bonus ${input("concierge.allsix", s.concierge?.allsix ?? 1, { type: "number" })}</label></div>`;
        if (s.profiles) h += `<p class="sfsc-mini">Stat profiles: ${Object.entries(s.profiles).map(([k, p]) => `${esc(p.label ?? k)}`).join(", ")}. Scenes load these at start if you tick the box.</p>`;
        h += `</fieldset>`;
      }

      if (kind === "threat") {
        h += `<fieldset><legend>Skills</legend><div class="sfsc-cols">`;
        h += `<label>Initiative skill ${input("initiative.skill", s.initiative?.skill)}</label>`;
        h += `<label>Initiative mod ${input("initiative.mod", s.initiative?.mod, { type: "number" })}</label></div>`;
        h += `<label class="sfsc-wide">Skills (arcana +14, piloting +12) ${input("skillsText", skillMapText(s.skills))}</label></fieldset>`;
      }

      if (kind !== "ally") {
        h += `<fieldset><legend>Weapons</legend>`;
        h += `<p class="sfsc-mini">Attack "gunner" uses the gunner's martial proficiency and Dexterity. A number is a fixed attack bonus.</p>`;
        s.weapons.forEach((w, i) => {
          h += `<div class="sfsc-rowed"><input type="hidden" name="weapons.${i}.id" value="${esc(w.id)}">`;
          h += `${input(`weapons.${i}.name`, w.name, { placeholder: "Name" })}`;
          h += `<label>Actions ${input(`weapons.${i}.actions`, w.actions, { type: "number", cls: "tiny" })}</label>`;
          h += `<label>Attack ${input(`weapons.${i}.attack`, w.attack, { cls: "small" })}</label>`;
          h += `<label>Damage ${input(`weapons.${i}.damage`, w.damage, { cls: "small" })}</label>`;
          h += `<label>Type ${input(`weapons.${i}.damageType`, w.damageType, { cls: "small" })}</label>`;
          h += `<label>Traits ${input(`weapons.${i}.traitsText`, (w.traits ?? []).join(", "), { cls: "small" })}</label>`;
          h += `<label><input type="checkbox" name="weapons.${i}.area" ${w.area ? "checked" : ""}> Area</label>`;
          h += `<a data-action="remove" data-list="weapons" data-index="${i}" title="Remove"><i class="fa-solid fa-trash"></i></a></div>`;
        });
        h += `<button type="button" data-action="addWeapon"><i class="fa-solid fa-plus"></i> Weapon</button></fieldset>`;
      }

      h += `<fieldset><legend>Abilities (reference text)</legend>`;
      s.abilities.forEach((ab, i) => {
        h += `<div class="sfsc-rowed">${input(`abilities.${i}.name`, ab.name, { placeholder: "Name" })}<label>Actions ${input(`abilities.${i}.actions`, ab.actions, { cls: "tiny" })}</label>`;
        h += `<a data-action="remove" data-list="abilities" data-index="${i}"><i class="fa-solid fa-trash"></i></a></div>`;
        h += `<textarea name="abilities.${i}.text" rows="2">${esc(ab.text)}</textarea>`;
      });
      h += `<button type="button" data-action="addAbility"><i class="fa-solid fa-plus"></i> Ability</button></fieldset>`;

      if (kind === "threat") {
        const r = s.routine ?? { steps: [] };
        h += `<fieldset><legend>Routine</legend><div class="sfsc-cols"><label>Actions ${input("routine.actions", r.actions, { type: "number" })}</label></div>`;
        h += `<label class="sfsc-wide">Text<textarea name="routine.text" rows="2">${esc(r.text)}</textarea></label>`;
        h += `<p class="sfsc-mini">Effects use short codes split by ";". ship:offGuard, ship:ac+1, glitch, points:alert+1, fire:weaponId, enemies:frightened1. See the README.</p>`;
        (r.steps ?? []).forEach((st, i) => {
          const p = `routine.steps.${i}`;
          h += `<div class="sfsc-step"><div class="sfsc-rowed">${input(`${p}.name`, st.name, { placeholder: "Step name" })}${select(`${p}.type`, st.type, STEP_TYPES)}`;
          h += `<label><input type="checkbox" name="${p}.once" ${st.once ? "checked" : ""}> Once</label><a data-action="remove" data-list="routine.steps" data-index="${i}"><i class="fa-solid fa-trash"></i></a></div>`;
          if (st.type === "check") {
            h += `<div class="sfsc-rowed"><label>Skill ${input(`${p}.skill`, st.skill, { cls: "small" })}</label><label>vs ${select(`${p}.vs`, st.vs, VS_LABELS)}</label></div>`;
            h += `<div class="sfsc-rowed">` + DEGREES.slice().reverse().map((d) => `<label>${DEGREE_LABEL[d]} ${input(`${p}.effects.${d}`, st.effects?.[d], { cls: "eff" })}</label>`).join("") + `</div>`;
          } else if (st.type === "strike") {
            h += `<div class="sfsc-rowed"><label>Weapon id ${select(`${p}.weapon`, st.weapon, Object.fromEntries((s.weapons ?? []).map((w) => [w.id, w.name])))}</label></div>`;
          } else if (st.type === "save" || st.type === "crewSave") {
            h += `<div class="sfsc-rowed"><label>Save ${select(`${p}.save`, st.save, { fortitude: "Fortitude", reflex: "Reflex", will: "Will" })}</label><label>DC ${input(`${p}.dc`, st.dc, { type: "number", cls: "tiny" })}</label>`;
            if (st.type === "save") {
              h += `<label><input type="checkbox" name="${p}.basic" ${st.basic ? "checked" : ""}> Basic</label><label>Damage ${input(`${p}.damage`, st.damage, { cls: "small" })}</label><label>Type ${input(`${p}.damageType`, st.damageType, { cls: "small" })}</label>`;
              h += `<label><input type="checkbox" name="${p}.allShips" ${st.allShips ? "checked" : ""}> All ships</label><label><input type="checkbox" name="${p}.skipIfAvoid" ${st.skipIf === "avoid" ? "checked" : ""}> Avoidable</label>`;
            } else {
              h += `<label>Condition ${input(`${p}.condition`, st.condition, { cls: "small" })}</label><label>Value ${input(`${p}.conditionValue`, st.conditionValue, { type: "number", cls: "tiny" })}</label>`;
            }
            h += `</div>`;
          }
          h += `<label class="sfsc-wide">Note ${input(`${p}.text`, st.text)}</label></div>`;
        });
        h += `<button type="button" data-action="addStep"><i class="fa-solid fa-plus"></i> Routine step</button></fieldset>`;
      }

      h += `</div><footer class="sfsc-ed-foot">`;
      if (s.template?.key) h += `<button type="button" data-action="relevel" title="Recalculate stats from the ${esc(s.template.key)} frame"><i class="fa-solid fa-arrows-up-down"></i> Rebuild at level</button>`;
      h += `<button type="button" data-action="saveTemplate"><i class="fa-solid fa-shapes"></i> Save as template</button>`;
      h += `<button type="button" data-action="save"><i class="fa-solid fa-floppy-disk"></i> Save starship</button></footer>`;
      return h;
    }

    _replaceHTML(result, content) {
      content.innerHTML = result;
      // Changing a step type or kind redraws the form with the right fields.
      for (const el of content.querySelectorAll('select[name$=".type"], select[name="kind"]')) {
        el.addEventListener("change", () => {
          this._syncDraft();
          this.render();
        });
      }
    }

    static #add(path, make) {
      return function () {
        this._syncDraft();
        const list = fu().getProperty(this.draft, path) ?? [];
        list.push(make());
        fu().setProperty(this.draft, path, list);
        this.render();
      };
    }

    static #remove(event, target) {
      this._syncDraft();
      const list = fu().getProperty(this.draft, target.dataset.list) ?? [];
      list.splice(num(target.dataset.index), 1);
      this.render();
    }

    static async #pickImg() {
      this._syncDraft();
      const FP = foundry.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
      if (!FP) return;
      new FP({
        type: "image",
        current: this.draft.img,
        callback: (path) => {
          this.draft.img = path;
          this.render();
        }
      }).browse?.() ?? null;
    }

    static async #saveTemplate() {
      this._syncDraft();
      const list = getList("templates");
      const t = clone(this.draft);
      delete t.key;
      delete t.activeProfile;
      const i = list.findIndex((x) => x.name === t.name);
      if (i === -1) list.push(t);
      else list[i] = t;
      await setList("templates", list);
      ui.notifications.info(`${i === -1 ? "Saved" : "Updated"} template ${t.name}.`);
    }

    static async #relevel() {
      this._syncDraft();
      const tk = this.draft.template?.key;
      const res = await pickDialog({
        title: "Rebuild at level",
        okLabel: "Rebuild",
        content: `<p>Recalculate AC, saves, HP, shields, weapons and threat skills from the ${esc(tk)} frame. Name, image, description, roles and abilities stay. Save the starship afterwards.</p><label class="sfsc-opt">Level <input type="number" name="level" value="${num(this.draft.level)}" min="-1" max="20"></label>`
      });
      if (!res || res === "cancel") return;
      const fresh = buildFromTemplate(tk, num(res.level), this.draft.kind, this.draft.name);
      if (!fresh) return;
      for (const k of ["level", "ac", "saves", "hp", "shields", "weapons", "initiative", "skills", "routine", "template"]) {
        if (fresh[k] !== undefined) this.draft[k] = fresh[k];
      }
      this.render();
    }

    static async #save() {
      this._syncDraft();
      const a = this.actor;
      if (!a) return;
      const s = clone(this.draft);
      const { name, img } = s;
      delete s.name;
      delete s.img;
      const hp = hpOf(a);
      const eff = applyUpgrades(s);
      const update = { name, img, "prototypeToken.name": name, [`flags.${MOD}.ship`]: s, "system.attributes.hp.max": num(eff.hp) };
      if (img !== a.img) update["prototypeToken.texture.src"] = img;
      if (!s.linked) {
        // Only our own stand-in vehicles mirror the stat block onto the sheet.
        Object.assign(update, {
          "system.attributes.ac.value": num(eff.ac),
          "system.saves.fortitude.value": num(eff.saves?.fortitude),
          "system.details.level.value": Math.max(-1, num(s.level)),
          "system.details.description": s.description ?? ""
        });
      }
      if (hp.value > num(eff.hp) || hp.max === 0 || hp.value === hp.max) update["system.attributes.hp.value"] = num(eff.hp);
      if (hp.temp > num(eff.shields?.max)) update["system.attributes.hp.temp"] = num(eff.shields?.max);
      // Replace the flag object instead of merging so removed weapons stay removed.
      await a.update({ [`flags.${MOD}.-=ship`]: null });
      await a.update(update);
      ui.notifications.info(`Saved ${name}.`);
      refreshPanels();
    }
  };
}

function formToShip(f, prev) {
  const s = clone(prev) ?? {};
  s.name = f.name ?? s.name;
  s.img = f.img ?? s.img;
  s.kind = f.kind ?? s.kind;
  s.level = num(f.level, s.level ?? 1);
  s.description = f.description ?? s.description ?? "";
  s.ac = optNum(f.ac);
  s.saves = { fortitude: optNum(f.saves?.fortitude), reflex: optNum(f.saves?.reflex), will: optNum(f.saves?.will) };
  s.hp = num(f.hp);
  s.shields = { max: num(f.shields?.max), regen: num(f.shields?.regen) };
  s.hazard = !!f.hazard;
  if (f.rolesText !== undefined) s.roles = String(f.rolesText).split(",").map((r) => slug(r)).filter((r) => ROLE_KEYS.includes(r));
  if (f.concierge) s.concierge = { enabled: !!f.concierge.enabled, bonus: num(f.concierge.bonus, 7), allsix: num(f.concierge.allsix, 1) };
  if (f.initiative) s.initiative = { skill: slug(f.initiative.skill) || "perception", mod: num(f.initiative.mod) };
  if (f.skillsText !== undefined) s.skills = parseSkillMap(f.skillsText);
  if (f.weapons !== undefined || s.kind !== "ally") {
    s.weapons = toArray(f.weapons).map((w) => ({
      id: w.id || fu().randomID(6).toLowerCase(),
      name: w.name || "Weapon",
      actions: num(w.actions, 2),
      attack: /^\s*-?\d+\s*$/.test(String(w.attack ?? "")) ? Number(w.attack) : "gunner",
      damage: w.damage || "1d6",
      damageType: w.damageType ?? "",
      traits: String(w.traitsText ?? "").split(",").map((t) => t.trim()).filter(Boolean),
      area: !!w.area
    }));
  }
  s.abilities = toArray(f.abilities).map((ab) => ({ name: ab.name ?? "", actions: /^\d+$/.test(String(ab.actions)) ? Number(ab.actions) : ab.actions ?? "", text: ab.text ?? "" }));
  if (f.routine) {
    s.routine = {
      actions: num(f.routine.actions, 2),
      text: f.routine.text ?? "",
      steps: toArray(f.routine.steps).map((st) => {
        const out = { name: st.name ?? "Step", type: st.type ?? "check" };
        if (st.once) out.once = true;
        if (st.text) out.text = st.text;
        if (out.type === "check") {
          out.skill = st.skill?.toLowerCase().startsWith("lore:") ? st.skill : slug(st.skill) || "perception";
          out.vs = st.vs ?? "shipWill";
          out.effects = {};
          for (const d of DEGREES) if (st.effects?.[d]) out.effects[d] = st.effects[d];
        } else if (out.type === "strike") out.weapon = st.weapon ?? "";
        else if (out.type === "save" || out.type === "crewSave") {
          out.save = st.save ?? "reflex";
          out.dc = num(st.dc, 15);
          if (out.type === "save") {
            out.basic = !!st.basic;
            out.damage = st.damage || "1d6";
            out.damageType = st.damageType ?? "";
            out.allShips = !!st.allShips;
            if (st.skipIfAvoid) out.skipIf = "avoid";
          } else {
            if (st.condition) out.condition = slug(st.condition);
            if (st.conditionValue) out.conditionValue = num(st.conditionValue, 1);
          }
        }
        return out;
      })
    };
  }
  return s;
}

/* ------------------------------------------------------------------ */
/* Scene editor                                                        */
/* ------------------------------------------------------------------ */

let SceneEditorClass = null;
function sceneEditorClass() {
  SceneEditorClass ??= makeSceneEditorClass();
  return SceneEditorClass;
}

function makeSceneEditorClass() {
  const Base = ApplicationV2();
  return class SceneEditor extends Base {
    static DEFAULT_OPTIONS = {
      classes: ["sfsc", "sfsc-editor"],
      tag: "div",
      window: { title: "Starship Scene", icon: "fa-solid fa-map", resizable: true },
      position: { width: 760, height: 800 },
      actions: {
        save: SceneEditor.#save,
        addCounter: SceneEditor.#add("counters", () => ({ key: "points", label: "Points", goal: 5, side: "pc", scale: true, onGoal: "" })),
        addAction: SceneEditor.#add("actions", () => ({ id: fu().randomID(6).toLowerCase(), name: "New Action", actions: 2, roles: ["pilot"], checks: [{ skill: "piloting", dc: 15 }], text: "", outcomes: {} })),
        remove: SceneEditor.#remove,
        addFromLibrary: SceneEditor.#addFromLibrary
      }
    };

    constructor(options) {
      super({ ...options, id: `sfsc-scene-${options.sceneKey ?? "new"}` });
      this.sceneKey = options.sceneKey;
      this.draft = null;
    }

    get title() {
      return `Scene: ${this.draft?.name ?? "New"}`;
    }

    async _prepareContext() {
      if (!this.draft) {
        const existing = this.sceneKey ? getScenes().find((s) => s.key === this.sceneKey) : null;
        this.draft = existing
          ? clone(existing)
          : {
              key: `scene-${fu().randomID(6).toLowerCase()}`,
              name: "New Starship Scene",
              chapter: "",
              intro: "",
              victory: "",
              optional: "",
              notes: "",
              playerShip: allShips().find((a) => shipOf(a).kind === "player") ? shipOf(allShips().find((a) => shipOf(a).kind === "player")).key : "",
              playerProfile: "",
              threats: [],
              roles: ["captain", "engineer", "gunner", "gunner", "magic-officer", "pilot", "science-officer"],
              counters: [],
              actions: []
            };
      }
      return { s: this.draft };
    }

    _syncDraft() {
      const root = this.element?.querySelector(".sfsc-form");
      if (!root) return;
      const f = readForm(root);
      const s = this.draft;
      for (const k of ["name", "chapter", "intro", "victory", "optional", "notes", "playerShip", "playerProfile"]) if (f[k] !== undefined) s[k] = f[k];
      s.driftPrep = !!f.driftPrep;
      s.roles = String(f.rolesText ?? "").split(",").map((r) => slug(r)).filter((r) => ROLE_KEYS.includes(r));
      s.threats = Object.entries(f.threat ?? {}).filter(([, v]) => v).map(([k]) => k);
      s.counters = toArray(f.counters).map((c) => ({ key: slug(c.key) || "points", label: c.label || "Points", goal: num(c.goal), side: c.side === "threat" ? "threat" : "pc", scale: !!c.scale, onGoal: c.onGoal ?? "" }));
      s.actions = toArray(f.actions).map((a) => {
        const out = {
          id: a.id || fu().randomID(6).toLowerCase(),
          name: a.name || "Action",
          actions: /^\d+$/.test(String(a.actions)) ? Number(a.actions) : a.actions || 2,
          roles: String(a.rolesText ?? "").split(",").map((r) => slug(r)).filter((r) => ROLE_KEYS.includes(r)),
          checks: parseChecks(a.checksText),
          text: a.text ?? "",
          outcomes: {}
        };
        if (a.target) out.target = true;
        if (a.requires) out.requires = { counter: slug(a.requires) };
        for (const d of DEGREES) {
          const o = a.outcomes?.[d];
          if (o && (o.text || o.effects)) out.outcomes[d] = { text: o.text ?? "", effects: o.effects ?? "" };
        }
        return out;
      });
    }

    async _renderHTML({ s }) {
      const players = allShips().filter((a) => shipOf(a).kind === "player");
      const threats = allShips().filter((a) => shipOf(a).kind === "threat");
      const pShip = shipByKey(s.playerShip);
      let h = `<div class="sfsc-form">`;
      h += `<div class="sfsc-cols"><label>Name ${input("name", s.name)}</label><label>Chapter ${input("chapter", s.chapter)}</label></div>`;
      h += `<label class="sfsc-wide">Read-aloud intro<textarea name="intro" rows="2">${esc(s.intro)}</textarea></label>`;
      h += `<label class="sfsc-wide">Victory conditions ${input("victory", s.victory)}</label>`;
      h += `<label class="sfsc-wide">Optional objective ${input("optional", s.optional)}</label>`;
      h += `<label class="sfsc-wide">GM notes (HTML)<textarea name="notes" rows="3">${esc(s.notes)}</textarea></label>`;
      h += `<fieldset><legend>Ships</legend><div class="sfsc-cols"><label>Crew ship ${select("playerShip", s.playerShip, Object.fromEntries(players.map((a) => [shipOf(a).key, a.name])))}</label>`;
      const profs = shipOf(pShip)?.profiles ?? {};
      h += `<label>Stat profile ${select("playerProfile", s.playerProfile ?? "", { "": "Keep current stats", ...Object.fromEntries(Object.entries(profs).map(([k, p]) => [k, p.label ?? k])) })}</label>`;
      h += `<label><input type="checkbox" name="driftPrep" ${s.driftPrep ? "checked" : ""}> Ask for Diaspora Drifting result</label></div>`;
      h += `<p class="sfsc-h">Threats</p><div class="sfsc-checks">`;
      for (const t of threats) {
        const k = shipOf(t).key;
        h += `<label><input type="checkbox" name="threat.${k}" ${s.threats?.includes(k) ? "checked" : ""}> ${esc(t.name)}</label>`;
      }
      h += `</div></fieldset>`;
      h += `<fieldset><legend>Roles</legend><label class="sfsc-wide">Available roles (repeat a role for two slots) ${input("rolesText", (s.roles ?? []).join(", "))}</label><p class="sfsc-mini">${ROLE_KEYS.join(", ")}</p></fieldset>`;

      h += `<fieldset><legend>Counters</legend>`;
      (s.counters ?? []).forEach((c, i) => {
        const p = `counters.${i}`;
        h += `<div class="sfsc-rowed"><label>Key ${input(`${p}.key`, c.key, { cls: "small" })}</label><label>Label ${input(`${p}.label`, c.label, { cls: "small" })}</label><label>Goal ${input(`${p}.goal`, c.goal, { type: "number", cls: "tiny" })}</label>`;
        h += `<label>Side ${select(`${p}.side`, c.side, { pc: "Crew", threat: "Threat" })}</label><label><input type="checkbox" name="${p}.scale" ${c.scale ? "checked" : ""}> Scale</label>`;
        h += `<a data-action="remove" data-list="counters" data-index="${i}"><i class="fa-solid fa-trash"></i></a></div>`;
        h += `<label class="sfsc-wide">Message at goal ${input(`${p}.onGoal`, c.onGoal)}</label>`;
      });
      h += `<button type="button" data-action="addCounter"><i class="fa-solid fa-plus"></i> Counter</button></fieldset>`;

      h += `<fieldset><legend>Role actions</legend><p class="sfsc-mini">Checks: "piloting 15, perception 18, lore:Diaspora Lore 13". Effects: points:escape+1; heal:2d8; ship:ac+1; ship:offGuard; target:offGuard; enemies:frightened1; gunner+1; inspire:1; penalty:1; avoid; hazard:asteroid-field; objective; land. Gunners always get the ship's weapons.</p>`;
      (s.actions ?? []).forEach((a, i) => {
        const p = `actions.${i}`;
        h += `<div class="sfsc-step"><input type="hidden" name="${p}.id" value="${esc(a.id)}"><div class="sfsc-rowed">${input(`${p}.name`, a.name, { placeholder: "Name" })}<label>Actions ${input(`${p}.actions`, a.actions, { cls: "tiny" })}</label>`;
        h += `<label>Roles ${input(`${p}.rolesText`, (a.roles ?? []).join(", "), { cls: "small" })}</label><a data-action="remove" data-list="actions" data-index="${i}"><i class="fa-solid fa-trash"></i></a></div>`;
        h += `<div class="sfsc-rowed"><label class="grow">Checks ${input(`${p}.checksText`, checksText(a.checks))}</label><label><input type="checkbox" name="${p}.target" ${a.target ? "checked" : ""}> Pick target</label><label>Needs counter ${input(`${p}.requires`, a.requires?.counter ?? "", { cls: "small" })}</label></div>`;
        h += `<label class="sfsc-wide">Text ${input(`${p}.text`, a.text)}</label>`;
        for (const d of DEGREES.slice().reverse()) {
          const oc = a.outcomes?.[d] ?? {};
          h += `<div class="sfsc-rowed"><span class="sfsc-deg-${d} sfsc-deglabel">${DEGREE_LABEL[d]}</span>${input(`${p}.outcomes.${d}.text`, oc.text, { placeholder: "Text", cls: "grow" })}${input(`${p}.outcomes.${d}.effects`, oc.effects, { placeholder: "Effects", cls: "eff" })}</div>`;
        }
        h += `</div>`;
      });
      const lib = actionLibrary();
      h += `<div class="sfsc-rowed"><button type="button" data-action="addAction"><i class="fa-solid fa-plus"></i> Blank action</button>`;
      h += `<select name="libraryPick" class="grow">${lib.map((e, i) => `<option value="${i}">${esc(e.action.name)} (${esc((e.action.roles ?? []).map((r) => ROLE_LABELS[r] ?? r).join(", "))}) from ${esc(e.scenes.join(", "))}</option>`).join("")}</select>`;
      h += `<button type="button" data-action="addFromLibrary"><i class="fa-solid fa-book-medical"></i> Add from library</button></div></fieldset>`;
      h += `</div><footer class="sfsc-ed-foot"><button type="button" data-action="save"><i class="fa-solid fa-floppy-disk"></i> Save scene</button></footer>`;
      return h;
    }

    _replaceHTML(result, content) {
      content.innerHTML = result;
      content.querySelector('select[name="playerShip"]')?.addEventListener("change", () => {
        this._syncDraft();
        this.render();
      });
    }

    static #add(path, make) {
      return function () {
        this._syncDraft();
        this.draft[path] ??= [];
        this.draft[path].push(make());
        this.render();
      };
    }

    static #remove(event, target) {
      this._syncDraft();
      this.draft[target.dataset.list]?.splice(num(target.dataset.index), 1);
      this.render();
    }

    static #addFromLibrary() {
      const pick = this.element?.querySelector('select[name="libraryPick"]')?.value;
      this._syncDraft();
      const entry = actionLibrary()[num(pick, -1)];
      if (!entry) return;
      const a = clone(entry.action);
      if ((this.draft.actions ?? []).some((x) => x.id === a.id)) a.id = `${a.id}-${fu().randomID(4).toLowerCase()}`;
      (this.draft.actions ??= []).push(a);
      for (const role of a.roles ?? []) if (!(this.draft.roles ?? []).includes(role)) (this.draft.roles ??= []).push(role);
      this.render();
    }

    static async #save() {
      this._syncDraft();
      const scenes = getScenes();
      const i = scenes.findIndex((x) => x.key === this.draft.key);
      if (i === -1) scenes.push(clone(this.draft));
      else scenes[i] = clone(this.draft);
      await setList("scenes", scenes);
      this.sceneKey = this.draft.key;
      ui.notifications.info(`Saved scene ${this.draft.name}.`);
      refreshPanels();
    }
  };
}

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */

Hooks.once("init", () => {
  game.settings.register(MOD, "state", { scope: "world", config: false, type: Object, default: {}, onChange: () => refreshPanels() });
  game.settings.register(MOD, "scenes", { scope: "world", config: false, type: Object, default: { list: [] }, onChange: () => refreshPanels() });
  game.settings.register(MOD, "templates", { scope: "world", config: false, type: Object, default: { list: [] }, onChange: () => refreshPanels() });
  game.settings.register(MOD, "dataVersion", { scope: "world", config: false, type: Number, default: 0 });
  game.settings.register(MOD, "artVersion", { scope: "world", config: false, type: Number, default: 0 });
  game.settings.register(MOD, "scaleDefault", {
    name: "Scale scenes for party size by default",
    hint: "The adventure's starship scenes assume 4 PCs. When on, starting a scene scales threat HP and point goals to the party size.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
  game.settings.register(MOD, "partySize", {
    name: "Fallback party size",
    hint: "Used when the module can't count player characters.",
    scope: "world",
    config: true,
    type: Number,
    default: 5
  });
  game.settings.register(MOD, "playerShop", {
    name: "Players can buy upgrades and repairs",
    hint: "When on, players can open the shipyard for the crew's starship while it is docked at a port and pay with their own or the party's credits.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });
  game.settings.register(MOD, "upgradePriceMult", {
    name: "Upgrade price multiplier",
    hint: "1 uses the item price for the upgrade's level. 0.5 halves every price.",
    scope: "world",
    config: true,
    type: Number,
    default: 1
  });
  game.settings.register(MOD, "repairPriceMult", {
    name: "Repair price multiplier",
    hint: "Port repairs cost (2 x ship level + 2) credits per hull point, times this.",
    scope: "world",
    config: true,
    type: Number,
    default: 1
  });
  game.settings.register(MOD, "autoOpen", {
    name: "Open the panel when a scene starts",
    scope: "client",
    config: true,
    type: Boolean,
    default: true
  });
});

Hooks.once("ready", async () => {
  const api = { open: openPanel, importAdventureData, openShipEditor, startScene: (cfg) => gm("startScene", cfg), state: getState };
  const mod = game.modules.get(MOD);
  if (mod) mod.api = api;

  game.socket.on(SOCKET, (msg) => {
    if (msg?.op === "open") {
      if (game.settings.get(MOD, "autoOpen")) openPanel();
      return;
    }
    if (msg?.op === "notify") {
      if (msg.userId === game.user.id) ui.notifications.warn(msg.message);
      return;
    }
    if (!game.user.isGM || game.users.activeGM?.id !== game.user.id) return;
    if (!OPS[msg?.op] || msg.op === "startScene" || msg.op === "endScene") return;
    const sender = game.users.get(msg.userId);
    const playerOps = ["setCrew", "resolveAction", "resolveStrike", "buyUpgrade", "sellUpgrade", "repairShip", "setStation"];
    if (!sender?.isGM && !playerOps.includes(msg.op)) return;
    queue(() => OPS[msg.op](msg.payload ?? {}, msg.userId));
  });

  console.log(`${MOD} | ready, version ${mod?.version ?? "?"}`);
  const needsSetup = game.user.isGM && num(game.settings.get(MOD, "dataVersion")) < DATA_VERSION;
  if (needsSetup && (!game.users.activeGM || game.users.activeGM.id === game.user.id)) {
    {
      const ok = await foundry.applications.api.DialogV2.confirm({
        window: { title: "SF2e Starship Scenes" },
        content: `<p>Set up the Guilt of the Grave World starships and starship scenes now?</p><p>Actors you already have with the same names (like Nova Rush or Amaranth) are used as they are. Their sheets are not changed. Ships missing from the world are looked up in your compendiums. Only ships found nowhere get a simple stand-in actor in <strong>${esc(FOLDER_NAME)}</strong>.</p><p>You can also do this later from the panel.</p>`
      });
      if (ok) await importAdventureData().catch((err) => {
        console.error(`${MOD} | setup failed`, err);
        ui.notifications.error(`Starship setup failed: ${err.message}. Open the panel and try Set up ships and scenes.`);
      });
      else await game.settings.set(MOD, "dataVersion", DATA_VERSION);
    }
  }
  if (game.user.isGM && game.users.activeGM?.id === game.user.id && num(game.settings.get(MOD, "artVersion")) < ART_VERSION) {
    await refreshShipArt().catch((err) => console.warn(`${MOD} | art refresh failed`, err));
  }
  if (getState() && game.settings.get(MOD, "autoOpen")) openPanel();
});

Hooks.on("updateActor", (actor) => {
  const state = getState();
  if (isShip(actor) || state?.roles?.some((r) => r.actorId === actor.id) || ["party", "character"].includes(actor?.type)) refreshPanels();
});
// Credits live on credstick items, so buying changes items, not the actor.
for (const hook of ["createItem", "updateItem", "deleteItem"]) {
  Hooks.on(hook, (item) => {
    if (item?.parent && ["party", "character"].includes(item.parent.type) && shipyard?.rendered) shipyard.render();
  });
}

// A button in the Actors and Scenes sidebars.
function addSidebarButton(app, html) {
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root || root.querySelector(".sfsc-open")) return;
  const host = root.querySelector(".header-actions") ?? root.querySelector(".directory-header");
  if (!host) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "sfsc-open";
  btn.innerHTML = `<i class="fa-solid fa-rocket"></i> Starship Scene`;
  btn.addEventListener("click", () => openPanel());
  host.append(btn);
}
Hooks.on("renderSceneDirectory", addSidebarButton);
Hooks.on("renderPartySheetPF2e", injectPartyTab);

// A rocket button in the token controls on the left.
Hooks.on("getSceneControlButtons", (controls) => {
  const tool = {
    name: "sfsc-panel",
    title: "Starship Scene",
    icon: "fa-solid fa-rocket",
    button: true,
    visible: true,
    order: 99,
    onChange: () => openPanel(),
    onClick: () => openPanel()
  };
  if (Array.isArray(controls)) {
    const tokens = controls.find((c) => c.name === "token" || c.name === "tokens");
    tokens?.tools?.push(tool);
  } else {
    const tokens = controls?.tokens ?? controls?.token;
    if (tokens?.tools && !Array.isArray(tokens.tools)) tokens.tools["sfsc-panel"] = tool;
    else tokens?.tools?.push?.(tool);
  }
});

Hooks.on("renderActorDirectory", (app, html) => {
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root || root.querySelector(".sfsc-open")) return;
  const host = root.querySelector(".header-actions") ?? root.querySelector(".directory-header");
  if (!host) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "sfsc-open";
  btn.innerHTML = `<i class="fa-solid fa-rocket"></i> Starship Scene`;
  btn.addEventListener("click", () => openPanel());
  host.append(btn);
});

// A header button on starship actor sheets.
Hooks.on("getHeaderControlsApplicationV2", (app, controls) => {
  const actor = app?.document ?? app?.actor;
  if (!game.user.isGM || !isShip(actor) || !Array.isArray(controls)) return;
  if (app.options?.actions && !app.options.actions.sfscEditShip) app.options.actions.sfscEditShip = () => openShipEditor(actor);
  if (controls.some((c) => c.action === "sfscEditShip")) return;
  controls.unshift({ icon: "fa-solid fa-rocket", label: "Starship", action: "sfscEditShip", onClick: () => openShipEditor(actor) });
});
Hooks.on("getActorSheetHeaderButtons", (app, buttons) => {
  const actor = app?.actor;
  if (!game.user.isGM || !isShip(actor) || !Array.isArray(buttons)) return;
  buttons.unshift({ label: "Starship", class: "sfsc-edit", icon: "fa-solid fa-rocket", onclick: () => openShipEditor(actor) });
});

const flush = () => opChain;
export { partyTabHTML, injectPartyTab, partyShip, refreshShipArt, hangarView, shipyardHTML, openShipyard, makeShipyardClass, walletsFor, creditsOf, applyUpgrades, rawShipOf, shipOf, actionLibrary, openRules, showStationCard, linkActorDialog, createFromTemplate, flush, OPS, importAdventureData, openPanel, formToShip, parseChecks, parseSkillMap, degreeOf, getState, rollAction, fireWeapon, makePanelClass, makeShipEditorClass, makeSceneEditorClass, sceneView, scenesView, shipsView };
