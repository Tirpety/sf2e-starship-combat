# SF2e Starship Scenes

Cinematic starship scenes for Starfinder 2e on Foundry VTT v14 (SF2e 1.7+). Built for Guilt of the Grave World and usable for any scene in the same format.

## Install

In Foundry go to **Add-on Modules**, **Install Module**, and paste this manifest URL:

`https://github.com/Tirpety/sf2e-starship-combat/releases/latest/download/module.json`

Or unzip the release zip so the folder is `Data/modules/sf2e-starship-combat/` with `module.json` inside it. Restart Foundry. Enable **SF2e Starship Scenes** in your world.

On first load the GM is asked to set up the adventure's starships and scenes. For each ship the module looks in this order:

1. An actor already in your world with the same name (Nova Rush, Amaranth, Cosmic Corsair and so on). It is used as it is. Its sheet, art and token stay yours. The starship data sits beside it in a flag. Its placed tokens are switched to follow the actor so hull and shields show on the map.
2. An actor with that name in any of your compendiums, such as an adventure module. It is imported into **Guilt of the Grave World: Starships**.
3. Only if neither exists, a simple stand-in vehicle actor.

Where one actor covers several entries (the Amaranth in Chapters 1 and 4, four corsairs) it is copied with your art. Running setup again skips ships already set up. If a stand-in exists and you later add a real actor with that name, setup moves the ship data over and the stand-in can be deleted.

**Use an existing actor** on the Starships tab turns any actor into a starship from an adventure ship or a frame template.

## Open the panel

- Click the rocket in the token controls on the left.
- Or click **Starship Scene** at the top of the Actors or Scenes sidebar.
- Or run `game.modules.get("sf2e-starship-combat").api.open()` from a macro.

Players get the panel automatically when the GM starts a scene.

## What it ships with

| Scene | Chapter | Crew ship stats | Threats |
| --- | --- | --- | --- |
| Crew Orientation | 1 | Nova Rush, level 1 | Holo Target Drone (training) |
| Asteroid Field | 1 | Nova Rush, level 1 | Amaranth (Captain Slayn), Diaspora Asteroid Field |
| Fateful Reunion | 4 | Nova Rush, level 4 | Amaranth (Deputy Captain Voshin) |
| Cosmic Sortie | 4 | Nova Rush, level 4 | Cosmic Corsair 1 to 4 |
| Approaching Barrow | 5 | Nova Rush, level 4 | Necrodrone Swarm |
| Barrow Patrol | 5 (optional) | Nova Rush, level 4 | Corpse Fleet Patrol 1 to 4 (Cosmic Corsair stats as the adventure says) |

Ships with no statistics in the adventure are there as description-only entries: Cinnabar Crusher, Ulrikka Outriders, Pact Port Luxury Shuttle, Zo! Media Shuttle, Obsidian Fighter, The Defiance, Golden Grail and the Corpse Fleet Pursuit Wing.

## Rules page and station cards

- **Rules** (top right of the window) opens the journal *Starship Scenes: Rules and Running*. It covers how scenes work, a round-by-round checklist, every station with all its actions in the adventure, and ship conditions. Players can open it too.
- **My actions** shows on your own station once you hold it. It lists everything that station can do in this scene with your modifiers and DCs, plus the station's actions elsewhere in the adventure. The info icon shows the same for any other station.
- The scene editor has **Add from library**: any role action from the adventure, added to the scene in one click.

The scenes only carry the actions the adventure prints for them. GM Core's cinematic rules have no master list of actions. They describe each role and leave the actions to each scene.

## Starship tab on the party sheet

The system's party sheet gets a **Starship** tab. It is the one place for everything about the crew's ship:

- The ship card with art, level, AC, saves, shields and hull, and the installed upgrades.
- **Shipyard**, **Repair** and (for the GM) **Dock at port** or **Leave port**.
- Weapons, stations and ship abilities.
- **Crew stations**: each member's usual station. Players set their own. Starting a starship scene seats everyone at their usual station when the scene has it.
- Buttons to open the running scene (or start one as GM), the rules, the ship editor and the actor sheet.
- **Ship's log**: purchases, sales, repairs, docking and scenes, newest first.

