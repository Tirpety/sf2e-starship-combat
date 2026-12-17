// Starship and scene data for Guilt of the Grave World.
// Numbers come straight from the adventure's starship scene stat blocks.
// Ships the adventure gives no statistics for are "ally" ships with a description only.

export const DATA_VERSION = 2;

const ART = "modules/sf2e-starship-combat/assets/ships";

const o = (text, effects = "") => ({ text, effects });

/* ------------------------------------------------------------------ */
/* Ships                                                               */
/* ------------------------------------------------------------------ */

const NOVA_RUSH_CH1 = {
  level: 1,
  ac: 15,
  saves: { fortitude: 10, reflex: 6, will: 4 },
  hp: 26,
  shields: { max: 5, regen: 3 },
  weapons: [
    { id: "missile", name: "Missile Launcher", actions: 2, attack: "gunner", traits: ["tech"], damage: "1d6+3", damageType: "", area: false },
    { id: "mgun", name: "Machine Gun", actions: 2, attack: "gunner", traits: ["area"], damage: "1d6+3", damageType: "", area: true }
  ]
};

const NOVA_RUSH_CH4 = {
  level: 4,
  ac: 20,
  saves: { fortitude: 14, reflex: 10, will: 8 },
  hp: 65,
  shields: { max: 5, regen: 5 },
  weapons: [
    { id: "missile", name: "Missile Launcher", actions: 2, attack: "gunner", traits: ["tech"], damage: "2d6+8", damageType: "fire", area: false },
    { id: "mgun", name: "Machine Turret", actions: 2, attack: "gunner", traits: ["area"], damage: "2d6+8", damageType: "piercing", area: true }
  ]
};

