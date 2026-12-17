"""Original starship token designs for sf2e-starship-combat.

Run: python3 ships.py OUT_DIR  (writes NAME.svg). render.sh turns them into transparent webp.
"""
import sys
from pathlib import Path
from kit import Ship, mirror, poly, mirror_path, CX

SHIPS = {}


def ship(fn):
    SHIPS[fn.__name__.replace("_", "-")] = fn
    return fn


def both(s, d, *a, **k):
    """A plate on the right and its mirror on the left."""
    s.plate(d, *a, **k)
    s.plate(mirror_path(d), *a, **k)


def both_lines(s, d, **k):
    s.lines(d, **k)
    s.lines(mirror_path(d), **k)


# --------------------------------------------------------------------------
# Explorer: compact survey ship, white and teal, two nacelles.
# --------------------------------------------------------------------------
@ship
def explorer():
    s = Ship(seed=4)
    s.engine(206, 410, 26, 90, "#4fd2ff")
    s.engine(CX, 404, 20, 70, "#4fd2ff")
    # Nacelles
    both(s, "M 312,190 L 336,176 L 352,200 L 356,330 L 346,410 L 318,416 L 306,396 Z", "#c8ccd2")
    # Wings
    both(s, "M 280,210 L 400,288 L 430,346 L 412,356 L 330,340 L 284,330 Z", "#d9dcdf")
    # Main hull
    s.plate(mirror([(256, 64), (276, 92), (292, 150), (300, 230), (298, 330), (286, 392), (270, 410)]), "#e7e7e3")
    # Spine plate
    s.plate(mirror([(256, 120), (268, 150), (272, 250), (266, 360), (256, 372)]), "#c9cfd3", filt="soft")
    # Teal livery
    s.paint("M 400,288 L 430,346 L 412,356 L 404,330 Z", "#1aa6a0")
    s.paint(mirror_path("M 400,288 L 430,346 L 412,356 L 404,330 Z"), "#1aa6a0")
    s.paint("M 336,176 L 352,200 L 354,232 L 330,222 L 320,186 Z", "#1aa6a0")
    s.paint(mirror_path("M 336,176 L 352,200 L 354,232 L 330,222 L 320,186 Z"), "#1aa6a0")
    s.paint(mirror([(256, 250), (282, 252), (284, 268), (256, 266)]), "#1aa6a0", 0.9)
    # Panel lines
    both_lines(s, "M 290,170 L 296,330 M 300,240 L 330,250 M 300,300 L 400,316 M 312,232 L 352,236 M 312,300 L 354,300 M 316,360 L 350,362")
    s.lines("M 236,180 L 276,180 M 232,300 L 280,300 M 238,350 L 274,350")
    s.hi("M 250,74 L 238,120 L 230,220")
    # Cockpit
    s.glass("M 256,92 L 272,118 L 270,146 L 256,152 L 242,146 L 240,118 Z")
    # Hatches and sensors
    s.soft("M 244,196 h 24 v 30 h -24 Z", "#9aa3aa")
    s.soft(mirror([(256, 384), (272, 386), (270, 404), (256, 406)]), "#5b6168")
    s.lights([(430, 346)], 3.5, "#ff4b4b", sym=False)
    s.lights([(82, 346)], 3.5, "#46ff7a", sym=False)
    s.lights([(344, 180), (256, 170)], 2.5, "#9ff6ff")
    return s