If there is more than one crew starship the GM picks the party's ship at the top of the tab.

## Hangar, shipyard and repairs

The **Hangar** tab (GM and players) lists the crew's starships. The GM's Starships tab has the same buttons on each crew ship.

- **Shipyard** opens a shop like buying gear for a character. Pick who pays (your own PC or the party actor), browse by Defenses, Hull and systems, Weapons or Crew stations, search, and click Buy. Upgrades up to the higher of party level and ship level are shown. Tick Show higher levels to browse the rest.
- One upgrade per line. Buying a better one trades the old one in for half what it cost. **Sell** removes an upgrade and pays back half.
- Upgrades sit on top of the ship's base numbers. Loading the Chapter 4 Nova Rush stat block keeps them. Your own actor's sheet is never changed. Station upgrades and Targeting add item bonuses to crew checks and gunner attacks.
- **Repair** pays the dock crew to patch hull: (2 x ship level + 2) credits per point. Shields come back for free.
- Players can only shop while the ship is docked. A ship leaves port when a scene starts. The GM clicks **Dock at port** when it lands. Players can't shop for another player's PC. Anyone who plays a party member can spend the party's credits.
- Settings: players can shop (on/off), upgrade price multiplier, repair price multiplier.

Upgrades come in grades like SF2e gear: Commercial, Tactical, Advanced, Superior, Elite, Ultimate and Paragon. Like SF2e items the level of each grade varies by upgrade, and most lines have two or three steps between levels 1 and 6 so the ship keeps growing through the adventure. Not every line has every grade.

Lines: Hull Plating, Shield Capacitor, Shield Recycler, Countermeasure Suite, Point-Defense Grid, Crew Shielding (item bonus to crew saves in scenes), Sealed Bulkheads, Hardened Firewall, Structural Frame, Nanite Repair Swarm (hull back each round), Damage Control Drones (better Patch Job), AI Core (a better ship VI and Allsix, or a basic VI for ships without one), Targeting Computer, Weapon Overcharger, Laser Turret, Missile Launcher, Flak Cannon, Railgun, Plasma Cannon, Void Lance, and a console for every station. A higher grade of the same upgrade replaces the lower one with a trade-in.

The upgrade list is homebrew. SF2e has no price list for starship upgrades in cinematic scenes. A starship part costs 4 times a personal item of the same level (a Tactical upgrade is 4,000 credits). The price multiplier setting scales that further.

## Ship art

The ships, frames and hazards have painted top-down token art drawn for this module (the source is in `tools/ship-art`). Actors you already had keep their own art. Stand-ins made by older versions get the new art on the first load.

## Running a scene

1. **Scenes** tab, **Start**. Pick the party size. By default threat HP and point goals scale from the adventure's 4 PCs (5 PCs: x1.25). Tick or untick loading the right Nova Rush stat block and repairing the ship. Asteroid Field asks for the Diaspora Drifting result.
2. Seat the crew. The GM picks a PC or Captain Concierge for each station. Players can take an empty station for their own character.
3. Pick the **Allsix** station each round (+1 from Captain Concierge).
4. Players click their station's actions. The check rolls with that PC's own skill (or Perception or Lore) through the system roll dialog. Gunners click a weapon and pick targets. Their attack is martial proficiency plus Dexterity.
5. The GM clicks **Run routine** on each threat (or **All routines**).
6. **Next round** regenerates shields and clears short effects.

## Rules as built

- Hull is the actor's HP. Shields are its temporary HP. Damage hits shields first. Shields regain their listed amount at the start of each round.
- A ship at 0 HP is disabled (crew ship) or knocked out (threat).
- Off-guard is -2 AC. Evasive Maneuvers adds a circumstance bonus to AC. Frightened lowers a threat's checks and AC.
- Glitching 1 on a station gives -1 status to that station's checks until the round ends.
- Area weapons make one attack roll and compare it with each chosen target's AC. Damage is rolled once and doubled on a critical hit.
- Inspire Crew bonuses go to the next crew checks in order, whoever rolls them.