export const SHIPS = [
  {
    key: "nova-rush",
    name: "Nova Rush",
    kind: "player",
    img: `${ART}/explorer.webp`,
    size: "grg",
    description:
      "<p>An explorer on loan from Ulrikka Clanholdings. It is small and nimble and smells faintly of new upholstery. The ship's virtual intelligence Captain Concierge runs the bridge with relentless good cheer.</p>" +
      "<p>The crew are welcome to rename her. Make it yours.</p>",
    ...NOVA_RUSH_CH1,
    roles: ["captain", "engineer", "gunner", "gunner", "magic-officer", "pilot", "science-officer"],
    abilities: [
      {
        name: "Allsix",
        actions: "free",
        text: "Each round Captain Concierge grants a +1 bonus to one occupied starship role of the crew's choice. If there aren't enough PCs to fill four roles Captain Concierge can take a role itself with a +7 bonus to all skills."
      }
    ],
    profiles: {
      ch1: { label: "Chapter 1 (level 1)", ...NOVA_RUSH_CH1 },
      ch4: { label: "Chapters 4 and 5 (level 4)", ...NOVA_RUSH_CH4 }
    },
    concierge: { enabled: true, bonus: 7, allsix: 1 }
  },

  {
    key: "amaranth-slayn",
    name: "Amaranth (Captain Slayn)",
    kind: "threat",
    img: `${ART}/amaranth.webp`,
    size: "grg",
    level: 4,
    description:
      "<p>A Corpse Fleet cruiser of black bone and green fire. Captain Sanimus Slayn traded shields and hull for speed and firepower. It hunts the crew from behind an asteroid the moment they try to leave.</p>",
    ac: 18,
    saves: { fortitude: 12, reflex: 6, will: null },
    hp: 50,
    shields: { max: 5, regen: 5 },
    initiative: { skill: "arcana", mod: 14 },
    skills: { arcana: 14, piloting: 12 },
    weapons: [
      { id: "beam", name: "Antimatter Beam", actions: 1, attack: 9, traits: [], damage: "2d6+3", damageType: "void", area: false }
    ],
    routine: {
      actions: 2,
      text: "The Amaranth uses 1 action to scan with an Arcana check against the Will DC of the crew's starship. On a success the crew's starship is off-guard until the end of the round. Then it fires its antimatter beam.",
      steps: [
        { name: "Scan", type: "check", skill: "arcana", vs: "shipWill", effects: { criticalSuccess: "ship:offGuard", success: "ship:offGuard" } },
        { name: "Antimatter Beam", type: "strike", weapon: "beam" }
      ]
    }
  },

  {
    key: "amaranth-voshin",
    name: "Amaranth (Deputy Captain Voshin)",
    kind: "threat",
    img: `${ART}/amaranth.webp`,
    size: "grg",
    level: 4,
    description:
      "<p>The same Corpse Fleet cruiser. Now Vanyra Voshin holds the bridge. She hates the living and takes risks to hurt them. Her magic officer floods the crew's stations with necromantic static.</p>",
    ac: 18,
    saves: { fortitude: 12, reflex: 6, will: null },
    hp: 50,
    shields: { max: 5, regen: 5 },
    initiative: { skill: "arcana", mod: 14 },
    skills: { arcana: 14, piloting: 12 },
    weapons: [
      { id: "beam", name: "Antimatter Beam", actions: 1, attack: 9, traits: [], damage: "2d6+3", damageType: "void", area: false }
    ],
    routine: {
      actions: 2,
      text: "The Amaranth uses 1 action to disrupt one crew role with an Arcana check against the Will DC of the PC in that role. If the role is empty it uses the starship's Will DC. On a success that station is Glitching 1 until the end of the round. Then it fires its antimatter beam.",
      steps: [
        { name: "Disruptive Wave", type: "check", skill: "arcana", vs: "roleWill", effects: { criticalSuccess: "glitch", success: "glitch" } },
        { name: "Antimatter Beam", type: "strike", weapon: "beam" }
      ]
    }
  },

  {
    key: "asteroid-field",
    name: "Diaspora Asteroid Field",
    kind: "threat",
    hazard: true,
    img: `${ART}/asteroids.webp`,
    size: "grg",
    level: 1,
    description: "<p>Floating rocks and debris fill the scene. Ignore them and they batter every ship in the area.</p>",
    ac: null,
    saves: { fortitude: null, reflex: null, will: null },
    hp: 0,
    shields: { max: 0, regen: 0 },
    initiative: { skill: "stealth", mod: 5 },
    skills: { stealth: 5 },
    weapons: [],
    routine: {
      actions: 1,
      text: "The asteroid field batters all starships. Each takes 1d6 bludgeoning damage (DC 15 basic Reflex save). If a PC successfully Avoided Asteroids the crew's starship is unharmed.",
      steps: [
        { name: "Battering Rocks", type: "save", save: "reflex", dc: 15, basic: true, damage: "1d6", damageType: "bludgeoning", allShips: true, skipIf: "avoid" }
      ]
    }
  },

  ...[1, 2, 3, 4].map((n) => ({
    key: `cosmic-corsair-${n}`,
    name: `Cosmic Corsair ${n}`,
    kind: "threat",
    img: `${ART}/corsair.webp`,
    size: "huge",
    level: 1,
    description:
      "<p>A painted corsair fighter flying under Opa Zari. If the fight is a formality the pilots show off. If the crew are truly enemies the corsairs fly as a pack.</p>",
    ac: 16,
    saves: { fortitude: 2, reflex: 4, will: null },
    hp: 16,
    shields: { max: 3, regen: 3 },
    initiative: { skill: "piloting", mod: 8 },
    skills: { piloting: 8 },
    weapons: [
      { id: "laser", name: "Laser Cannon", actions: 1, attack: 6, traits: [], damage: "1d6+2", damageType: "fire", area: false }
    ],
    routine: {
      actions: 2,
      text: "The corsair dogfights with a Piloting check against the Piloting DC of the PC in the pilot role. On a success the crew's starship is off-guard until the end of the round. Then it fires its laser cannon.",
      steps: [
        { name: "Dogfight", type: "check", skill: "piloting", vs: "pilotDC", effects: { criticalSuccess: "ship:offGuard", success: "ship:offGuard" } },
        { name: "Laser Cannon", type: "strike", weapon: "laser" }
      ]
    }
  })),

  {
    key: "necrodrone-swarm",
    name: "Necrodrone Swarm",
    kind: "threat",
    img: `${ART}/necrodrones.webp`,
    size: "grg",
    level: 4,
    description:
      "<p>A flock of tiny necrodrones watches the approach to Barrow. They hum with a sick aura and report anything living to the nearest cruiser.</p>",
    ac: 18,
    saves: { fortitude: 4, reflex: 6, will: null },
    hp: 42,
    shields: { max: 0, regen: 0 },
    initiative: { skill: "perception", mod: 14 },
    skills: { perception: 14, piloting: 11 },
    weapons: [
      { id: "beam", name: "Light Antimatter Beam", actions: 1, attack: 12, traits: [], damage: "2d6+3", damageType: "void", area: false }
    ],
    abilities: [
      { name: "Necromantic Interference", actions: "aura", text: "Each PC occupying a starship role must succeed at a DC 20 Will save or become Frightened 2 for 1 minute." },
      { name: "Call Reinforcements", actions: 1, text: "Once the swarm has 8 or more Alert Points it calls a Corpse Fleet cruiser at the start of the next round. Captain Concierge gives a proximity alert 2 rounds before it arrives." }
    ],
    routine: {
      actions: 2,
      text: "The necrodrones scan with a Perception check against the crew starship's Reflex DC. On a success the swarm gains 1 Alert Point (2 on a critical success) and fires at the target it found.",
      steps: [
        { name: "Necromantic Interference", type: "crewSave", save: "will", dc: 20, once: true, text: "Failure means Frightened 2 for 1 minute." , condition: "frightened", conditionValue: 2 },
        { name: "Sensor Sweep", type: "check", skill: "perception", vs: "shipReflex", effects: { criticalSuccess: "points:alert+2; fire:beam", success: "points:alert+1; fire:beam" } }
      ]
    }
  },

  ...[1, 2, 3, 4].map((n) => ({
    key: `corpse-fleet-patrol-${n}`,
    name: `Corpse Fleet Patrol ${n}`,
    kind: "threat",
    img: `${ART}/bone-fighter.webp`,
    size: "huge",
    level: 1,
    description:
      "<p>A bone-white patrol fighter out of Barrow. The adventure says to run Barrow's patrols with the Cosmic Corsair statistics. These are those numbers with a Corpse Fleet paint job.</p>",
    ac: 16,
    saves: { fortitude: 2, reflex: 4, will: null },
    hp: 16,
    shields: { max: 3, regen: 3 },
    initiative: { skill: "piloting", mod: 8 },
    skills: { piloting: 8 },
    weapons: [
      { id: "cannon", name: "Necrotic Cannon", actions: 1, attack: 6, traits: [], damage: "1d6+2", damageType: "void", area: false }
    ],
    routine: {
      actions: 2,
      text: "The patrol fighter dogfights with a Piloting check against the Piloting DC of the PC in the pilot role. On a success the crew's starship is off-guard until the end of the round. Then it fires.",
      steps: [
        { name: "Dogfight", type: "check", skill: "piloting", vs: "pilotDC", effects: { criticalSuccess: "ship:offGuard", success: "ship:offGuard" } },
        { name: "Necrotic Cannon", type: "strike", weapon: "cannon" }
      ]
    }
  })),

  {
    key: "holo-target",
    name: "Holo Target Drone",
    kind: "threat",
    img: `${ART}/holo-target.webp`,
    size: "med",
    level: 1,
    description: "<p>A training hologram from Captain Concierge's orientation program. It flashes encouraging emojis when hit.</p>",
    ac: 15,
    saves: { fortitude: null, reflex: null, will: null },
    hp: 30,
    shields: { max: 0, regen: 0 },
    initiative: { skill: "perception", mod: 0 },
    skills: {},
    weapons: [],
    routine: { actions: 0, text: "It hovers. It waits. It believes in you.", steps: [] }
  },

  // Ships the adventure names but gives no statistics. Description only.
  ...[
    ["cinnabar-crusher", "Cinnabar Crusher", "cinnabar-crusher.webp", "<p>Ulrikka Clanholdings heavy cruiser. A blocky red brick with no grace at all. It has huge thrusters and bristles with guns. It escorts the crew out of the Diaspora toward Eox. The crew would rather be mining and only open comms in an emergency.</p>"],
    ["ulrikka-outriders", "Ulrikka Outriders", "outrider.webp", "<p>Ulrikka escort fighters. They arrive in Chapter 1 moments before the Amaranth can finish off a disabled crew. Captain Slayn does not like the odds and leaves for the Drift.</p>"],
    ["pact-port-shuttle", "Pact Port Luxury Shuttle", "luxury-shuttle.webp", "<p>The first-class shuttle out of Pact Port in Chapter 2. It has a skeleton pilot and a sassy ghoul flight attendant. The Amaranth shoots it down and fires rigor mortics into the cabin. The crash itself runs as the Doomed Shuttle hazard.</p>"],
    ["zo-media-shuttle", "Zo! Media Shuttle", "zo-shuttle.webp", "<p>A sleek black remote-piloted shuttle with a golden star and laughing skull. It seats six and hides pop-out compartments of chocolates and pickled grubs. It collects the crew from the Taliac manor.</p>"],
    ["azlanti-flyby-fighter", "Obsidian Fighter", "obsidian-fighter.webp", "<p>A graceful fighter of obsidian gold and bone. It screams over the Front Lines Frayed set in Chapter 3 and strafes the trenches. Three drones chase it off. Pure set dressing.</p>"],
    ["defiance", "The Defiance", "defiance.webp", "<p>An ancient Veskarium wreck reclaimed by the Cosmic Corsairs. It has a flat landing deck and iridescent letters that spell Defiance in many languages. Home to a swap meet and a grimy hospital.</p>"],
    ["golden-grail", "Golden Grail", "golden-grail.webp", "<p>A gold and chrome Blackwind Sepulcher dreadnought under Captain Fantaray. It leads three dreadnoughts that meet the crew near Eox at the end of the adventure. The Corpse Fleet turns tail. Courtesy of Zo! Media.</p>"],
    ["corpse-fleet-pursuers", "Corpse Fleet Pursuit Wing", "bone-wing.webp", "<p>The ships that chase the crew out of Barrow in Chapter 5. The adventure runs this as a cinematic chase. Narrate the gunners' shots but make it clear the crew cannot win this alone.</p>"]
  ].map(([key, name, img, description]) => ({
    key,
    name,
    kind: "ally",
    img: `${ART}/${img}`,
    size: "grg",
    level: 0,
    description: description + "<p><em>The adventure gives no starship statistics for this ship.</em></p>",
    ac: null,
    saves: { fortitude: null, reflex: null, will: null },
    hp: 0,
    shields: { max: 0, regen: 0 },
    weapons: []
  }))
];