# --------------------------------------------------------------------------
# Amaranth / bone cruiser: ribbed black bone, green soulfire.
# --------------------------------------------------------------------------
def bone_cruiser(seed=11, bone="#d8cfb6", dark="#23211f", fire="#7dff5a"):
    s = Ship(seed=seed, blur=3.6, scale=6)
    for x, ln in ((226, 120), (286, 120), (CX, 100)):
        s.engine(x, 420, 18, ln, fire, "#e9ffd8", sym=False)
    # Rib wings, swept forward like a ribcage
    for i, y in enumerate((170, 210, 250, 290, 330)):
        reach = 150 - abs(i - 2) * 18
        d = f"M 280,{y} Q {300 + reach * 0.6},{y - 34} {256 + reach},{y - 58 + i * 6} Q {256 + reach - 8},{y - 30} {290},{y + 22} Z"
        both(s, d, bone, sw=1.8)
    # Spine
    s.plate(mirror([(256, 40), (270, 70), (284, 140), (292, 230), (290, 330), (282, 400), (266, 432)]), dark, sw=2)
    # Vertebrae
    for y in range(96, 420, 26):
        s.soft(f"M {256 - 14},{y} Q 256,{y - 10} {256 + 14},{y} L {256 + 10},{y + 12} Q 256,{y + 6} {256 - 10},{y + 12} Z", bone)
    # Skull prow
    s.plate("M 256,30 Q 292,44 290,84 Q 286,110 268,118 L 256,124 L 244,118 Q 226,110 222,84 Q 220,44 256,30 Z", bone, sw=2)
    s.raw(f'<ellipse cx="243" cy="80" rx="9" ry="11" fill="{fire}" filter="url(#glow)"/><ellipse cx="269" cy="80" rx="9" ry="11" fill="{fire}" filter="url(#glow)"/>')
    s.raw('<ellipse cx="243" cy="80" rx="4" ry="5" fill="#f4ffe8"/><ellipse cx="269" cy="80" rx="4" ry="5" fill="#f4ffe8"/>')
    s.lines("M 246,104 L 250,114 M 256,104 L 256,116 M 266,104 L 262,114", color="#000", width=1.6, opacity=0.6)
    # Soulfire veins
    both_lines(s, "M 270,140 Q 284,200 276,260 Q 270,320 280,380", color=fire, width=2.4, opacity=0.85)
    s.raw(f'<path d="M 270,140 Q 284,200 276,260 Q 270,320 280,380" fill="none" stroke="{fire}" stroke-width="6" opacity=".35" filter="url(#glow)"/>')
    s.raw(f'<path d="{mirror_path("M 270,140 Q 284,200 276,260 Q 270,320 280,380")}" fill="none" stroke="{fire}" stroke-width="6" opacity=".35" filter="url(#glow)"/>')
    # Beam emitter
    s.light(256, 150, 6, fire)
    s.lights([(370, 152), (392, 196)], 3, fire)
    return s


@ship
def amaranth():
    return bone_cruiser()


@ship
def bone_wing():
    """Corpse Fleet pursuit wing: three bone fighters in a wedge."""
    s = Ship(seed=17)
    for tx, ty, sc in ((256, 150, 0.52), (140, 300, 0.46), (372, 300, 0.46)):
        f = bone_fighter_ship()
        s.group(f, f"translate({tx - 256 * sc},{ty - 256 * sc}) scale({sc})")
    return s


# --------------------------------------------------------------------------
# Corsair fighter: hot-rod pirate fighter with flame paint.
# --------------------------------------------------------------------------
def fighter(seed, body, wing, accent, flame, glass="glass", plume="#ff9a3c", decal=None):
    s = Ship(seed=seed)
    s.engine(232, 380, 22, 100, plume)
    # Forward-swept wings
    both(s, "M 284,236 L 430,170 L 448,190 L 400,262 L 300,312 Z", wing)
    # Tail fins
    both(s, "M 284,320 L 350,368 L 352,392 L 290,382 Z", wing)
    # Wing guns
    both(s, "M 394,150 h 12 v 64 h -12 Z", "#4a4f57", outline=False)
    # Body
    s.plate(mirror([(256, 70), (272, 110), (284, 200), (288, 300), (282, 372), (268, 392)]), body)
    # Intakes
    both(s, "M 284,200 L 304,206 L 306,268 L 288,276 Z", "#3c4046")
    # Paint
    s.paint("M 430,170 L 448,190 L 436,208 L 412,196 Z", accent)
    s.paint(mirror_path("M 430,170 L 448,190 L 436,208 L 412,196 Z"), accent)
    s.paint(flame, accent, 0.9)
    s.paint(mirror_path(flame), accent, 0.9)
    if decal:
        s.raw(decal)
    both_lines(s, "M 300,240 L 420,186 M 310,290 L 396,248 M 296,330 L 346,372")
    s.lines("M 244,300 L 268,300 M 246,340 L 266,340")
    s.glass("M 256,112 L 270,140 L 268,188 L 256,196 L 244,188 L 242,140 Z", glass)
    s.lights([(448, 190)], 3, "#ffd166")
    s.light(256, 76, 2.5, "#ffffff")
    return s