## Automated vs by hand

Automated: crew checks and outcomes, points, healing from Patch Job, AC bonuses, off-guard, frightened on threats, glitching, gunner attacks and damage, threat routines, hazard saves, shield regeneration, the Diaspora modifier, Prepare for Landing lock, the alert threshold message and Frightened 2 from Necromantic Interference (falls back to a note).

By hand: persistent damage on ships, initiative order for PCs, Final Onslaught and Face Off events, Opa Zari's surrender count, Call Reinforcements (use **+** to add the Amaranth when it arrives).

## Editing

- **Starships** tab: create crew ships, threats and other ships. Edit stats, weapons, abilities and threat routines. Removing a weapon really removes it.
- **Scenes** tab: edit, duplicate or create scenes. Pick ships, roles, counters and role actions.

### Templates

**Starships** tab, **New from template**. Pick a frame, a level from -1 to 20 and whether it is a crew ship or a threat. Stats come from the GM Core creature tables, as GM Core's starship design advice says.

| Frame | AC | Fort / Ref / Will | HP | Shields | Weapons |
| --- | --- | --- | --- | --- | --- |
| Fighter | extreme | low / high / none | low | min | 1 moderate |
| Shuttle | moderate | moderate / moderate / none | low | min | 1 low |
| Explorer | moderate | high / moderate / low | high | max | 2 high (one area) |
| Transport | low | extreme / low / none | high | max | 1 low area |
| Cruiser | high | high / low / none | moderate | min | 1 high |
| Battleship | high | extreme / terrible / none | high | max | high + low area, 3-action routine |
| Drone Swarm (threat) | high | low / moderate / none | low | none | raises Alert Points then fires |
| Debris Field (hazard) | none | none | none | none | basic Reflex save each round |

Crew ships get every role their frame fits and gunner-based weapons. Threats get a skill, an initiative and a ready routine. An Explorer at level 4 comes out at AC 20, Fort +14, Ref +11, Will +8, the same as the Nova Rush.

In the ship editor **Rebuild at level** recalculates a frame-built ship for a new level and keeps its name, art, roles and abilities. **Save as template** stores any ship (fixed stats) under **Your templates** for reuse.

### Effect codes

Used in role action outcomes and threat routine steps. Separate with `;`.

| Code | Does |
| --- | --- |
| `points:escape+1` | Change a scene counter (use its key) |
| `heal:2d8` | Crew ship regains HP |
| `ship:offGuard` / `ship:ac+2` | Crew ship off-guard or AC bonus until next round |
| `target:offGuard` / `target:frightened1` | Picked enemy (tick "Pick target" on the action) |
| `enemies:offGuard` / `enemies:frightened2` | Every enemy ship |
| `gunner+1` | Next gunner attack +1 circumstance |
| `inspire:2` / `penalty:1` | Next crew checks get +2 status / -1 status |
| `avoid` | Crew ship ignores the next avoidable hazard routine |
| `hazard:asteroid-field` | Hit the crew ship with that hazard's save routine |
| `objective` / `land` | Mark the optional objective or the landing |
| `glitch` | (routine) Glitch the station picked by "Will DC of a random role" |
| `fire:beam` | (routine) Fire the threat's weapon with that id |
| `persistent:clear` | Note that persistent damage ends |

Check lists in the scene editor look like `piloting 15, perception 18, lore:Diaspora Lore 13`.

## Notes

- The printed Fateful Reunion Scan grants Escape Points though that scene has none. This module uses the Cosmic Sortie version (enemy off-guard).
- Avoid Asteroids has no printed DC. It uses the scene's DC 15.
- Not affiliated with Paizo. Statistics are from Guilt of the Grave World for personal table use.
