// The in-Foundry rules journal. Written for the table: short sentences, few commas.

export const RULES_VERSION = 1;
export const RULES_NAME = "Starship Scenes: Rules and Running";

const ROLE_TEXT = {
  captain: "Leads the crew. Gives orders and pep talks. Taunts or bluffs enemy crews over comms. Usually Diplomacy, Deception, Intimidation or Performance.",
  engineer: "Keeps the ship in one piece. Patches damage and pushes systems past their limits. Usually Crafting or Athletics.",
  gunner: "Fires the ship's weapons. Uses your own attack: martial weapon proficiency plus Dexterity. Two gunner stations means two guns firing each round.",
  "magic-officer": "Runs the ship's magical systems. Scrying sensors, shield wards and ritual boosts. Usually Arcana, Nature, Occultism or Religion.",
  pilot: "Flies the ship. Dodges, chases and lands. Usually Piloting, sometimes Perception.",
  "science-officer": "Scans and analyzes. Finds weak spots and escape routes. Usually Computers or a Lore."
};

const LABEL = {
  captain: "Captain",
  engineer: "Engineer",
  gunner: "Gunner",
  "magic-officer": "Magic Officer",
  pilot: "Pilot",
  "science-officer": "Science Officer"
};

const esc = (v) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const skillName = (k) => (k === "perception" ? "Perception" : k.startsWith("lore:") ? k.slice(5) : k.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()));
const DEG = [
  ["criticalSuccess", "Critical Success"],
  ["success", "Success"],
  ["failure", "Failure"],
  ["criticalFailure", "Critical Failure"]
];

export function actionHTML(a, { scenes = [] } = {}) {
  const checks = (a.checks ?? []).map((c) => `${skillName(c.skill)} DC ${c.dc}`).join(", ");
  let h = `<h3>${esc(a.name)} <span style="font-weight:normal">(${a.actions === 3 ? "3 actions" : a.actions === 1 ? "1 action" : "2 actions"})</span></h3>`;
  h += `<p><strong>Roles</strong> ${(a.roles ?? []).map((r) => LABEL[r] ?? r).join(", ")}${checks ? `. <strong>Check</strong> ${esc(checks)}` : ""}</p>`;
  if (a.text) h += `<p>${esc(a.text)}</p>`;
  for (const [k, l] of DEG) if (a.outcomes?.[k]?.text) h += `<p><strong>${l}</strong> ${esc(a.outcomes[k].text)}</p>`;
  if (scenes.length) h += `<p><em>In: ${scenes.map(esc).join(", ")}</em></p>`;
  return h;
}