@ship
def corsair():
    flame = "M 268,214 Q 280,250 270,286 Q 262,262 262,240 Z"
    decal = (
        '<g transform="translate(332,226) rotate(-24)" opacity=".9">'
        '<circle r="13" fill="#f6e7c8" stroke="#1a1a1a" stroke-width="2"/>'
        '<circle cx="-5" cy="-2" r="3.2" fill="#1a1a1a"/><circle cx="5" cy="-2" r="3.2" fill="#1a1a1a"/>'
        '<path d="M -4,6 h 8" stroke="#1a1a1a" stroke-width="2"/></g>'
    )
    return fighter(21, "#7a2f9a", "#56606b", "#ff6a2b", flame, plume="#ff8a3d", decal=decal)


def bone_fighter_ship():
    flame = "M 266,200 L 276,300 L 262,300 Z"
    return fighter(23, "#d7ccb2", "#2a2725", "#9cff5c", flame, glass="glassGreen", plume="#8dff52")


@ship
def bone_fighter():
    return bone_fighter_ship()


@ship
def obsidian_fighter():
    """Azlanti flyby: obsidian, gold trim, bone canopy ribs."""
    s = Ship(seed=29, blur=2.6, scale=6)
    s.engine(CX, 410, 26, 110, "#ffd36b", "#fff8e0", sym=False)
    # Crescent wings
    both(s, "M 276,180 Q 380,170 452,250 Q 420,240 380,250 Q 330,262 290,330 Z", "#1b1a22", sw=2)
    both(s, "M 452,250 Q 420,240 380,250 Q 400,232 440,238 Z", "#d6a93a", outline=False)
    # Body
    s.plate(mirror([(256, 60), (276, 120), (282, 220), (278, 330), (266, 410)]), "#24222b", sw=2)
    s.plate(mirror([(256, 92), (266, 140), (268, 300), (256, 380)]), "#c79a2e", filt="soft")
    s.glass("M 256,120 L 266,150 L 264,200 L 256,210 L 248,200 L 246,150 Z", "glassAmber")
    for y in (150, 168, 186):
        s.lines(f"M 248,{y} Q 256,{y - 6} 264,{y}", color="#efe6cf", width=2, opacity=0.8)
    both_lines(s, "M 300,210 Q 360,206 420,236", color="#d6a93a", width=1.6, opacity=0.8)
    s.lights([(452, 250)], 3, "#ffe28a")
    return s


@ship
def outrider():
    """Ulrikka escort fighter: chunky dwarven mining-company craft, red and brass."""
    s = Ship(seed=31)
    s.engine(226, 386, 24, 90, "#ffb347")
    both(s, "M 284,190 L 384,214 L 392,300 L 292,320 Z", "#8e2b21")
    both(s, "M 384,214 L 412,220 L 416,310 L 392,300 Z", "#5d5f63")
    both(s, "M 396,170 h 14 v 50 h -14 Z", "#3d4045", outline=False)
    s.plate(mirror([(256, 92), (280, 110), (292, 200), (292, 340), (280, 384), (262, 392)]), "#a3342a")
    s.soft(mirror([(256, 300), (276, 304), (276, 376), (256, 380)]), "#6a6d72")
    s.paint(mirror([(256, 112), (280, 118), (282, 132), (256, 128)]), "#d9a441")
    both_lines(s, "M 300,240 L 384,244 M 300,280 L 386,282 M 292,200 L 292,330")
    s.glass("M 242,134 L 270,134 L 274,170 L 256,182 L 238,170 Z", "glassAmber")
    # Anvil emblem
    s.raw('<path d="M 336,256 h 22 l -4,6 h -6 v 6 h 6 v 4 h -18 v -4 h 6 v -6 h -6 Z" fill="#e7c46a" opacity=".9"/>')
    s.raw(f'<path d="{mirror_path("M 336,256 h 22 l -4,6 h -6 v 6 h 6 v 4 h -18 v -4 h 6 v -6 h -6 Z")}" fill="#e7c46a" opacity=".9"/>')
    s.lights([(414, 310)], 3, "#ff4b4b")
    return s


