import { getPatternById } from '../data/boom-data.js';

let uidCounter = 0;
function nextUid(prefix = 'u') {
  uidCounter += 1;
  return `${prefix}${uidCounter.toString(36)}`;
}

function esc(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

/**
 * Builds an SVG <pattern> for any Boom fur / egg motif using its 3 palette colors.
 */
export function motifPattern(id, motif, colors, tile = 36) {
  const [c0, c1, c2] = colors;
  let body = '';

  switch (motif) {
    case 'checker':
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        <rect width="${tile / 2}" height="${tile / 2}" fill="${c1}"/>
        <rect x="${tile / 2}" y="${tile / 2}" width="${tile / 2}" height="${tile / 2}" fill="${c1}"/>
        <rect x="${tile / 2}" width="${tile / 2}" height="${tile / 2}" fill="${c2}" opacity=".55"/>`;
      break;
    case 'stripes':
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        <rect y="${tile * 0.25}" width="${tile}" height="${tile * 0.28}" fill="${c1}"/>
        <rect y="${tile * 0.62}" width="${tile}" height="${tile * 0.14}" fill="${c2}"/>`;
      break;
    case 'diagonals':
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        <path d="M0 0 L${tile * 0.35} 0 L0 ${tile * 0.35}Z M${tile} 0 L${tile} ${tile * 0.65} L${tile * 0.65} ${tile} L0 ${tile} L0 ${tile * 0.65} L${tile * 0.65} 0Z" fill="${c1}"/>
        <path d="M${tile * 0.4} 0 L${tile * 0.52} 0 L0 ${tile * 0.52} L0 ${tile * 0.4}Z M${tile} ${tile * 0.4} L${tile} ${tile * 0.52} L${tile * 0.52} ${tile} L${tile * 0.4} ${tile}Z" fill="${c2}"/>`;
      break;
    case 'zigzag':
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        <path d="M0 ${tile * 0.25} L${tile / 2} 0 L${tile} ${tile * 0.25} L${tile} ${tile * 0.55} L${tile / 2} ${tile * 0.3} L0 ${tile * 0.55}Z
                 M0 ${tile * 0.85} L${tile / 2} ${tile * 0.6} L${tile} ${tile * 0.85} L${tile} ${tile} L0 ${tile}Z" fill="${c1}"/>
        <path d="M0 ${tile * 0.62} L${tile / 2} ${tile * 0.37} L${tile} ${tile * 0.62} L${tile} ${tile * 0.72} L${tile / 2} ${tile * 0.47} L0 ${tile * 0.72}Z" fill="${c2}"/>`;
      break;
    case 'triangles':
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        <path d="M0 0 L${tile} 0 L${tile / 2} ${tile / 2}Z" fill="${c1}"/>
        <path d="M0 ${tile} L${tile} ${tile} L${tile / 2} ${tile / 2}Z" fill="${c2}"/>
        <path d="M0 0 L0 ${tile} L${tile / 2} ${tile / 2}Z" fill="${c1}" opacity=".45"/>`;
      break;
    case 'waves':
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        <path d="M0 ${tile * 0.25} Q${tile * 0.25} ${tile * 0.05} ${tile * 0.5} ${tile * 0.25} T${tile} ${tile * 0.25} V${tile * 0.5} Q${tile * 0.75} ${tile * 0.3} ${tile * 0.5} ${tile * 0.5} T0 ${tile * 0.5}Z" fill="${c1}"/>
        <path d="M0 ${tile * 0.7} Q${tile * 0.25} ${tile * 0.5} ${tile * 0.5} ${tile * 0.7} T${tile} ${tile * 0.7} V${tile * 0.9} Q${tile * 0.75} ${tile * 0.7} ${tile * 0.5} ${tile * 0.9} T0 ${tile * 0.9}Z" fill="${c2}"/>`;
      break;
    case 'hearts': {
      const h = tile / 2;
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        <path d="M${h / 2} ${h * 0.8} C-${h * 0.2} ${h * 0.3} ${h * 0.2} -${h * 0.2} ${h / 2} ${h * 0.2} C${h * 0.8} -${h * 0.2} ${h * 1.2} ${h * 0.3} ${h / 2} ${h * 0.8}Z" fill="${c1}"/>
        <path d="M${h * 1.5} ${h * 1.8} C${h * 0.8} ${h * 1.3} ${h * 1.2} ${h * 0.8} ${h * 1.5} ${h * 1.2} C${h * 1.8} ${h * 0.8} ${h * 2.2} ${h * 1.3} ${h * 1.5} ${h * 1.8}Z" fill="${c2}"/>`;
      break;
    }
    case 'cubes': {
      const s = tile / 2;
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        <path d="M0 ${s * 0.5} L${s * 0.5} 0 L${s} ${s * 0.5} L${s * 0.5} ${s}Z" fill="${c1}"/>
        <path d="M0 ${s * 0.5} L${s * 0.5} ${s} L${s * 0.5} ${s * 2} L0 ${s * 1.5}Z" fill="${c2}"/>
        <path d="M${s} ${s * 0.5} L${s * 0.5} ${s} L${s * 0.5} ${s * 2} L${s} ${s * 1.5}Z" fill="${c1}" opacity=".6"/>`;
      break;
    }
    case 'diamonds':
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        <path d="M${tile / 2} 0 L${tile} ${tile / 2} L${tile / 2} ${tile} L0 ${tile / 2}Z" fill="${c1}"/>
        <path d="M${tile / 2} ${tile * 0.2} L${tile * 0.8} ${tile / 2} L${tile / 2} ${tile * 0.8} L${tile * 0.2} ${tile / 2}Z" fill="${c2}"/>`;
      break;
    case 'lightning':
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        <path d="M${tile * 0.55} 0 L${tile * 0.2} ${tile * 0.55} L${tile * 0.48} ${tile * 0.55} L${tile * 0.35} ${tile} L${tile * 0.8} ${tile * 0.4} L${tile * 0.52} ${tile * 0.4}Z" fill="${c1}" stroke="${c2}" stroke-width="1.5"/>`;
      break;
    case 'stars': {
      const star = (cx, cy, r, fill) => {
        let pts = '';
        for (let i = 0; i < 10; i++) {
          const ang = (Math.PI / 5) * i - Math.PI / 2;
          const rad = i % 2 === 0 ? r : r * 0.45;
          pts += `${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)} `;
        }
        return `<polygon points="${pts}" fill="${fill}"/>`;
      };
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        ${star(tile * 0.28, tile * 0.3, tile * 0.2, c1)}
        ${star(tile * 0.75, tile * 0.72, tile * 0.18, c2)}`;
      break;
    }
    case 'dots':
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        <circle cx="${tile * 0.25}" cy="${tile * 0.25}" r="${tile * 0.14}" fill="${c1}"/>
        <circle cx="${tile * 0.75}" cy="${tile * 0.75}" r="${tile * 0.14}" fill="${c2}"/>`;
      break;
    case 'peacock':
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        <path d="M0 ${tile} A${tile / 2} ${tile / 2} 0 0 1 ${tile} ${tile}Z" fill="${c1}"/>
        <path d="M${tile * 0.15} ${tile} A${tile * 0.35} ${tile * 0.35} 0 0 1 ${tile * 0.85} ${tile}Z" fill="${c2}"/>
        <ellipse cx="${tile / 2}" cy="${tile * 0.78}" rx="${tile * 0.14}" ry="${tile * 0.2}" fill="${c0}"/>
        <path d="M0 0 A${tile / 2} ${tile / 2} 0 0 0 ${tile} 0Z" fill="${c1}" opacity=".8"/>`;
      break;
    case 'houndstooth':
      body = `<rect width="${tile}" height="${tile}" fill="${c0}"/>
        <path d="M0 0 H${tile * 0.5} V${tile * 0.25} H${tile * 0.75} V${tile * 0.5} H${tile * 0.5} V${tile * 0.75} H${tile * 0.25} V${tile * 0.5} H0Z
                 M${tile * 0.5} ${tile * 0.5} H${tile} V${tile * 0.75} H${tile * 0.75} V${tile} H${tile * 0.5}Z" fill="${c1}"/>`;
      break;
    case 'crystal':
      return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c2}"/><stop offset="45%" stop-color="${c0}"/><stop offset="100%" stop-color="${c1}"/>
      </linearGradient>`;
    case 'rainbow':
      return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f472b6"/><stop offset="25%" stop-color="#fb923c"/>
        <stop offset="50%" stop-color="#fde047"/><stop offset="75%" stop-color="#4ade80"/><stop offset="100%" stop-color="#38bdf8"/>
      </linearGradient>`;
    default:
      return `<radialGradient id="${id}" cx=".35" cy=".3" r=".8">
        <stop offset="0%" stop-color="${c2}"/><stop offset="60%" stop-color="${c0}"/><stop offset="100%" stop-color="${c1}"/>
      </radialGradient>`;
  }

  return `<pattern id="${id}" width="${tile}" height="${tile}" patternUnits="userSpaceOnUse">${body}</pattern>`;
}

/** Generates a fluffy scalloped closed path around an ellipse. */
function fluffyEllipsePath(cx, cy, rx, ry, tufts = 36, jag = 0.045) {
  const pts = [];
  for (let i = 0; i < tufts; i++) {
    const a = (i / tufts) * Math.PI * 2;
    const wobble = i % 2 === 0 ? 1 + jag : 1 - jag * 0.6;
    pts.push([cx + Math.cos(a) * rx * wobble, cy + Math.sin(a) * ry * wobble]);
  }
  let d = `M${((pts[0][0] + pts[tufts - 1][0]) / 2).toFixed(1)} ${((pts[0][1] + pts[tufts - 1][1]) / 2).toFixed(1)}`;
  for (let i = 0; i < tufts; i++) {
    const p = pts[i];
    const n = pts[(i + 1) % tufts];
    d += ` Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${((p[0] + n[0]) / 2).toFixed(1)} ${((p[1] + n[1]) / 2).toFixed(1)}`;
  }
  return d + 'Z';
}

function lcdEye(cx, cy, r, mood, side) {
  const clipId = `eyeclip-${side}-${cx}-${cy}-${r}`;
  if (mood === 'sleep') {
    return `<path d="M${cx - r} ${cy} Q${cx} ${cy + r * 0.85} ${cx + r} ${cy}" fill="none" stroke="#120a24" stroke-width="6" stroke-linecap="round"/>`;
  }

  let iris = '';
  if (mood === 'love') {
    iris = `<path d="M${cx} ${cy + r * 0.55} C${cx - r * 1.1} ${cy - r * 0.1} ${cx - r * 0.55} ${cy - r * 0.95} ${cx} ${cy - r * 0.35} C${cx + r * 0.55} ${cy - r * 0.95} ${cx + r * 1.1} ${cy - r * 0.1} ${cx} ${cy + r * 0.55}Z" fill="#ff2e93" stroke="#120a24" stroke-width="2"/>`;
  } else if (mood === 'dizzy') {
    iris = `<path d="M${cx - r * 0.5} ${cy - r * 0.5} L${cx + r * 0.5} ${cy + r * 0.5} M${cx + r * 0.5} ${cy - r * 0.5} L${cx - r * 0.5} ${cy + r * 0.5}" stroke="#4c1d95" stroke-width="6" stroke-linecap="round"/>`;
  } else if (mood === 'happy') {
    return `<path d="M${cx - r} ${cy + r * 0.25} Q${cx} ${cy - r * 0.95} ${cx + r} ${cy + r * 0.25}" fill="none" stroke="#120a24" stroke-width="6" stroke-linecap="round"/>`;
  } else {
    const irisColor = mood === 'angry' ? '#ef4444' : mood === 'sick' ? '#65a30d' : '#4338ca';
    const shiftX = mood === 'eat' ? 0 : side === 'L' ? -1.5 : 1.5;
    // Pixelated LCD iris built from concentric blocky rings
    iris = `
      <g transform="translate(${shiftX} 0)" shape-rendering="crispEdges">
        <rect x="${cx - r * 0.62}" y="${cy - r * 0.45}" width="${r * 1.24}" height="${r * 0.9}" fill="${irisColor}" opacity=".35"/>
        <rect x="${cx - r * 0.45}" y="${cy - r * 0.62}" width="${r * 0.9}" height="${r * 1.24}" fill="${irisColor}" opacity=".35"/>
        <rect x="${cx - r * 0.45}" y="${cy - r * 0.45}" width="${r * 0.9}" height="${r * 0.9}" fill="${irisColor}"/>
        <rect x="${cx - r * 0.28}" y="${cy - r * 0.32}" width="${r * 0.56}" height="${r * 0.64}" fill="#120a24"/>
        <rect x="${cx - r * 0.34}" y="${cy - r * 0.36}" width="${r * 0.26}" height="${r * 0.26}" fill="#ffffff"/>
        <rect x="${cx + r * 0.1}" y="${cy + r * 0.12}" width="${r * 0.16}" height="${r * 0.16}" fill="#a5f3fc"/>
        <rect x="${cx - r * 0.55}" y="${cy + r * 0.2}" width="${r * 0.12}" height="${r * 0.2}" fill="#818cf8"/>
      </g>`;
  }

  let lidPath = '';
  let lidFill = '#fde047';
  if (mood === 'angry') {
    lidPath =
      side === 'L'
        ? `M${cx - r * 1.1} ${cy - r * 1.1} L${cx + r * 1.1} ${cy - r * 0.25} L${cx + r * 1.1} ${cy - r * 1.3}Z`
        : `M${cx + r * 1.1} ${cy - r * 1.1} L${cx - r * 1.1} ${cy - r * 0.25} L${cx - r * 1.1} ${cy - r * 1.3}Z`;
    lidFill = '#fb923c';
  } else if (mood === 'sick' || mood === 'tired') {
    lidPath = `M${cx - r * 1.1} ${cy - r * 1.2} H${cx + r * 1.1} V${cy - r * 0.05} Q${cx} ${cy - r * 0.35} ${cx - r * 1.1} ${cy - r * 0.05}Z`;
    lidFill = '#a3e635';
  } else {
    lidPath = `M${cx - r * 1.1} ${cy - r * 1.2} H${cx + r * 1.1} V${cy - r * 0.42} Q${cx} ${cy - r * 0.7} ${cx - r * 1.1} ${cy - r * 0.42}Z`;
  }

  return `
    <clipPath id="${clipId}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#f8fafc"/>
    <g clip-path="url(#${clipId})">
      ${iris}
      <path class="lcd-blink-lid" d="${lidPath}" fill="${lidFill}"/>
    </g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#120a24" stroke-width="4.5"/>`;
}

/**
 * Renders an original procedural Furby Boom / Furbling SVG with LCD-style eyes.
 */
export function furbySvg({
  patternId = 3,
  mood = 'idle',
  size = 220,
  furbling = false,
  hat = null,
  className = '',
} = {}) {
  const uid = nextUid('fb');
  const pattern = getPatternById(patternId);
  const [c0, c1, c2] = pattern.colors;
  const faceColor = pattern.crystal ? '#bae6fd' : c2 === '#111827' ? '#22d3ee' : c0;
  const earOuter = pattern.crystal ? c1 : c1 === '#111827' ? '#1f2937' : c1;

  const cx = 130;
  const cy = furbling ? 158 : 152;
  const rx = furbling ? 86 : 94;
  const ry = furbling ? 78 : 92;
  const bodyD = fluffyEllipsePath(cx, cy, rx, ry, 40, 0.05);
  const eyeR = furbling ? 27 : 25;
  const eyeY = furbling ? 146 : 142;
  const eyeLX = furbling ? 103 : 102;
  const eyeRX = furbling ? 157 : 158;

  const mouthOpen = ['eat', 'happy', 'singing', 'love', 'sick'].includes(mood);

  return `
  <svg class="furby-svg mood-${esc(mood)} ${furbling ? 'is-furbling' : ''} ${esc(className)}"
       viewBox="0 0 260 270" width="${size}" height="${Math.round((size * 270) / 260)}"
       role="img" aria-label="Furby ${esc(pattern.en)}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      ${motifPattern(`${uid}-fur`, pattern.motif, pattern.colors, 38)}
      <radialGradient id="${uid}-shade" cx=".35" cy=".25" r=".8">
        <stop offset="0%" stop-color="#ffffff" stop-opacity=".38"/>
        <stop offset="55%" stop-color="#ffffff" stop-opacity="0"/>
        <stop offset="100%" stop-color="#090418" stop-opacity=".48"/>
      </radialGradient>
      <linearGradient id="${uid}-plume" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stop-color="${c1}"/><stop offset="55%" stop-color="#f9a8d4"/><stop offset="100%" stop-color="#e0f2fe"/>
      </linearGradient>
      <linearGradient id="${uid}-beak" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#ea580c"/>
      </linearGradient>
      <clipPath id="${uid}-bodyclip"><path d="${bodyD}"/></clipPath>
    </defs>

    <!-- Feet -->
    <g class="furby-feet" fill="#f97316" stroke="#120a24" stroke-width="4" stroke-linejoin="round">
      <path d="M72 ${cy + ry - 8} C60 ${cy + ry + 14} 58 ${cy + ry + 20} 72 ${cy + ry + 20} L106 ${cy + ry + 18} C112 ${cy + ry + 6} 100 ${cy + ry - 6} 90 ${cy + ry - 8}Z"/>
      <path d="M188 ${cy + ry - 8} C200 ${cy + ry + 14} 202 ${cy + ry + 20} 188 ${cy + ry + 20} L154 ${cy + ry + 18} C148 ${cy + ry + 6} 160 ${cy + ry - 6} 170 ${cy + ry - 8}Z"/>
      <path d="M78 ${cy + ry + 8} L76 ${cy + ry + 18} M91 ${cy + ry + 8} L91 ${cy + ry + 18} M182 ${cy + ry + 8} L184 ${cy + ry + 18} M169 ${cy + ry + 8} L169 ${cy + ry + 18}" stroke-width="3"/>
    </g>

    <!-- Ears -->
    <g class="furby-ears" stroke="#120a24" stroke-width="5" stroke-linejoin="round">
      <g class="ear-left">
        <path d="M68 108 C34 96 12 62 18 34 C48 42 78 66 92 98Z" fill="${earOuter}"/>
        <path d="M66 96 C44 84 30 62 28 48 L44 60 L48 54 L66 76Z" fill="#111827" stroke-width="2"/>
      </g>
      <g class="ear-right">
        <path d="M192 108 C226 96 248 62 242 34 C212 42 182 66 168 98Z" fill="${earOuter}"/>
        <path d="M194 96 C216 84 230 62 232 48 L216 60 L212 54 L194 76Z" fill="#111827" stroke-width="2"/>
      </g>
    </g>

    <!-- Fluffy body -->
    <g class="furby-body">
      <path d="${bodyD}" fill="url(#${uid}-fur)" stroke="#120a24" stroke-width="5" stroke-linejoin="round"/>
      <g clip-path="url(#${uid}-bodyclip)">
        <rect x="20" y="40" width="220" height="220" fill="url(#${uid}-shade)"/>
      </g>
    </g>

    <!-- Head plume -->
    <path class="furby-plume" d="M126 74 C118 44 128 18 146 8 C148 32 144 56 134 76Z"
          fill="url(#${uid}-plume)" stroke="#120a24" stroke-width="3.5"/>

    ${hat === 'donut' ? `<g transform="translate(98 40) rotate(-12)"><ellipse cx="32" cy="16" rx="32" ry="15" fill="#d97706" stroke="#120a24" stroke-width="4"/><ellipse cx="32" cy="13" rx="30" ry="13" fill="#f472b6"/><ellipse cx="32" cy="14" rx="10" ry="5" fill="#7c2d12" stroke="#120a24" stroke-width="3"/><path d="M12 10 l5 2 M24 6 l4 3 M42 7 l-4 3 M50 14 l-5 1" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/></g>` : ''}

    <!-- Face mask -->
    <path d="M130 ${eyeY - eyeR - 12}
             C96 ${eyeY - eyeR - 18} 74 ${eyeY - 6} 76 ${eyeY + 16}
             C78 ${eyeY + 36} 102 ${eyeY + 40} 130 ${eyeY + 32}
             C158 ${eyeY + 40} 182 ${eyeY + 36} 184 ${eyeY + 16}
             C186 ${eyeY - 6} 164 ${eyeY - eyeR - 18} 130 ${eyeY - eyeR - 12}Z"
          fill="${faceColor}" stroke="#120a24" stroke-width="4.5"/>

    <!-- LCD eyes -->
    <g class="furby-eyes">
      ${lcdEye(eyeLX, eyeY, eyeR, mood, 'L')}
      ${lcdEye(eyeRX, eyeY, eyeR, mood, 'R')}
    </g>

    <!-- Beak -->
    <g class="furby-beak" stroke="#120a24" stroke-width="3.5" stroke-linejoin="round">
      ${
        mouthOpen
          ? `<ellipse class="beak-mouth" cx="130" cy="${eyeY + 38}" rx="15" ry="13" fill="#3b0764"/>
             <path class="beak-tongue" d="M119 ${eyeY + 44} Q130 ${eyeY + 36} 141 ${eyeY + 44} Q130 ${eyeY + 50} 119 ${eyeY + 44}Z" fill="#fb7185" stroke-width="2"/>`
          : ''
      }
      <path class="beak-upper" d="M113 ${eyeY + 30} Q130 ${eyeY + 20} 147 ${eyeY + 30} Q138 ${eyeY + 40} 130 ${eyeY + 38} Q122 ${eyeY + 40} 113 ${eyeY + 30}Z" fill="url(#${uid}-beak)"/>
      <path class="beak-lower" d="M118 ${eyeY + (mouthOpen ? 49 : 38)} Q130 ${eyeY + (mouthOpen ? 56 : 44)} 142 ${eyeY + (mouthOpen ? 49 : 38)} Q130 ${eyeY + (mouthOpen ? 46 : 36)} 118 ${eyeY + (mouthOpen ? 49 : 38)}Z" fill="#ea580c"/>
    </g>

    ${mood === 'sleep' ? `<g class="sleep-z" font-family="Nunito, sans-serif" font-weight="800" fill="#e0f2fe" stroke="#120a24" stroke-width="1"><text x="188" y="104" font-size="22">z</text><text x="204" y="84" font-size="28">Z</text></g>` : ''}
    ${mood === 'singing' ? `<g class="music-notes" fill="#fde047" stroke="#120a24" stroke-width="2"><path d="M196 104 V82 L212 78 V100"/><circle cx="192" cy="105" r="5"/><circle cx="208" cy="101" r="5"/></g>` : ''}
  </svg>`;
}

/** Patterned virtual Furbling egg. */
export function eggSvg({ colors = ['#22d3ee', '#f8fafc', '#ec4899'], motif = 'dots', size = 96, crack = 0, golden = false } = {}) {
  const uid = nextUid('egg');
  const eggD = 'M50 6 C74 6 90 38 90 66 C90 88 72 98 50 98 C28 98 10 88 10 66 C10 38 26 6 50 6Z';
  return `
  <svg class="egg-svg ${golden ? 'is-golden' : ''}" viewBox="0 0 100 104" width="${size}" height="${Math.round(size * 1.04)}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      ${motifPattern(`${uid}-pat`, motif, colors, 22)}
      <radialGradient id="${uid}-gloss" cx=".32" cy=".24" r=".7">
        <stop offset="0%" stop-color="#ffffff" stop-opacity=".65"/>
        <stop offset="40%" stop-color="#ffffff" stop-opacity=".08"/>
        <stop offset="100%" stop-color="#000000" stop-opacity=".3"/>
      </radialGradient>
      <clipPath id="${uid}-clip"><path d="${eggD}"/></clipPath>
    </defs>
    <path d="${eggD}" fill="url(#${uid}-pat)" stroke="#120a24" stroke-width="4"/>
    <g clip-path="url(#${uid}-clip)"><rect width="100" height="104" fill="url(#${uid}-gloss)"/></g>
    <ellipse cx="35" cy="30" rx="8" ry="14" transform="rotate(20 35 30)" fill="#ffffff" opacity=".35"/>
    ${
      crack > 0
        ? `<path d="M12 62 L28 54 L38 66 L52 52 L64 64 L76 54 L89 60" fill="none" stroke="#120a24" stroke-width="${crack > 1 ? 5 : 3}" stroke-linejoin="round"/>`
        : ''
    }
  </svg>`;
}

/** Original-style FURBY BOOM! title logo in vector art. */
export function logoSvg(size = 300) {
  return `
  <svg class="boom-logo" viewBox="0 0 360 250" width="${size}" height="${Math.round((size * 250) / 360)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="FURBY BOOM!">
    <defs>
      <linearGradient id="lg-furby" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#f97316"/>
      </linearGradient>
      <linearGradient id="lg-boom" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#a5f3fc"/><stop offset="45%" stop-color="#22d3ee"/><stop offset="100%" stop-color="#0891b2"/>
      </linearGradient>
      <filter id="lg-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="6" stdDeviation="0" flood-color="#0b0714" flood-opacity="1"/>
      </filter>
    </defs>
    <g filter="url(#lg-shadow)">
      <!-- Ears behind logo -->
      <path d="M78 84 C40 64 26 26 34 8 C68 18 92 44 104 74Z" fill="#ec4899" stroke="#0b0714" stroke-width="6"/>
      <path d="M282 84 C320 64 334 26 326 8 C292 18 268 44 256 74Z" fill="#ec4899" stroke="#0b0714" stroke-width="6"/>
      <!-- FURBY arch -->
      <text x="180" y="88" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="64"
            letter-spacing="3" fill="url(#lg-furby)" stroke="#0b0714" stroke-width="12" paint-order="stroke fill" transform="rotate(-4 180 70)">FURBY</text>
      <text x="180" y="88" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="64"
            letter-spacing="3" fill="none" stroke="#ffffff" stroke-width="2" opacity=".6" transform="rotate(-4 180 70)">FURBY</text>
      <!-- BOOM! -->
      <text x="174" y="190" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="106"
            letter-spacing="-2" fill="url(#lg-boom)" stroke="#ffffff" stroke-width="18" paint-order="stroke fill" transform="rotate(-3 180 160)">BOOM!</text>
      <text x="174" y="190" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="106"
            letter-spacing="-2" fill="url(#lg-boom)" stroke="#0b0714" stroke-width="9" paint-order="stroke fill" transform="rotate(-3 180 160)">BOOM!</text>
      <!-- Sparkles -->
      <path d="M36 150 L44 166 L60 174 L44 182 L36 198 L28 182 L12 174 L28 166Z" fill="#fde047" stroke="#0b0714" stroke-width="4"/>
      <path d="M324 134 L330 146 L342 152 L330 158 L324 170 L318 158 L306 152 L318 146Z" fill="#f472b6" stroke="#0b0714" stroke-width="4"/>
    </g>
  </svg>`;
}

/** Thick-outlined cartoon UI icons matching the 2013 HUD style. */
const ICONS = {
  shower: `<path d="M22 54 V20 C22 10 34 8 44 12" fill="none" stroke="#120a24" stroke-width="7" stroke-linecap="round"/>
    <path d="M22 54 V20 C22 10 34 8 44 12" fill="none" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
    <path d="M34 14 Q48 4 60 16 L56 24 Q46 18 36 22Z" fill="#e2e8f0" stroke="#120a24" stroke-width="3.5"/>
    <path d="M38 30 l-2 7 M46 30 v8 M54 30 l2 7 M42 44 v5 M50 44 v5" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>`,
  pantry: `<path d="M22 42 C12 30 20 14 36 14 C50 14 56 26 46 38 L34 48" fill="#f59e0b" stroke="#120a24" stroke-width="3.5"/>
    <path d="M34 48 L22 58 C18 54 14 58 18 62 C22 66 28 62 26 58 L38 46" fill="#f8fafc" stroke="#120a24" stroke-width="3.5"/>
    <path d="M26 24 Q32 20 38 23" fill="none" stroke="#fde68a" stroke-width="3" stroke-linecap="round"/>`,
  toilet: `<rect x="18" y="14" width="22" height="24" rx="4" fill="#e2e8f0" stroke="#120a24" stroke-width="3.5"/>
    <path d="M18 32 H48 C52 44 44 54 32 54 H24 L26 40 H18Z" fill="#f8fafc" stroke="#120a24" stroke-width="3.5"/>
    <ellipse cx="35" cy="36" rx="10" ry="4" fill="#38bdf8" stroke="#120a24" stroke-width="2.5"/>
    <rect x="46" y="12" width="10" height="16" rx="3" fill="#f8fafc" stroke="#120a24" stroke-width="3"/>`,
  sickbay: `<rect x="14" y="18" width="36" height="32" rx="7" fill="#fb7185" stroke="#120a24" stroke-width="3.5"/>
    <path d="M25 18 V13 H39 V18" fill="none" stroke="#120a24" stroke-width="3.5"/>
    <path d="M32 25 V43 M23 34 H41" stroke="#ffffff" stroke-width="7" stroke-linecap="round"/>
    <path d="M32 25 V43 M23 34 H41" stroke="#120a24" stroke-width="2" stroke-linecap="round"/>`,
  play: `<path d="M12 26 C16 16 48 16 52 26 L56 44 C57 52 48 54 44 46 L40 40 H24 L20 46 C16 54 7 52 8 44Z" fill="#4ade80" stroke="#120a24" stroke-width="3.5"/>
    <path d="M18 28 V36 M14 32 H22" stroke="#120a24" stroke-width="3" stroke-linecap="round"/>
    <circle cx="42" cy="29" r="2.8" fill="#fde047" stroke="#120a24" stroke-width="1.5"/>
    <circle cx="47" cy="35" r="2.8" fill="#f472b6" stroke="#120a24" stroke-width="1.5"/>`,
  soap: `<rect x="10" y="20" width="44" height="28" rx="12" fill="#f9a8d4" stroke="#120a24" stroke-width="3.5"/>
    <rect x="17" y="25" width="30" height="18" rx="8" fill="none" stroke="#fbcfe8" stroke-width="2.5"/>
    <circle cx="44" cy="14" r="5" fill="#e0f2fe" stroke="#120a24" stroke-width="2.5"/>
    <circle cx="53" cy="18" r="3.5" fill="#e0f2fe" stroke="#120a24" stroke-width="2"/>`,
  juice: `<path d="M18 20 H48 L44 54 H22Z" fill="#67e8f9" stroke="#120a24" stroke-width="3.5"/>
    <path d="M20 32 H46 L44 54 H22Z" fill="#fde047"/>
    <path d="M18 20 H48 L44 54 H22Z" fill="none" stroke="#120a24" stroke-width="3.5"/>
    <path d="M34 34 L42 8 H50" fill="none" stroke="#120a24" stroke-width="5" stroke-linecap="round"/>
    <path d="M34 34 L42 8 H50" fill="none" stroke="#f8fafc" stroke-width="2" stroke-linecap="round"/>
    <circle cx="30" cy="41" r="2.5" fill="#fb923c"/><circle cx="37" cy="46" r="2" fill="#fb923c"/>`,
  city: `<rect x="8" y="26" width="14" height="28" fill="#38bdf8" stroke="#120a24" stroke-width="3"/>
    <rect x="24" y="12" width="16" height="42" fill="#67e8f9" stroke="#120a24" stroke-width="3"/>
    <rect x="42" y="22" width="12" height="32" fill="#38bdf8" stroke="#120a24" stroke-width="3"/>
    <path d="M32 12 V5" stroke="#120a24" stroke-width="3"/>
    <path d="M28 20 h3 M34 20 h2 M28 27 h3 M34 27 h2 M28 34 h3 M34 34 h2 M12 33 h6 M12 40 h6 M45 29 h6 M45 36 h6" stroke="#ffffff" stroke-width="2.5"/>`,
  egg: `<path d="M32 8 C44 8 52 24 52 38 C52 50 43 56 32 56 C21 56 12 50 12 38 C12 24 20 8 32 8Z" fill="#5eead4" stroke="#120a24" stroke-width="3.5"/>
    <circle cx="25" cy="24" r="5" fill="#f8fafc" stroke="#120a24" stroke-width="2"/>
    <circle cx="39" cy="38" r="6" fill="#f8fafc" stroke="#120a24" stroke-width="2"/>`,
  nest: `<ellipse cx="32" cy="42" rx="22" ry="12" fill="#c084fc" stroke="#120a24" stroke-width="3.5"/>
    <path d="M12 40 C10 20 22 12 32 20 C42 12 54 20 52 40" fill="#f8fafc" stroke="#120a24" stroke-width="3.5"/>
    <ellipse cx="32" cy="40" rx="12" ry="6" fill="#a855f7"/>`,
  scan: `<rect x="10" y="10" width="44" height="44" rx="9" fill="#fb923c" stroke="#120a24" stroke-width="3.5"/>
    <path d="M18 24 V18 H24 M40 18 H46 V24 M46 40 V46 H40 M24 46 H18 V40" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="32" cy="32" r="6" fill="none" stroke="#120a24" stroke-width="3"/>
    <path d="M32 32 L42 22" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>`,
  translator: `<path d="M10 14 H54 V42 H30 L18 52 V42 H10Z" fill="#c084fc" stroke="#120a24" stroke-width="3.5" stroke-linejoin="round"/>
    <text x="32" y="33" text-anchor="middle" font-family="Amatic SC, sans-serif" font-weight="700" font-size="20" fill="#ffffff" stroke="#120a24" stroke-width="1.2" paint-order="stroke fill">AH!</text>`,
  lab: `<path d="M24 10 H40 M28 10 V26 L14 48 C12 53 16 56 20 56 H44 C48 56 52 53 50 48 L36 26 V10" fill="#a5f3fc" stroke="#120a24" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M21 40 H43 L49 50 C50 53 47 54 44 54 H20 C17 54 14 53 15 50Z" fill="#a3e635"/>
    <circle cx="30" cy="46" r="2" fill="#ffffff"/><circle cx="36" cy="50" r="1.8" fill="#ffffff"/>`,
  escalator: `<path d="M8 52 H20 L44 12 H56 V20 H48 L24 60 H8Z" fill="#e0f2fe" stroke="#120a24" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M20 48 L40 18" stroke="#38bdf8" stroke-width="6" stroke-dasharray="4 3"/>`,
  blimp: `<ellipse cx="32" cy="24" rx="24" ry="13" fill="#fde047" stroke="#120a24" stroke-width="3.5"/>
    <path d="M50 18 L60 10 V30 L50 28Z" fill="#fb923c" stroke="#120a24" stroke-width="3"/>
    <rect x="24" y="36" width="14" height="7" rx="2" fill="#f97316" stroke="#120a24" stroke-width="3"/>
    <path d="M16 22 Q32 30 48 22" fill="none" stroke="#f59e0b" stroke-width="3"/>`,
  gift: `<rect x="12" y="24" width="40" height="30" rx="4" fill="#f472b6" stroke="#120a24" stroke-width="3.5"/>
    <rect x="9" y="17" width="46" height="10" rx="3" fill="#f9a8d4" stroke="#120a24" stroke-width="3.5"/>
    <path d="M28 17 V54 M36 17 V54" stroke="#fde047" stroke-width="5"/>
    <path d="M32 17 C20 16 18 4 26 6 C30 7 32 17 32 17 C32 17 34 7 38 6 C46 4 44 16 32 17Z" fill="#fde047" stroke="#120a24" stroke-width="3"/>`,
  mic: `<rect x="24" y="8" width="16" height="28" rx="8" fill="#f8fafc" stroke="#120a24" stroke-width="3.5"/>
    <path d="M16 28 C16 44 48 44 48 28 M32 44 V54 M24 54 H40" fill="none" stroke="#120a24" stroke-width="3.5" stroke-linecap="round"/>`,
};

export function iconSvg(name, size = 44) {
  const body = ICONS[name] || ICONS.egg;
  return `<svg class="hud-icon icon-${esc(name)}" viewBox="0 0 64 64" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
}

/** Yellow 5-point star used around the name wheels. */
export function starSvg(size = 34) {
  return `<svg viewBox="0 0 40 40" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <polygon points="20,2 25.5,13.5 38,15.2 29,24 31.2,36.5 20,30.5 8.8,36.5 11,24 2,15.2 14.5,13.5"
      fill="#fde047" stroke="#120a24" stroke-width="2.8" stroke-linejoin="round"/>
  </svg>`;
}

/** Double escalator with city star — original nursery / Boom room centerpiece. */
export function escalatorSvg(width = 190) {
  const height = Math.round((width * 150) / 200);
  return `<svg viewBox="0 0 200 150" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <polygon id="esc-star-shape" points="155,4 165,22 186,26 170,41 174,62 155,51 136,62 140,41 124,26 145,22"/>
    </defs>
    <use href="#esc-star-shape" fill="#f8fafc" stroke="#f8fafc" stroke-width="8" stroke-linejoin="round"/>
    <use href="#esc-star-shape" fill="#120a24" stroke="#120a24" stroke-width="2.5" stroke-linejoin="round"/>
    <g fill="#38bdf8" stroke="#f8fafc" stroke-width="1.6">
      <rect x="144" y="28" width="9" height="22"/><rect x="153" y="20" width="10" height="30"/><rect x="163" y="32" width="8" height="18"/>
      <path d="M148 28 v-6 l3 3 l3 -3 v6 M156 20 v-7 l3 4 l3 -4 v7" fill="none"/>
    </g>
    <!-- Down belt (black) -->
    <path d="M92 124 C84 138 68 136 72 120 L124 46 C136 30 154 38 148 56 L100 126Z" fill="#f8fafc" stroke="#120a24" stroke-width="3.5"/>
    <path d="M94 122 C90 130 80 129 83 119 L130 51 C138 40 147 44 142 56 L98 123Z" fill="#0b0718"/>
    <path d="M128 56 l12 4 M121 65 l12 4 M114 74 l12 4 M107 83 l12 4 M100 92 l12 4 M93 101 l12 4 M86 110 l11 4" stroke="#334155" stroke-width="2.2"/>
    <!-- Up belt (cyan steps) -->
    <path d="M18 122 C10 132 18 144 30 136 L112 64 C124 52 112 40 100 48Z" fill="#f8fafc" stroke="#120a24" stroke-width="3.5"/>
    <path d="M26 124 C22 129 26 134 32 130 L108 62 C114 56 108 50 102 54Z" fill="#7dd3fc"/>
    <path d="M35 118 l5 7 M46 110 l5 7 M57 102 l5 7 M68 94 l5 7 M79 86 l5 7 M90 78 l5 7 M99 69 l5 7" stroke="#120a24" stroke-width="2.4"/>
    <!-- Glass panel -->
    <path d="M40 122 L118 52 L134 50 L56 124Z" fill="#e0f2fe" fill-opacity=".35" stroke="#120a24" stroke-width="1.6"/>
  </svg>`;
}

/** Olive star-pattern Spa couch from the original nursery. */
export function spaCouchSvg(width = 92) {
  const height = Math.round((width * 86) / 100);
  return `<svg viewBox="0 0 100 86" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M14 24 L78 10 L92 20 L90 54 L26 70 L12 60Z" fill="#a3b829" stroke="#120a24" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M14 24 L78 10 L88 16 L24 32Z" fill="#c9dd44" stroke="#120a24" stroke-width="3"/>
    <path d="M12 22 L22 20 L24 64 L14 62Z M78 10 L90 6 L92 48 L84 52Z" fill="#b8cc36" stroke="#120a24" stroke-width="3"/>
    <path d="M24 32 L84 18 L84 30 L26 44Z" fill="#6b7d14" stroke="#120a24" stroke-width="2.5"/>
    <g fill="#d9ec6a">
      <polygon points="38,52 40,55 44,55 41,58 42,62 38,60 34,62 35,58 32,55 36,55"/>
      <polygon points="56,47 58,50 62,50 59,53 60,57 56,55 52,57 53,53 50,50 54,50"/>
      <polygon points="74,42 76,45 80,45 77,48 78,52 74,50 70,52 71,48 68,45 72,45"/>
    </g>
    <path d="M20 66 v6 M84 52 v6" stroke="#120a24" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}

/** Golden Furby City zeppelin. */
export function blimpSvg(width = 190) {
  const height = Math.round((width * 86) / 200);
  return `<svg viewBox="0 0 200 86" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="blimp-gold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fffbeb"/><stop offset="30%" stop-color="#facc15"/>
        <stop offset="65%" stop-color="#d97706"/><stop offset="100%" stop-color="#92400e"/>
      </linearGradient>
    </defs>
    <path d="M152 24 L178 6 L182 38 L156 38Z" fill="#f59e0b" stroke="#120a24" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M152 34 L172 58 L148 52Z" fill="#fb923c" stroke="#120a24" stroke-width="3"/>
    <ellipse cx="94" cy="34" rx="76" ry="27" fill="url(#blimp-gold)" stroke="#120a24" stroke-width="4"/>
    <path d="M30 28 Q94 44 158 28 M34 42 Q94 24 154 42" fill="none" stroke="#b45309" stroke-width="3" opacity=".7"/>
    <ellipse cx="94" cy="34" rx="16" ry="24" fill="#fde047" fill-opacity=".35" stroke="#b45309" stroke-width="2.5"/>
    <path d="M18 34 H6 M10 26 L2 42 M10 42 L2 26" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
    <path d="M74 58 H114 L108 72 H80Z" fill="#b45309" stroke="#120a24" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="86" cy="64" r="3" fill="#fef08a"/><circle cx="94" cy="64" r="3" fill="#fef08a"/><circle cx="102" cy="64" r="3" fill="#fef08a"/>
  </svg>`;
}