/** Build the journal pages. library is [{ action, scenes: [names] }]. */
export function rulesPages(library) {
  const pages = [];

  pages.push({
    name: "1. How a starship scene works",
    content: `
<h2>The short version</h2>
<p>Every PC takes a station on the bridge. On your turn you use your station's actions. The enemies run a routine each round. Points or hull decide who wins.</p>
<h2>The ship</h2>
<p><strong>Hull</strong> is the ship's Hit Points. At 0 the ship is disabled. It drifts and can be boarded.</p>
<p><strong>Shields</strong> work like temporary Hit Points. Damage hits shields first. They regain their listed amount at the start of every round.</p>
<p><strong>AC and saves</strong> belong to the ship. Enemy attacks target the ship's AC. Hazards call for the ship's saves.</p>
<h2>Stations</h2>
<p>At the start of your turn pick an open station and hold it until the next round. Some stations have two seats, like the two gunners. Most starship actions cost 2 actions. That leaves you 1 action for something small, like a quip or a Recall Knowledge.</p>
<p>Captain Concierge can sit at an empty station with +7 to everything. Each round Concierge's <strong>Allsix</strong> gives +1 to one occupied station.</p>
<h2>Initiative</h2>
<p>Roll the skill that fits what you were doing when the scene began. A pilot at the controls rolls Piloting. A science officer at the scanners rolls Computers or Perception. Enemy ships roll the initiative listed on their card.</p>
<h2>Enemies and hazards</h2>
<p>Enemy ships don't have crews that act one by one. Each one runs a <strong>routine</strong> once per round. That's usually a scan or a dogfight and then a shot. Hazards like asteroid fields run a routine too.</p>
<h2>Winning</h2>
<p>Each scene lists its victory conditions. Sometimes you shoot the enemy down. Sometimes you earn enough Escape or Infiltration Points to slip away or land. Check the Scene box in the Starship Scene window.</p>`
  });

  pages.push({
    name: "2. Round by round",
    content: `
<h2>Before the fight (GM)</h2>
<ol>
<li>Open the Starship Scene window with the rocket in the token controls.</li>
<li>Scenes tab. Click <strong>Start</strong> on the scene. Set the party size.</li>
<li>Seat the crew. Pick a PC or Captain Concierge for each station. Players can also take an empty station themselves.</li>
<li>Roll initiative. The dice button rolls the enemies. PCs roll their own.</li>
</ol>
<h2>Each round</h2>
<ol>
<li><strong>GM:</strong> pick the Allsix station for this round.</li>
<li><strong>Each PC on their turn:</strong> click <em>My actions</em> on your station to see what you can do. Click an action to roll it. Gunners click a weapon and pick a target. Results apply by themselves.</li>
<li><strong>Each enemy on its turn:</strong> the GM clicks <strong>Run routine</strong>. Damage and conditions apply by themselves.</li>
<li><strong>GM at the end of the round:</strong> click <strong>Next round</strong>. Shields come back. Short effects like off-guard and AC bonuses end.</li>
</ol>
<h2>When it ends</h2>
<p>The scene ends when the crew's ship is disabled or the crew meets the victory conditions. The GM clicks the power button to end it. Damage to the ships stays.</p>
<h2>What the GM still does by hand</h2>
<ul>
<li>Persistent damage on a ship. One PC rolls the flat check at the end of the round. An engineer can spend 2 actions to lower the DC to 10 and roll an extra time.</li>
<li>Reinforcements. Add a threat with the + button when it arrives.</li>
<li>Story beats from the adventure such as boarding parties.</li>
</ul>`
  });

  let roles = `<p>GM Core describes six common stations. Each scene gives them their own actions. The list under each role shows every action for it in Guilt of the Grave World. A scene only offers the actions in its stat block. The GM can add any of these to a scene from the action library in the scene editor.</p>`;
  for (const [key, label] of Object.entries(LABEL)) {
    roles += `<h2>${label}</h2><p>${ROLE_TEXT[key]}</p>`;
    const acts = library.filter((e) => (e.action.roles ?? []).includes(key));
    if (key === "gunner") roles += `<p><strong>Fire a weapon</strong> (usually 2 actions). Roll your attack against the target's AC. A hit deals the weapon's damage. A critical hit doubles it. Area weapons make one roll and compare it to each target.</p>`;
    roles += acts.length ? acts.map((e) => actionHTML(e.action, { scenes: e.scenes })).join("") : key === "gunner" ? "" : `<p><em>No printed actions in this adventure.</em></p>`;
  }
  pages.push({ name: "3. Stations and their actions", content: roles });

  pages.push({
    name: "4. Conditions on ships",
    content: `
<h2>Off-guard</h2><p>The ship takes -2 to AC until the effect ends. Enemy scans and dogfights often cause it. Your Scan can do it to them.</p>
<h2>AC bonus</h2><p>Evasive Maneuvers gives +1 or +2 circumstance to AC until the start of the pilot's next turn.</p>
<h2>Frightened</h2><p>Bold Talk frightens enemy crews. A frightened enemy takes that penalty to its checks and AC.</p>
<h2>Glitching</h2><p>An enemy can glitch one of your stations. That station takes -1 to its checks until the end of the round.</p>
<h2>Inspired and rattled</h2><p>Inspire Crew gives +2 to the next crew check. A critical failure gives -1 to the next one instead.</p>
<h2>Disabled</h2><p>A ship at 0 hull is out. A disabled crew ship can be boarded or left adrift for repairs.</p>`
  });

  return pages;
}