# --------------------------------------------------------------------------
# Shuttles
# --------------------------------------------------------------------------
def shuttle(seed, body, trim, glass="glass", plume="#79d7ff", extra=None):
    s = Ship(seed=seed, blur=4, scale=6)
    s.engine(222, 400, 22, 80, plume)
    both(s, "M 290,250 L 360,290 L 366,340 L 296,350 Z", trim)
    s.plate("M 256,80 Q 314,88 316,170 L 316,330 Q 314,398 256,404 Q 198,398 196,330 L 196,170 Q 198,88 256,80 Z", body)
    s.glass("M 256,96 Q 294,100 298,138 L 290,152 Q 256,140 222,152 L 214,138 Q 218,100 256,96 Z", glass)
    for y in (190, 222, 254, 286, 318):
        s.raw(f'<rect x="206" y="{y}" width="9" height="16" rx="3" fill="#ffe8a8" filter="url(#glow)" opacity=".9"/>')
        s.raw(f'<rect x="297" y="{y}" width="9" height="16" rx="3" fill="#ffe8a8" filter="url(#glow)" opacity=".9"/>')
    s.lines("M 216,170 L 296,170 M 216,350 L 296,350 M 256,170 L 256,350", opacity=0.3)
    if extra:
        extra(s)
    s.lights([(364, 336)], 3, "#ff4b4b", sym=False)
    s.lights([(148, 336)], 3, "#46ff7a", sym=False)
    return s


@ship
def luxury_shuttle():
    def extra(s):
        s.paint("M 196,240 L 316,240 L 316,252 L 196,252 Z", "#b88a2c", 0.9)
        s.paint("M 196,258 L 316,258 L 316,262 L 196,262 Z", "#b88a2c", 0.9)
    return shuttle(41, "#efece4", "#c9c2b0", extra=extra)


@ship
def zo_shuttle():
    def extra(s):
        # Golden star and a grinning skull.
        s.raw('<polygon points="256,196 266,224 296,224 272,242 281,270 256,253 231,270 240,242 216,224 246,224" fill="#e9b937" stroke="#6b4b0a" stroke-width="1.5" filter="url(#soft)"/>')
        s.raw('<g transform="translate(256,300)"><circle r="18" fill="#f1ead7" stroke="#111" stroke-width="2"/>'
              '<circle cx="-7" cy="-3" r="5" fill="#111"/><circle cx="7" cy="-3" r="5" fill="#111"/>'
              '<path d="M -10,8 Q 0,18 10,8" fill="none" stroke="#111" stroke-width="2.5"/></g>')
    return shuttle(43, "#1b1c20", "#2c2e33", glass="glassAmber", plume="#ffd36b", extra=extra)


@ship
def shuttle_frame():
    def extra(s):
        s.paint("M 196,230 L 316,230 L 316,244 L 196,244 Z", "#2f7fbf", 0.85)
    return shuttle(45, "#d4d7da", "#9aa1a8", extra=extra)


# --------------------------------------------------------------------------
# Generic fighter frame
# --------------------------------------------------------------------------
@ship
def fighter_frame():
    flame = "M 268,200 L 278,300 L 264,300 Z"
    return fighter(51, "#cfd3d6", "#7d858d", "#2f7fbf", flame)


