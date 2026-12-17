"""Tiny toolkit for top-down starship token art as layered SVG.

Each ship is built from hull plates. A plate is a filled path run through a lighting
filter, so flat shapes come out bevelled and lit from the top left like a painted token.
Grime, panel lines, glass, lights and engine plumes are layered on top.
"""

W = 512
CX = 256


def mirror(points):
    """Right-half outline (top to bottom, x >= CX) -> closed symmetric polygon path."""
    right = [(x, y) for x, y in points]
    left = [(2 * CX - x, y) for x, y in reversed(points)]
    pts = right + left
    return "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + " Z"


def poly(points):
    return "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in points) + " Z"


def mirror_path(d):
    """Mirror a path string across CX. Handles M L Q C T S H V Z and h v l m (relative)."""
    import re
    tok = re.findall(r"[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?", d)
    out = []
    cmd = None
    i = 0
    while i < len(tok):
        t = tok[i]
        if t.isalpha():
            cmd = t
            out.append(t)
            i += 1
            continue
        if cmd in "MLQCTS":
            out.append(f"{2 * CX - float(t):.1f},{float(tok[i + 1]):.1f}")
            i += 2
        elif cmd in "mlqcts":
            out.append(f"{-float(t):.1f},{float(tok[i + 1]):.1f}")
            i += 2
        elif cmd == "H":
            out.append(f"{2 * CX - float(t):.1f}")
            i += 1
        elif cmd == "h":
            out.append(f"{-float(t):.1f}")
            i += 1
        else:
            out.append(t)
            i += 1
    return " ".join(out)


DEFS = """
<defs>
  <filter id="plate" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="{blur}" result="b"/>
    <feDiffuseLighting in="b" surfaceScale="{scale}" diffuseConstant="1.38" lighting-color="#ffffff" result="diff">
      <feDistantLight azimuth="225" elevation="48"/>
    </feDiffuseLighting>
    <feComposite in="diff" in2="SourceAlpha" operator="in" result="diffIn"/>
    <feBlend in="SourceGraphic" in2="diffIn" mode="multiply" result="lit"/>
    <feSpecularLighting in="b" surfaceScale="{scale}" specularConstant="0.75" specularExponent="22" lighting-color="#fff6e8" result="spec">
      <feDistantLight azimuth="225" elevation="38"/>
    </feSpecularLighting>
    <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
    <feComposite in="lit" in2="specIn" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="0" result="shaded"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="{seed}" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.55 0.55" result="grain"/>
    <feComposite in="grain" in2="SourceAlpha" operator="in" result="grainIn"/>
    <feBlend in="shaded" in2="grainIn" mode="multiply" result="g1"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="{seed2}" result="m"/>
    <feColorMatrix in="m" type="matrix" values="0 0 0 0 0.16  0 0 0 0 0.12  0 0 0 0 0.09  0 0 0 -2.4 1.15" result="grime"/>
    <feComposite in="grime" in2="SourceAlpha" operator="in" result="grimeIn"/>
    <feComponentTransfer in="grimeIn" result="grimeSoft"><feFuncA type="linear" slope="0.45"/></feComponentTransfer>
    <feComposite in="grimeSoft" in2="g1" operator="over" result="g2"/>
    <feComposite in="g2" in2="SourceAlpha" operator="in" result="final"/>
    <feGaussianBlur in="SourceAlpha" stdDeviation="3.5" result="sb"/>
    <feOffset in="sb" dx="4" dy="5" result="so"/>
    <feFlood flood-color="#000" flood-opacity=".5"/>
    <feComposite in2="so" operator="in" result="cast"/>
    <feMerge><feMergeNode in="cast"/><feMergeNode in="final"/></feMerge>
  </filter>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="b"/>
    <feDiffuseLighting in="b" surfaceScale="2" diffuseConstant="1.3" lighting-color="#ffffff" result="diff">
      <feDistantLight azimuth="225" elevation="52"/>
    </feDiffuseLighting>
    <feComposite in="diff" in2="SourceAlpha" operator="in" result="diffIn"/>
    <feBlend in="SourceGraphic" in2="diffIn" mode="multiply"/>
  </filter>
  <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
    <feGaussianBlur stdDeviation="9"/>
  </filter>
  <filter id="glow" x="-100%" y="-100%" width="300%" height="300%">
    <feGaussianBlur stdDeviation="5" result="g"/>
    <feMerge><feMergeNode in="g"/><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="bigglow" x="-100%" y="-100%" width="300%" height="300%">
    <feGaussianBlur stdDeviation="14"/>
  </filter>
  <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#bff3ff"/><stop offset=".35" stop-color="#3aa7d8"/><stop offset="1" stop-color="#0b2240"/>
  </linearGradient>
  <linearGradient id="glassGreen" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#e6ffd0"/><stop offset=".4" stop-color="#5fe06a"/><stop offset="1" stop-color="#0c3313"/>
  </linearGradient>
  <linearGradient id="glassAmber" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fff3c4"/><stop offset=".4" stop-color="#f0a92a"/><stop offset="1" stop-color="#4a2205"/>
  </linearGradient>
</defs>
"""


