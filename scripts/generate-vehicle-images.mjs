import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const ROOT = 'C:\\ระบบจองรถในวิทลัยการอาชีพกันตัง';
const DIR = path.join(ROOT, 'public', 'images', 'vehicles');
fs.mkdirSync(DIR, { recursive: true });

const MATTE_BODY = '#8FA0AE';
const MATTE_ROOF = '#6E7785';
const GLASS = '#B9C6D2';
const TIRE = '#21282E';
const WHEEL_R = '#4A5560';
const GRILLE = '#404954';
const ACCENT = '#C9D2DC';
const LIGHT = '#F1F4F8';

function rect(x, y, w, h, r = 0) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ry="${r}" />`;
}
function circle(cx, cy, r, fill = '#4A5560') {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" />`;
}
function svgPath(d) {
  return `<path d="${d}" />`;
}
function line(x1, y1, x2, y2, stroke, width = 3, cap = 'round') {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${cap}" />`;
}

function carSVG({ type, W = 1400, H = 900 }) {
  const cx = W * 0.5;
  const ground = H * 0.72;
  const wheelR = H * 0.105;
  const wheelY = ground - wheelR * 0.55;

  let hoodTop = ground - H * 0.34;
  let cabinTop = ground - H * 0.52;
  let roofTop = ground - H * 0.60;
  let rearTop = ground - H * 0.44;
  let frontX = cx - W * 0.42;
  let rearX = cx + W * 0.40;

  if (type === 'van') {
    hoodTop = ground - H * 0.20;
    cabinTop = ground - H * 0.42;
    roofTop = ground - H * 0.50;
    rearTop = ground - H * 0.42;
    frontX = cx - W * 0.30;
    rearX = cx + W * 0.42;
  } else if (type === 'pickup') {
    hoodTop = ground - H * 0.30;
    cabinTop = ground - H * 0.48;
    roofTop = ground - H * 0.56;
    rearTop = ground - H * 0.38;
    frontX = cx - W * 0.40;
    rearX = cx + W * 0.44;
  } else if (type === 'suv') {
    hoodTop = ground - H * 0.36;
    cabinTop = ground - H * 0.50;
    roofTop = ground - H * 0.58;
    rearTop = ground - H * 0.46;
    frontX = cx - W * 0.40;
    rearX = cx + W * 0.40;
  }

  const p = [];
  p.push(`<ellipse cx="${cx}" cy="${ground + wheelR * 0.55}" rx="${W * 0.34}" ry="${H * 0.035}" fill="#00000012" />`);
  p.push(circle(rearX - W * 0.12, wheelY, wheelR, TIRE));
  p.push(circle(rearX - W * 0.12, wheelY, wheelR * 0.42, WHEEL_R));
  p.push(circle(frontX + W * 0.10, wheelY, wheelR * 1.08, TIRE));
  p.push(circle(frontX + W * 0.10, wheelY, wheelR * 0.46, WHEEL_R));

  const bodyD = `M ${frontX} ${ground} L ${frontX} ${hoodTop} L ${frontX + W * 0.08} ${cabinTop} L ${rearX - W * 0.10} ${roofTop} L ${rearX} ${rearTop} L ${rearX} ${ground} Z`;
  p.push(`<path d="${bodyD}" fill="${MATTE_BODY}" stroke="${GRILLE}" stroke-width="3" stroke-linejoin="round" />`);
  p.push(`<path d="M ${frontX + W * 0.09} ${cabinTop + H * 0.02} L ${frontX + W * 0.16} ${roofTop + H * 0.02} L ${rearX - W * 0.13} ${roofTop + H * 0.02} L ${rearX - W * 0.06} ${cabinTop + H * 0.03} Z" fill="${GLASS}" opacity="0.85" />`);
  p.push(`<path d="M ${frontX + W * 0.16} ${roofTop + H * 0.02} L ${rearX - W * 0.13} ${roofTop + H * 0.02}" stroke="${ACCENT}" stroke-width="6" stroke-linecap="round" fill="none" opacity="0.6" />`);
  p.push(`<path d="M ${frontX + W * 0.18} ${cabinTop + H * 0.04} L ${frontX + W * 0.22} ${ground - H * 0.02} L ${rearX - W * 0.16} ${ground - H * 0.02} L ${rearX - W * 0.14} ${cabinTop + H * 0.04} Z" fill="none" stroke="#5B6672" stroke-width="2" />`);

  const noseW = type === 'van' ? W * 0.10 : W * 0.14;
  p.push(`<path d="M ${frontX} ${hoodTop} L ${frontX - noseW} ${ground - H * 0.02} L ${frontX - noseW + W * 0.06} ${ground} L ${frontX + W * 0.02} ${ground} Z" fill="${GRILLE}" />`);
  p.push(`<rect x="${frontX - noseW + W * 0.015}" y="${hoodTop + H * 0.02}" width="${noseW - W * 0.03}" height="${H * 0.05}" rx="3" fill="#333A43" />`);
  p.push(`<rect x="${frontX - noseW + W * 0.02}" y="${hoodTop + H * 0.10}" width="${noseW * 0.5}" height="${H * 0.035}" rx="2" fill="${LIGHT}" opacity="0.9" />`);
  p.push(`<path d="M ${frontX + W * 0.17} ${cabinTop + H * 0.05} L ${frontX + W * 0.24} ${cabinTop + H * 0.02} L ${frontX + W * 0.22} ${cabinTop + H * 0.09} Z" fill="${WHEEL_R}" />`);
  p.push(`<path d="M ${frontX + W * 0.12} ${ground - H * 0.06} L ${rearX - W * 0.14} ${ground - H * 0.06}" stroke="${ACCENT}" stroke-width="5" stroke-linecap="round" opacity="0.5" fill="none" />`);
  p.push(`<rect x="${rearX - W * 0.22}" y="${ground - H * 0.14}" width="${W * 0.04}" height="${H * 0.045}" rx="2" fill="#3E4852" />`);

  if (type === 'pickup') {
    p.push(`<path d="M ${rearX - W * 0.12} ${roofTop + H * 0.03} L ${rearX} ${ground - H * 0.02} L ${rearX + W * 0.04} ${ground} L ${rearX + W * 0.06} ${roofTop + H * 0.08} Z" fill="#7F8E9C" stroke="${GRILLE}" stroke-width="2" />`);
  }

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${p.join('')}</svg>`;
}

function motoSVG({ type, W = 800, H = 700 }) {
  const cx = W * 0.5;
  const ground = H * 0.78;
  const wheelR = H * 0.135;
  const wheelY = ground - wheelR * 0.5;

  const p = [];
  p.push(`<ellipse cx="${cx}" cy="${ground + wheelR * 0.5}" rx="${W * 0.30}" ry="${H * 0.03}" fill="#00000012" />`);
  p.push(circle(cx + W * 0.10, wheelY, wheelR * 1.1, TIRE));
  p.push(circle(cx + W * 0.10, wheelY, wheelR * 0.45, WHEEL_R));
  p.push(circle(cx - W * 0.12, wheelY, wheelR, TIRE));
  p.push(circle(cx - W * 0.12, wheelY, wheelR * 0.42, WHEEL_R));

  if (type === 'scooter') {
    p.push(`<path d="M ${cx + W * 0.06} ${wheelY - wheelR} L ${cx + W * 0.18} ${wheelY - wheelR * 0.6} L ${cx + W * 0.18} ${wheelY + wheelR * 0.35} L ${cx + W * 0.02} ${wheelY + wheelR * 0.35} Z" fill="${MATTE_ROOF}" stroke="${GRILLE}" stroke-width="3" />`);
    p.push(`<path d="M ${cx + W * 0.02} ${wheelY - wheelR * 0.55} Q ${cx + W * 0.10} ${wheelY - wheelR * 0.9} ${cx + W * 0.20} ${wheelY - wheelR * 0.5}" fill="none" stroke="${ACCENT}" stroke-width="5" stroke-linecap="round" opacity="0.7" />`);
    p.push(line(cx + W * 0.16, wheelY - wheelR * 0.62, cx + W * 0.30, wheelY - wheelR * 0.95, WHEEL_R, 5));
    p.push(`<rect x="${cx + W * 0.27}" y="${wheelY - wheelR * 0.99}" width="${W * 0.035}" height="${H * 0.025}" rx="1" fill="${WHEEL_R}" />`);
  } else {
    p.push(`<path d="M ${cx + W * 0.08} ${wheelY - wheelR * 0.85} L ${cx + W * 0.16} ${wheelY - wheelR * 0.3} L ${cx + W * 0.02} ${wheelY + wheelR * 0.25} Z" fill="${MATTE_ROOF}" stroke="${GRILLE}" stroke-width="3" />`);
    p.push(line(cx + W * 0.12, wheelY - wheelR * 0.88, cx + W * 0.28, wheelY - wheelR * 1.15, WHEEL_R, 5));
    p.push(circle(cx + W * 0.27, wheelY - wheelR * 1.18, H * 0.018, WHEEL_R));
  }

  if (type === 'scooter') {
    p.push(`<path d="M ${cx - W * 0.06} ${wheelY - wheelR * 0.5} L ${cx + W * 0.04} ${wheelY - wheelR * 0.62} L ${cx + W * 0.06} ${wheelY + wheelR * 0.35} L ${cx - W * 0.08} ${wheelY + wheelR * 0.35} Z" fill="${MATTE_BODY}" stroke="${GRILLE}" stroke-width="3" />`);
    p.push(`<rect x="${cx - W * 0.04}" y="${wheelY - wheelR * 0.56}" width="${W * 0.08}" height="${H * 0.03}" rx="2" fill="${ACCENT}" opacity="0.6" />`);
  } else {
    p.push(`<ellipse cx="${cx - W * 0.02}" cy="${wheelY - wheelR * 0.35}" rx="${W * 0.075}" ry="${H * 0.045}" fill="${MATTE_BODY}" stroke="${GRILLE}" stroke-width="3" />`);
  }

  p.push(`<path d="M ${cx - W * 0.18} ${wheelY - wheelR * 0.45} Q ${cx - W * 0.02} ${wheelY - wheelR * 0.65} ${cx + W * 0.14} ${wheelY - wheelR * 0.42} L ${cx + W * 0.16} ${wheelY - wheelR * 0.3} Q ${cx - W * 0.04} ${wheelY - wheelR * 0.2} ${cx - W * 0.18} ${wheelY - wheelR * 0.45} Z" fill="#3A424C" stroke="${GRILLE}" stroke-width="2" />`);
  if (type === 'underbone') {
    p.push(`<path d="M ${cx - W * 0.10} ${wheelY + wheelR * 0.35} L ${cx + W * 0.05} ${wheelY + wheelR * 0.25}" stroke="#5B6672" stroke-width="6" stroke-linecap="round" opacity="0.8" />`);
    p.push(`<path d="M ${cx - W * 0.05} ${wheelY - wheelR * 0.95} L ${cx - W * 0.05} ${wheelY - wheelR * 1.35}" stroke="${WHEEL_R}" stroke-width="6" stroke-linecap="round" />`);
    p.push(`<path d="M ${cx - W * 0.05} ${wheelY - wheelR * 1.35} Q ${cx - W * 0.22} ${wheelY - wheelR * 1.35} ${cx - W * 0.22} ${wheelY - wheelR * 1.1}" fill="none" stroke="${WHEEL_R}" stroke-width="5" stroke-linecap="round" />`);
    p.push(`<path d="M ${cx - W * 0.05} ${wheelY - wheelR * 1.35} Q ${cx + W * 0.12} ${wheelY - wheelR * 1.35} ${cx + W * 0.12} ${wheelY - wheelR * 1.1}" fill="none" stroke="${WHEEL_R}" stroke-width="5" stroke-linecap="round" />`);
    p.push(`<circle cx="${cx - W * 0.12}" cy="${wheelY}" r="${wheelR * 0.28}" fill="none" stroke="#5B6672" stroke-width="4" opacity="0.6" />`);
  } else {
    p.push(`<line x1="${cx - W * 0.08}" y1="${wheelY - wheelR * 0.35}" x2="${cx - W * 0.22}" y2="${wheelY - wheelR * 0.85}" stroke="${WHEEL_R}" stroke-width="4" stroke-linecap="round" />`);
  }

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${p.join('')}</svg>`;
}

const targets = [
  { file: 'toyota-commuter.png', svg: carSVG({ type: 'van' }) },
  { file: 'hyundai-h1.png', svg: carSVG({ type: 'van' }) },
  { file: 'toyota-revo.png', svg: carSVG({ type: 'pickup' }) },
  { file: 'toyota-fortuner.png', svg: carSVG({ type: 'suv' }) },
  { file: 'isuzu-dmax.png', svg: carSVG({ type: 'pickup' }) },
  { file: 'toyota-yaris-ativ.png', svg: carSVG({ type: 'sedan' }) },
  { file: 'honda-click-125i.png', svg: motoSVG({ type: 'scooter' }) },
  { file: 'honda-pcx-160.png', svg: motoSVG({ type: 'scooter' }) },
  { file: 'honda-wave-125i.png', svg: motoSVG({ type: 'underbone' }) },
  { file: 'honda-wave-110i.png', svg: motoSVG({ type: 'underbone' }) },
];

(async () => {
  for (const t of targets) {
    const out = path.join(DIR, t.file);
    await sharp(Buffer.from(t.svg))
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toFile(out);
    console.log('WROTE', t.file);
  }
  console.log('DONE: generated', targets.length, 'images');
})();