# --------------------------------------------------------------------------
# Transport: long hauler with cargo pods.
# --------------------------------------------------------------------------
@ship
def transport():
    s = Ship(seed=61, blur=3.5, scale=5)
    for x in (226, 256):
        s.engine(x, 448, 20, 60, "#73c6ff")
    s.plate(mirror([(256, 40), (280, 60), (286, 110), (282, 440), (272, 452)]), "#8c929a")
    for row, y in enumerate(range(130, 420, 58)):
        for side in (1, -1):
            x0 = 284 if side == 1 else 228 - 70 + 2
            col = ["#c96b2c", "#3d7ea6", "#c9a53a", "#6b8e4e", "#9a4a3e"][(row + (side > 0)) % 5]
            s.plate(f"M {x0},{y} h 70 v 50 h -70 Z", col, sw=1.4)
            s.lines(f"M {x0 + 8},{y + 8} h 54 M {x0 + 8},{y + 42} h 54", opacity=0.3)
    s.glass("M 256,54 L 272,70 L 270,94 L 242,94 L 240,70 Z")
    s.lights([(358, 130), (358, 420)], 3, "#ffbf5e")
    return s


# --------------------------------------------------------------------------
# Cruiser frame: arrowhead warship, grey with blue.
# --------------------------------------------------------------------------
@ship
def cruiser_frame():
    s = Ship(seed=71, blur=3.4, scale=6)
    for x in (214, 244):
        s.engine(x, 440, 22, 80, "#6fd0ff")
    both(s, "M 286,150 L 402,330 L 412,392 L 300,410 Z", "#727b86")
    both(s, "M 360,300 L 420,360 L 420,420 L 380,414 Z", "#545c66")
    s.plate(mirror([(256, 46), (278, 90), (300, 200), (306, 400), (290, 440), (266, 446)]), "#9aa3ad")
    s.soft(mirror([(256, 120), (276, 160), (280, 330), (256, 346)]), "#7f8994")
    for y in (220, 280):
        s.raw(f'<g filter="url(#soft)"><circle cx="{256}" cy="{y}" r="16" fill="#4c535c" stroke="#0b0d12" stroke-width="1.5"/><rect x="252" y="{y - 40}" width="8" height="34" fill="#3a3f46" stroke="#0b0d12"/></g>')
    s.paint(mirror([(256, 360), (296, 360), (298, 376), (256, 376)]), "#2f7fbf")
    both_lines(s, "M 300,220 L 390,350 M 304,300 L 400,380 M 300,200 L 306,400")
    s.glass("M 256,70 L 268,96 L 256,110 L 244,96 Z")
    s.lights([(412, 392), (420, 420)], 3, "#7ff3ff")
    return s


# --------------------------------------------------------------------------
# Capital ships
# --------------------------------------------------------------------------
@ship
def battleship():
    s = Ship(seed=81, blur=4, scale=6)
    for x in (206, 236):
        s.engine(x, 470, 24, 40, "#8fd8ff")
    s.plate(mirror([(256, 24), (286, 60), (318, 160), (336, 300), (336, 440), (316, 470), (276, 476)]), "#6b737d")
    both(s, "M 330,220 L 392,250 L 400,380 L 336,400 Z", "#575e67")
    s.soft(mirror([(256, 80), (282, 120), (296, 260), (290, 420), (256, 430)]), "#858d97")
    for y in (150, 210, 270, 330):
        for x in (232, 280):
            s.raw(f'<g filter="url(#soft)"><circle cx="{x}" cy="{y}" r="12" fill="#3f454d" stroke="#0b0d12" stroke-width="1.4"/><rect x="{x - 3}" y="{y - 30}" width="6" height="24" fill="#30353b" stroke="#0b0d12"/></g>')
    s.soft(mirror([(256, 360), (276, 362), (276, 400), (256, 404)]), "#9aa3ad")
    s.raw('<rect x="248" y="366" width="16" height="10" fill="url(#glass)"/>')
    both_lines(s, "M 330,240 L 330,440 M 300,120 L 330,240")
    s.lights([(400, 380), (392, 250)], 3, "#ff5b5b")
    return s