class Ship:
    def __init__(self, seed=3, blur=3.2, scale=5):
        self.layers = []
        self.under = []
        self.seed = seed
        self.blur = blur
        self.scale = scale
        self.outline = []

    # Structure -----------------------------------------------------------
    def plate(self, d, fill, stroke="#0b0d12", sw=1.6, filt="plate", opacity=1, outline=True):
        self.layers.append(f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round" filter="url(#{filt})" opacity="{opacity}"/>')
        if outline:
            self.outline.append(d)

    def soft(self, d, fill, stroke="#0b0d12", sw=1.2):
        self.plate(d, fill, stroke, sw, filt="soft", outline=False)

    def raw(self, svg):
        self.layers.append(svg)

    def lines(self, d, color="#000", width=1.4, opacity=0.38):
        self.layers.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round" opacity="{opacity}"/>')

    def hi(self, d, width=1.2, opacity=0.35, color="#fff"):
        self.lines(d, color, width, opacity)

    # Details -------------------------------------------------------------
    def glass(self, d, grad="glass"):
        self.layers.append(f'<path d="{d}" fill="url(#{grad})" stroke="#05070b" stroke-width="2"/>')
        self.layers.append(f'<path d="{d}" fill="none" stroke="#fff" stroke-width="1" opacity=".25" transform="translate(-1,-1)"/>')

    def light(self, x, y, r=3, color="#7ff3ff"):
        self.layers.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{color}" filter="url(#glow)"/>')
        self.layers.append(f'<circle cx="{x}" cy="{y}" r="{r * 0.45:.1f}" fill="#fff"/>')

    def lights(self, pts, r=3, color="#7ff3ff", sym=True):
        for x, y in pts:
            self.light(x, y, r, color)
            if sym and x != CX:
                self.light(2 * CX - x, y, r, color)

    def engine(self, x, y, w, length, color="#59c8ff", core="#e8fbff", sym=True):
        """Engine plume pointing down from (x, y)."""
        xs = [x] if (not sym or x == CX) else [x, 2 * CX - x]
        for ex in xs:
            self.under.append(
                f'<ellipse cx="{ex}" cy="{y + length * 0.45}" rx="{w * 0.9}" ry="{length * 0.6}" fill="{color}" opacity=".55" filter="url(#bigglow)"/>'
                f'<ellipse cx="{ex}" cy="{y + length * 0.25}" rx="{w * 0.5}" ry="{length * 0.35}" fill="{core}" opacity=".85" filter="url(#glow)"/>'
            )
            self.layers.append(f'<ellipse cx="{ex}" cy="{y}" rx="{w * 0.55}" ry="{w * 0.28}" fill="{core}" filter="url(#glow)"/>')

    def stripe(self, d, color, opacity=0.9):
        self.layers.append(f'<path d="{d}" fill="{color}" opacity="{opacity}" style="mix-blend-mode:multiply"/>')

    def paint(self, d, color, opacity=0.85):
        self.layers.append(f'<path d="{d}" fill="{color}" opacity="{opacity}"/>')

    def group(self, other, transform):
        """Place another ship inside this one, for formations."""
        self.under.append(f'<g transform="{transform}">{"".join(other.under)}</g>')
        self.layers.append(f'<g transform="{transform}">{"".join(other.layers)}</g>')
        self.outline.extend([])
        self.shadows = getattr(self, "shadows", []) + [f'<g transform="{transform}">' + "".join(f'<path d="{d}" fill="#000"/>' for d in other.outline) + "</g>"]

    # Output --------------------------------------------------------------
    def svg(self, backdrop=""):
        shadow = "".join(f'<path d="{d}" fill="#000"/>' for d in self.outline) + "".join(getattr(self, "shadows", []))
        defs = DEFS.replace("{seed}", str(self.seed)).replace("{seed2}", str(self.seed + 7)).replace("{blur}", str(self.blur)).replace("{scale}", str(self.scale))
        return (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{W}" viewBox="0 0 {W} {W}">{defs}'
            f"{backdrop}"
            f'<g opacity=".55" filter="url(#shadow)" transform="translate(10,14)">{shadow}</g>'
            f'{"".join(self.under)}'
            f'{"".join(self.layers)}</svg>'
        )