/* ------------------------------------------------------------------ */
/* Shared role actions                                                 */
/* ------------------------------------------------------------------ */

const PATCH_JOB = {
  id: "patch-job",
  name: "Patch Job",
  actions: 2,
  roles: ["engineer"],
  checks: [{ skill: "crafting", dc: 15 }, { skill: "athletics", dc: 18 }],
  text: "Patch some of the damage the starship has taken.",
  outcomes: {
    criticalSuccess: o("The starship regains 2d8 Hit Points and loses any persistent damage.", "heal:2d8; persistent:clear"),
    success: o("The starship regains 2d8 Hit Points.", "heal:2d8"),
    failure: o("Nothing holds."),
    criticalFailure: o("Nothing holds.")
  }
};

const MAGIC_SKILLS = (dc) => ["arcana", "nature", "occultism", "religion"].map((skill) => ({ skill, dc }));

const BOLD_TALK = {
  id: "bold-talk",
  name: "Bold Talk",
  actions: 2,
  roles: ["captain"],
  checks: [{ skill: "deception", dc: 18 }, { skill: "intimidation", dc: 18 }],
  text: "Throw the enemy crews off their game.",
  outcomes: {
    criticalSuccess: o("All enemy starship roles are Frightened 2 until the start of your next turn.", "enemies:frightened2"),
    success: o("All enemy starship roles are Frightened 1 until the start of your next turn.", "enemies:frightened1"),
    failure: o("They don't flinch."),
    criticalFailure: o("They don't flinch.")
  }
};