@ship
def cinnabar_crusher():
    """Ulrikka heavy cruiser: a red brick with huge thrusters and too many guns."""
    s = Ship(seed=91, blur=3.8, scale=6)
    for x in (196, 236):
        s.engine(x, 456, 30, 70, "#ffb347", "#fff2d6")
    s.plate(poly([(176, 70), (336, 70), (352, 96), (352, 420), (336, 446), (176, 446), (160, 420), (160, 96)]), "#9e2a1f", sw=2.2)
    for x in (176, 216, 256, 296):
        s.plate(f"M {x},440 h 36 v 22 h -36 Z", "#5b5e63", outline=False)
    s.soft(poly([(196, 100), (316, 100), (316, 180), (196, 180)]), "#b5382a")
    for y in (210, 260, 310, 360):
        for x in (186, 230, 282, 326):
            s.raw(f'<g filter="url(#soft)"><rect x="{x - 9}" y="{y - 9}" width="18" height="18" fill="#4a4d52" stroke="#0b0d12" stroke-width="1.4"/><rect x="{x - 2.5}" y="{y - 28}" width="5" height="20" fill="#2e3136" stroke="#0b0d12"/></g>')
    s.raw('<rect x="230" y="120" width="52" height="16" fill="url(#glassAmber)" stroke="#050505" stroke-width="2"/>')
    s.lines("M 160,196 L 352,196 M 160,396 L 352,396 M 256,180 L 256,446", opacity=0.35)
    s.paint("M 160,96 L 352,96 L 352,104 L 160,104 Z", "#d9a441")
    s.lights([(352, 96), (160, 96)], 3.5, "#ffbf5e", sym=False)
    return s


@ship
def defiance():
    """Reclaimed Veskarium wreck with a flat landing deck and patched holes."""
    s = Ship(seed=101, blur=4, scale=5)
    s.engine(214, 470, 26, 30, "#ff9a5a")
    s.plate(mirror([(256, 40), (300, 70), (340, 140), (350, 420), (330, 470), (270, 478)]), "#5b6a5a", sw=2)
    # Flight deck
    s.soft(poly([(214, 110), (298, 110), (304, 360), (208, 360)]), "#3a3d40")
    for y in range(130, 350, 28):
        s.raw(f'<rect x="252" y="{y}" width="8" height="14" fill="#f2d36b" opacity=".85"/>')
    s.raw('<circle cx="256" cy="240" r="34" fill="none" stroke="#f2d36b" stroke-width="3" opacity=".7"/>')
    s.raw('<text x="256" y="249" text-anchor="middle" font-family="Arial Black, Arial" font-weight="900" font-size="26" fill="#f2d36b" opacity=".8">H</text>')
    # Patches and scorch
    s.soft("M 322,180 L 346,188 L 344,232 L 320,226 Z", "#8b7b5c")
    s.soft("M 170,300 L 196,296 L 198,346 L 172,350 Z", "#7a5f88")
    s.raw('<ellipse cx="190" cy="160" rx="22" ry="14" fill="#14110d" opacity=".55" filter="url(#shadow)"/>')
    # Iridescent lettering bands
    s.raw('<defs><linearGradient id="iri" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff6bd5"/><stop offset=".33" stop-color="#6bf0ff"/><stop offset=".66" stop-color="#b6ff6b"/><stop offset="1" stop-color="#ffd36b"/></linearGradient></defs>')
    s.raw('<g transform="translate(332,300) rotate(90)"><text text-anchor="middle" font-family="Arial Black, Arial" font-weight="900" font-size="20" fill="url(#iri)" filter="url(#glow)">DEFIANCE</text></g>')
    s.raw('<g transform="translate(180,300) rotate(-90)"><text text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="18" fill="url(#iri)" filter="url(#glow)">DEFIANCE</text></g>')
    s.lights([(256, 56), (340, 140), (172, 140)], 3, "#ffcf6b")
    return s


@ship
def golden_grail():
    """Gold and chrome dreadnought with a cathedral spine."""
    s = Ship(seed=111, blur=3.4, scale=7)
    for x in (206, 234):
        s.engine(x, 466, 22, 46, "#ffe3a3", "#fffaf0")
    both(s, "M 296,180 Q 420,210 444,330 L 404,330 Q 380,270 300,262 Z", "#c99a2b")
    both(s, "M 300,300 Q 400,330 410,430 L 372,420 Q 356,370 300,360 Z", "#b0b6bd")
    s.plate(mirror([(256, 20), (282, 70), (304, 170), (308, 400), (292, 460), (264, 472)]), "#e0b543", sw=2)
    s.soft(mirror([(256, 70), (274, 110), (282, 300), (276, 420), (256, 430)]), "#d6dbe0")
    for y in range(120, 420, 30):
        s.lines(f"M 238,{y} Q 256,{y - 10} 274,{y}", color="#7a5a12", width=1.8, opacity=0.6)
    s.raw('<g transform="translate(256,240)" filter="url(#glow)"><circle r="16" fill="#fff3c4" opacity=".8"/></g>')
    s.raw('<path d="M 256,224 v 32 M 240,240 h 32" stroke="#a07418" stroke-width="5"/>')
    s.lights([(444, 330), (410, 430)], 3, "#fff0b0")
    return s


# --------------------------------------------------------------------------
# Swarms, hazards and targets (no single hull)
# --------------------------------------------------------------------------
def drone(s, x, y, r, rot, fire="#8dff52"):
    g = f'<g transform="translate({x},{y}) rotate({rot}) scale({r / 30})">'
    body = (
        '<path d="M 0,-30 Q 22,-26 24,-4 Q 24,18 10,26 L 0,30 L -10,26 Q -24,18 -24,-4 Q -22,-26 0,-30 Z" fill="#d8cfb6" stroke="#0b0d12" stroke-width="2" filter="url(#soft)"/>'
        '<path d="M 24,-4 L 44,-16 L 46,6 L 22,14 Z M -24,-4 L -44,-16 L -46,6 L -22,14 Z" fill="#2a2725" stroke="#0b0d12" stroke-width="2" filter="url(#soft)"/>'
        f'<ellipse cx="-8" cy="-6" rx="6" ry="7" fill="{fire}" filter="url(#glow)"/><ellipse cx="8" cy="-6" rx="6" ry="7" fill="{fire}" filter="url(#glow)"/>'
        '<path d="M -6,14 L -3,20 M 0,14 L 0,21 M 6,14 L 3,20" stroke="#000" stroke-width="2" opacity=".6"/>'
        f'<ellipse cx="0" cy="40" rx="8" ry="16" fill="{fire}" opacity=".6" filter="url(#bigglow)"/>'
    )
    s.raw(g + body + "</g>")
    s.outline.append(f"M {x - r},{y - r} h {2 * r} v {2 * r} h {-2 * r} Z")


@ship
def necrodrones():
    s = Ship(seed=121)
    s.outline = []
    for x, y, r, rot in ((256, 120, 44, 0), (150, 230, 38, -12), (362, 230, 38, 12), (214, 360, 34, -6), (310, 372, 36, 8), (256, 250, 30, 3), (118, 360, 26, -20), (400, 350, 26, 18)):
        drone(s, x, y, r, rot)
    s.outline = []
    return s


@ship
def drone_swarm():
    s = Ship(seed=123)
    for x, y, r, rot in ((256, 140, 40, 0), (160, 250, 34, -10), (352, 250, 34, 10), (256, 330, 36, 2), (180, 380, 28, -8), (336, 384, 28, 8)):
        drone(s, x, y, r, rot, fire="#7ff3ff")
    s.outline = []
    return s