const EVASIVE = {
  id: "evasive-maneuvers",
  name: "Evasive Maneuvers",
  actions: 2,
  roles: ["pilot"],
  checks: [{ skill: "piloting", dc: 15 }, { skill: "perception", dc: 18 }],
  text: "Outmaneuver the enemy.",
  outcomes: {
    criticalSuccess: o("The ship gains a +2 circumstance bonus to AC until the start of your next turn.", "ship:ac+2"),
    success: o("The ship gains a +1 circumstance bonus to AC until the start of your next turn.", "ship:ac+1"),
    failure: o("No luck."),
    criticalFailure: o("The ship is off-guard until the start of your next turn.", "ship:offGuard")
  }
};

const SCAN_TACTICAL = {
  id: "scan",
  name: "Scan",
  actions: 2,
  roles: ["magic-officer", "science-officer"],
  checks: [{ skill: "computers", dc: 15 }, ...MAGIC_SKILLS(16)],
  target: true,
  text: "Analyze an enemy ship and find a weak spot.",
  outcomes: {
    criticalSuccess: o("The enemy starship is off-guard until the start of your next turn. Your gunner's next attack roll gains a +1 circumstance bonus.", "target:offGuard; gunner+1"),
    success: o("The enemy starship is off-guard until the start of your next turn.", "target:offGuard"),
    failure: o("Static and noise."),
    criticalFailure: o("Static and noise.")
  }
};

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */

export const SCENES = [
  {
    key: "crew-orientation",
    name: "Crew Orientation",
    chapter: "Chapter 1",
    threat: "Tutorial",
    intro: "Captain Concierge runs a training program in a simulated bridge. Every check is DC 15. Nobody can get hurt. Probably.",
    victory: "Everyone tries a role. Award the tutorial when the crew feels ready.",
    optional: "",
    notes: "<p>Use this to teach the panel. Each player takes a role and clicks its action. Gunners fire at the holo target.</p>",
    playerShip: "nova-rush",
    playerProfile: "ch1",
    threats: ["holo-target"],
    roles: ["captain", "engineer", "gunner", "gunner", "magic-officer", "pilot", "science-officer"],
    counters: [],
    actions: [
      {
        id: "command-ship", name: "Command Ship", actions: 2, roles: ["captain"],
        checks: [{ skill: "performance", dc: 15 }, { skill: "intimidation", dc: 15 }],
        text: "Show off your imposing presence at the helm.",
        outcomes: { criticalSuccess: o("The crew stands a little straighter."), success: o("Captain Concierge applauds."), failure: o("Someone giggles."), criticalFailure: o("You salute the wrong screen.") }
      },
      {
        id: "overclock", name: "Overclock Systems", actions: 2, roles: ["engineer"],
        checks: [{ skill: "crafting", dc: 15 }],
        text: "Boost systems in an impressive display.",
        outcomes: { criticalSuccess: o("The engines purr like a happy shirren."), success: o("Systems hum at full power."), failure: o("A fuse pops."), criticalFailure: o("The coffee machine catches fire.") }
      },
      {
        id: "supercharge", name: "Supercharge Shield", actions: 2, roles: ["magic-officer", "science-officer"],
        checks: [{ skill: "computers", dc: 15 }, ...MAGIC_SKILLS(15)],
        text: "Manifest a magical shield or supercharge the ship's shields.",
        outcomes: { criticalSuccess: o("The shield glows a smug blue."), success: o("The shield holds."), failure: o("The shield flickers."), criticalFailure: o("The shield plays elevator music.") }
      },
      {
        id: "stunt", name: "Stunt Maneuvers", actions: 2, roles: ["pilot"],
        checks: [{ skill: "piloting", dc: 15 }],
        text: "Perform a risky stunt or tricky maneuver.",
        outcomes: { criticalSuccess: o("A perfect barrel roll."), success: o("Smooth flying."), failure: o("Everyone spills their drink."), criticalFailure: o("The simulator files a complaint.") }
      }
    ]
  },

  {
    key: "asteroid-field",
    name: "Asteroid Field",
    chapter: "Chapter 1, Scene 1",
    threat: "Starship scene, level 1",
    intro: "Suddenly a Corpse Fleet cruiser slides out from behind an asteroid and opens fire on the crew's ship!",
    victory: "Reduce the Amaranth to 0 HP or earn enough Escape Points to slip away through the asteroid field.",
    optional: "Successfully Scan the enemy ship. This reveals the Amaranth's call sign, its captain and that it is Corpse Fleet.",
    notes:
      "<p>This fight is meant to be beyond the crew. If they don't flee in time the Amaranth disables their ship. Captain Concierge sends a distress call and Ulrikka outriders arrive at the last moment. Slayn retreats to the Drift.</p>" +
      "<p>Diaspora Drifting sets the ship's condition. 0 failures gives +1 item to all checks (Starship Primed). 1 to 2 failures change nothing. 3 to 4 failures give -1 circumstance (Minor Starship Damage). 5 to 6 failures give -2 circumstance (Major Starship Damage).</p>",
    playerShip: "nova-rush",
    playerProfile: "ch1",
    threats: ["amaranth-slayn", "asteroid-field"],
    roles: ["engineer", "gunner", "gunner", "magic-officer", "pilot", "science-officer"],
    driftPrep: true,
    counters: [{ key: "escape", label: "Escape Points", goal: 5, side: "pc", scale: true, onGoal: "The crew escapes into the asteroid field!" }],
    actions: [
      {
        id: "avoid-asteroids", name: "Avoid Asteroids", actions: 2, roles: ["pilot"],
        checks: [{ skill: "piloting", dc: 15 }],
        text: "Weave between the rocks. The adventure gives no DC so this uses the scene's DC 15.",
        outcomes: {
          criticalSuccess: o("The starship ignores the asteroid field's next routine.", "avoid"),
          success: o("The starship ignores the asteroid field's next routine.", "avoid"),
          failure: o("No clean line through the rocks."),
          criticalFailure: o("A rock clips the hull. The ship takes damage as if hit by the asteroid field's routine.", "hazard:asteroid-field")
        }
      },
      PATCH_JOB,
      {
        id: "scan", name: "Scan", actions: 2, roles: ["magic-officer", "science-officer"],
        checks: [{ skill: "computers", dc: 15 }, ...MAGIC_SKILLS(16)],
        text: "Analyze the asteroid field or the enemy ship for an escape route.",
        outcomes: {
          criticalSuccess: o("Gain 2 Escape Points.", "points:escape+2; objective"),
          success: o("Gain 1 Escape Point.", "points:escape+1; objective"),
          failure: o("The readings make no sense."),
          criticalFailure: o("The readings make no sense.")
        }
      },
      {
        id: "tactical-withdrawal", name: "Tactical Withdrawal", actions: 2, roles: ["pilot"],
        checks: [{ skill: "piloting", dc: 15 }, { skill: "perception", dc: 18 }],
        text: "Evade the enemy.",
        outcomes: {
          criticalSuccess: o("Gain 2 Escape Points.", "points:escape+2"),
          success: o("Gain 1 Escape Point.", "points:escape+1"),
          failure: o("The Amaranth stays on your tail."),
          criticalFailure: o("Lose 1 Escape Point.", "points:escape-1")
        }
      }
    ]
  },

  {
    key: "fateful-reunion",
    name: "Fateful Reunion",
    chapter: "Chapter 4, Scene 4",
    threat: "Starship scene, level 4",
    intro: "The Corpse Fleet cruiser from the Diaspora is back. This time Vanyra Voshin wants your faces for her collection.",
    victory: "Reduce the Amaranth to 0 HP.",
    optional: "",
    notes:
      "<p>When one ship is defeated or the fight drags on run Event 4: Final Onslaught. Eight rigor mortics punch into the crew's ship. Then Event 5: Face Off with Vanyra and her faceless magic officer.</p>" +
      "<p>The printed Scan here grants Escape Points even though this scene has none. The module uses the Cosmic Sortie version instead (enemy off-guard). Edit the scene if you prefer.</p>",
    playerShip: "nova-rush",
    playerProfile: "ch4",
    threats: ["amaranth-voshin"],
    roles: ["captain", "engineer", "gunner", "gunner", "magic-officer", "pilot", "science-officer"],
    counters: [],
    actions: [BOLD_TALK, EVASIVE, PATCH_JOB, SCAN_TACTICAL]
  },

  {
    key: "cosmic-sortie",
    name: "Cosmic Sortie",
    chapter: "Chapter 4, Scene 4",
    threat: "Starship scene, level 4",
    intro: "Four daring corsair fighters peel away from the Drift haze and challenge the crew to a skirmish.",
    victory: "Defeat one or more fighters. Opa Zari surrenders after a set number of fighters drop (see notes).",
    optional: "",
    notes:
      "<p>No successes talking the pirates down means Opa Zari surrenders after three fighters drop. One success means two. Half the party in successes waives the fee with no fight. Full successes earns an invitation as honored guests.</p>" +
      "<p>If the corsairs win they tow the crew's ship to their base. If the crew wins Opa Zari gifts them an Advanced Boom Pistol.</p>",
    playerShip: "nova-rush",
    playerProfile: "ch4",
    threats: ["cosmic-corsair-1", "cosmic-corsair-2", "cosmic-corsair-3", "cosmic-corsair-4"],
    roles: ["captain", "engineer", "gunner", "gunner", "magic-officer", "pilot", "science-officer"],
    counters: [],
    actions: [BOLD_TALK, EVASIVE, PATCH_JOB, SCAN_TACTICAL]
  },

  {
    key: "approaching-barrow",
    name: "Approaching Barrow",
    chapter: "Chapter 5, Scene 4",
    threat: "Starship scene, level 4",
    intro: "The crew threads Corpse Fleet space toward the Fracture. Necrodrones hum in the dark.",
    victory: "Earn enough Infiltration Points and then use Prepare for Landing.",
    optional: "",
    notes:
      "<p>At 8 Alert Points the swarm uses Call Reinforcements at the start of the next round. Captain Concierge warns the crew 2 rounds before a cruiser arrives. Add the Amaranth as a threat when it does.</p>" +
      "<p>If the crew shoots down any of Barrow's defenses instead of slipping past them the facilities go on preliminary alert (Red Alert sidebar).</p>" +
      "<p>The printed scene has no engineer. The crew can still hold the role but it has no action here.</p>",
    playerShip: "nova-rush",
    playerProfile: "ch4",
    threats: ["necrodrone-swarm"],
    roles: ["captain", "gunner", "gunner", "magic-officer", "pilot", "science-officer"],
    counters: [
      { key: "infiltration", label: "Infiltration Points", goal: 6, side: "pc", scale: true, onGoal: "The way to the Fracture is clear. Prepare for Landing!" },
      { key: "alert", label: "Alert Points", goal: 8, side: "threat", scale: false, onGoal: "The necrodrones Call Reinforcements at the start of next round. Captain Concierge: proximity alert! Two rounds until a cruiser locks on." }
    ],
    actions: [
      {
        id: "fly-under-radar", name: "Fly Under the Radar", actions: 2, roles: ["pilot"],
        checks: [{ skill: "piloting", dc: 19 }],
        text: "Plot a course around patrols and security.",
        outcomes: {
          criticalSuccess: o("Gain 2 Infiltration Points.", "points:infiltration+2"),
          success: o("Gain 1 Infiltration Point.", "points:infiltration+1"),
          failure: o("No gap in the patrols yet."),
          criticalFailure: o("Lose 1 Infiltration Point.", "points:infiltration-1")
        }
      },
      {
        id: "hack-defenses", name: "Hack Defenses", actions: 2, roles: ["magic-officer", "science-officer"],
        checks: [{ skill: "computers", dc: 22 }, ...MAGIC_SKILLS(22)],
        text: "Slip into sensor networks or blind drones and turrets.",
        outcomes: {
          criticalSuccess: o("Gain 2 Infiltration Points.", "points:infiltration+2"),
          success: o("Gain 1 Infiltration Point.", "points:infiltration+1"),
          failure: o("Firewall holds."),
          criticalFailure: o("Lose 1 Infiltration Point.", "points:infiltration-1")
        }
      },
      {
        id: "inspire-crew", name: "Inspire Crew", actions: 2, roles: ["captain"],
        checks: [{ skill: "diplomacy", dc: 20 }, { skill: "intimidation", dc: 20 }],
        text: "Push the crew to do better.",
        outcomes: {
          criticalSuccess: o("Two allies gain a +2 status bonus to their next check in the scene.", "inspire:2"),
          success: o("One ally gains a +2 status bonus to their next check in the scene.", "inspire:1"),
          failure: o("A polite cough."),
          criticalFailure: o("The next crew member to check takes a -1 status penalty.", "penalty:1")
        }
      },
      {
        id: "prepare-landing", name: "Prepare for Landing", actions: 3, roles: ["captain", "pilot"],
        checks: [],
        requires: { counter: "infiltration" },
        text: "Run the landing sequence and touch down on the Fracture. Only possible once the victory condition is met.",
        outcomes: { success: o("The ship settles into Zo!'s docking clamp on the Fracture.", "land") }
      }
    ]
  },

  {
    key: "barrow-patrol",
    name: "Barrow Patrol",
    chapter: "Chapter 5 (optional)",
    threat: "Starship scene, level 4",
    intro: "Corpse Fleet patrol fighters scramble from Barrow's shipyards.",
    victory: "Defeat the patrol or break off.",
    optional: "",
    notes:
      "<p>The adventure says to run Barrow's patrols with the Cosmic Sortie as a framework. This is that scene with patrol fighters. Shooting down defenses puts Barrow on preliminary alert.</p>",
    playerShip: "nova-rush",
    playerProfile: "ch4",
    threats: ["corpse-fleet-patrol-1", "corpse-fleet-patrol-2", "corpse-fleet-patrol-3", "corpse-fleet-patrol-4"],
    roles: ["captain", "engineer", "gunner", "gunner", "magic-officer", "pilot", "science-officer"],
    counters: [],
    actions: [BOLD_TALK, EVASIVE, PATCH_JOB, SCAN_TACTICAL]
  }
];