def rock(s, cx, cy, r, seed, color="#6f655a"):
    import math, random
    rnd = random.Random(seed)
    pts = []
    n = 11
    for i in range(n):
        a = i / n * math.tau
        rr = r * (0.72 + rnd.random() * 0.36)
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
    s.plate(poly(pts), color, sw=1.6)
    for _ in range(3):
        a = rnd.random() * math.tau
        d = rnd.random() * r * 0.5
        cr = r * (0.12 + rnd.random() * 0.12)
        x, y = cx + math.cos(a) * d, cy + math.sin(a) * d
        s.raw(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{cr:.1f}" fill="#000" opacity=".28"/><circle cx="{x - cr * .25:.1f}" cy="{y - cr * .25:.1f}" r="{cr * .75:.1f}" fill="#fff" opacity=".06"/>')


@ship
def asteroids():
    s = Ship(seed=131, blur=5, scale=9)
    for i, (x, y, r) in enumerate(((180, 170, 92), (350, 140, 56), (360, 320, 84), (170, 370, 58), (268, 262, 38), (440, 230, 26), (90, 270, 30), (300, 440, 30))):
        rock(s, x, y, r, 7 + i, ["#6f655a", "#7b6d5e", "#5e5952", "#806a55"][i % 4])
    s.raw('<path d="M 230,190 L 250,230 M 380,300 L 400,330" stroke="#ff9a5a" stroke-width="2" opacity=".55" filter="url(#glow)"/>')
    return s


@ship
def debris():
    s = Ship(seed=133, blur=3, scale=5)
    rock(s, 160, 170, 60, 3, "#5e5952")
    rock(s, 360, 360, 50, 4, "#6f655a")
    s.plate("M 280,120 L 380,150 L 370,190 L 300,200 L 268,160 Z", "#7d858d")
    s.lines("M 290,150 L 360,170 M 300,180 L 350,186")
    s.plate("M 130,320 L 230,300 L 250,340 L 210,390 L 150,380 Z", "#8a5e3b")
    s.plate("M 300,260 L 330,250 L 344,290 L 312,300 Z", "#9aa3ad")
    s.raw('<path d="M 228,300 L 260,290 M 250,340 L 280,350" stroke="#ffb347" stroke-width="3" opacity=".8" filter="url(#glow)"/>')
    s.lights([(372, 190)], 3, "#ff4b4b", sym=False)
    return s


@ship
def holo_target():
    s = Ship(seed=141)
    s.outline = []
    holo = "#5ff7ff"
    s.raw('<defs><pattern id="scan" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="3" fill="#5ff7ff" opacity=".25"/></pattern></defs>')
    shape = mirror([(256, 80), (292, 160), (420, 250), (410, 290), (296, 300), (290, 400), (256, 420)])
    s.raw(f'<path d="{shape}" fill="{holo}" opacity=".18"/>')
    s.raw(f'<path d="{shape}" fill="url(#scan)"/>')
    s.raw(f'<path d="{shape}" fill="none" stroke="{holo}" stroke-width="3" filter="url(#glow)"/>')
    for r in (60, 110, 160):
        s.raw(f'<circle cx="256" cy="256" r="{r}" fill="none" stroke="#ff5370" stroke-width="3" stroke-dasharray="14 10" opacity=".75"/>')
    s.raw('<path d="M 256,60 V 140 M 256,372 V 452 M 60,256 H 140 M 372,256 H 452" stroke="#ff5370" stroke-width="4" opacity=".9"/>')
    s.raw('<circle cx="256" cy="256" r="10" fill="#ff5370" filter="url(#glow)"/>')
    # Projector drone in the middle
    s.raw('<g filter="url(#soft)"><circle cx="256" cy="330" r="16" fill="#9aa3ad" stroke="#0b0d12" stroke-width="2"/></g>')
    s.light(256, 330, 5, holo)
    return s


if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "out")
    out.mkdir(parents=True, exist_ok=True)
    only = set(sys.argv[2:])
    for name, fn in SHIPS.items():
        if only and name not in only:
            continue
        (out / f"{name}.svg").write_text(fn().svg())
        print(name)
