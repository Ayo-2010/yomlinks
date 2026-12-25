// Generates the local SVG product / category / brand artwork used by the seed catalogue.
// Run with: node scripts/generate-images.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const OUT = resolve(process.cwd(), 'public/images')
for (const dir of ['products', 'categories', 'brands']) mkdirSync(resolve(OUT, dir), { recursive: true })

const grid = (x, y, cols, rows, w, h, gap, fill, opacity = 1) => {
  let s = ''
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      s += `<rect x="${x + c * (w + gap)}" y="${y + r * (h + gap)}" width="${w}" height="${h}" rx="${Math.min(3, h / 2)}" fill="${fill}" opacity="${opacity}"/>`
    }
  }
  return s
}

const shadow = (cx = 400, cy = 596, rx = 250, ry = 22, op = 0.16) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#0b1220" opacity="${op}" filter="url(#blur16)"/>`

const screenUI = (x, y, w, h, accent = '#ffffff', variant = 'default') => {
  let ui = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="url(#gScreen)"/>`
  if (variant === 'gaming') ui = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="url(#gGaming)"/>`
  ui += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#0b1220" opacity=".14"/>`
  const px = x + w * 0.1
  const py = y + h * 0.16
  ui += `<rect x="${px}" y="${py}" width="${w * 0.34}" height="9" rx="4.5" fill="${accent}" opacity=".95"/>`
  ui += `<rect x="${px}" y="${py + 20}" width="${w * 0.22}" height="7" rx="3.5" fill="${accent}" opacity=".55"/>`
  const cardW = (w * 0.8 - 24) / 3
  for (let i = 0; i < 3; i++) {
    const cx = x + w * 0.1 + i * (cardW + 12)
    ui += `<rect x="${cx}" y="${y + h * 0.46}" width="${cardW}" height="${h * 0.36}" rx="8" fill="${accent}" opacity="${i === 0 ? 0.95 : 0.22}"/>`
  }
  ui += `<circle cx="${x + w * 0.86}" cy="${y + h * 0.24}" r="${h * 0.11}" fill="${accent}" opacity=".28"/>`
  return ui
}

const drawings = {
  laptop(o = {}) {
    const frame = o.dark ? '#0b1220' : '#1e293b'
    const base = o.dark ? 'url(#gMetalDark)' : 'url(#gMetal)'
    const key = o.dark ? '#3b4a63' : '#94a3b8'
    return `
      ${shadow(400, 588, 270, 20)}
      <rect x="172" y="140" width="456" height="316" rx="24" fill="${frame}"/>
      <rect x="186" y="154" width="428" height="280" rx="12" fill="#0b1220"/>
      ${screenUI(194, 162, 412, 264, '#ffffff', o.gaming ? 'gaming' : 'default')}
      <circle cx="400" cy="148" r="3.2" fill="#475569"/>
      <path d="M128 456 H672 L706 500 Q714 518 694 520 H106 Q86 518 94 500 Z" fill="${base}"/>
      <rect x="352" y="456" width="96" height="9" rx="4.5" fill="${o.dark ? '#0b1220' : '#64748b'}" opacity=".55"/>
      <rect x="200" y="482" width="400" height="6" rx="3" fill="${key}" opacity=".45"/>
    `
  },
  gamingLaptop() {
    return `
      ${shadow(400, 588, 280, 20, 0.22)}
      <rect x="168" y="134" width="464" height="322" rx="26" fill="#0b1020"/>
      <rect x="168" y="134" width="464" height="322" rx="26" fill="none" stroke="url(#gGaming)" stroke-width="3" opacity=".85"/>
      <rect x="184" y="150" width="432" height="284" rx="12" fill="#080c18"/>
      ${screenUI(192, 158, 416, 268, '#ffffff', 'gaming')}
      <circle cx="400" cy="143" r="3" fill="#22d3ee"/>
      <path d="M120 456 H680 L716 502 Q724 520 702 522 H98 Q76 520 84 502 Z" fill="#111827"/>
      <path d="M150 470 H650" stroke="url(#gGaming)" stroke-width="4" stroke-linecap="round" opacity=".9"/>
      <path d="M190 500 H610" stroke="#334155" stroke-width="5" stroke-linecap="round" opacity=".7"/>
    `
  },
  ultrabook() {
    return `
      ${shadow(400, 572, 230, 18, 0.13)}
      <rect x="196" y="168" width="408" height="286" rx="22" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="2"/>
      <rect x="210" y="182" width="380" height="250" rx="10" fill="#0b1220"/>
      ${screenUI(218, 190, 364, 234)}
      <circle cx="400" cy="176" r="2.6" fill="#94a3b8"/>
      <path d="M156 452 H644 L674 490 Q682 506 664 508 H136 Q118 506 126 490 Z" fill="url(#gMetal)"/>
      <rect x="372" y="452" width="56" height="7" rx="3.5" fill="#94a3b8" opacity=".7"/>
    `
  },
  monitor(o = {}) {
    return `
      ${shadow(400, 600, 220, 18)}
      <rect x="150" y="150" width="500" height="320" rx="18" fill="#0f172a"/>
      <rect x="164" y="164" width="472" height="282" rx="8" fill="#0b1220"/>
      ${screenUI(172, 172, 456, 266, '#ffffff', o.gaming ? 'gaming' : 'default')}
      <rect x="376" y="470" width="48" height="70" fill="#1e293b"/>
      <path d="M300 570 Q300 538 336 538 H464 Q500 538 500 570 Z" fill="url(#gMetalDark)"/>
      <rect x="386" y="562" width="28" height="5" rx="2.5" fill="#06b6d4" opacity=".8"/>
    `
  },
  desktop(o = {}) {
    const tower = o.workstation ? { x: 596, y: 170, w: 124, h: 370 } : { x: 606, y: 230, w: 112, h: 310 }
    const gpu = o.workstation
      ? `<circle cx="${tower.x + 62}" cy="270" r="34" fill="#0b1220" stroke="#334155" stroke-width="6"/><circle cx="${tower.x + 62}" cy="360" r="34" fill="#0b1220" stroke="#334155" stroke-width="6"/><circle cx="${tower.x + 62}" cy="450" r="34" fill="#0b1220" stroke="#334155" stroke-width="6"/>`
      : `<rect x="${tower.x + 24}" y="${tower.y + 40}" width="64" height="8" rx="4" fill="#3b82f6"/><rect x="${tower.x + 24}" y="${tower.y + 58}" width="64" height="8" rx="4" fill="#06b6d4" opacity=".8"/><circle cx="${tower.x + 88}" cy="${tower.y + 22}" r="4" fill="#22c55e"/>`
    return `
      ${shadow(390, 596, 280, 20)}
      <rect x="140" y="150" width="420" height="292" rx="18" fill="#0f172a"/>
      <rect x="154" y="164" width="392" height="252" rx="8" fill="#0b1220"/>
      ${screenUI(162, 172, 376, 236)}
      <rect x="322" y="442" width="56" height="72" fill="#1e293b"/>
      <path d="M246 556 Q246 520 286 520 H414 Q454 520 454 556 Z" fill="url(#gMetalDark)"/>
      <rect x="${tower.x}" y="${tower.y}" width="${tower.w}" height="${tower.h}" rx="18" fill="#111827"/>
      <rect x="${tower.x + 12}" y="${tower.y + 12}" width="${tower.w - 24}" height="${tower.h - 24}" rx="12" fill="#0b1220"/>
      ${gpu}
      <path d="M${tower.x + 18} ${tower.y + tower.h - 70} H${tower.x + tower.w - 18}" stroke="#334155" stroke-width="6" stroke-linecap="round"/>
      <path d="M${tower.x + 18} ${tower.y + tower.h - 52} H${tower.x + tower.w - 18}" stroke="#334155" stroke-width="6" stroke-linecap="round"/>
      <circle cx="${tower.x + tower.w - 26}" cy="${tower.y + tower.h - 26}" r="4" fill="${o.workstation ? '#22d3ee' : '#3b82f6'}"/>
    `
  },
  allInOne() {
    return `
      ${shadow(400, 600, 230, 18)}
      <rect x="160" y="150" width="480" height="330" rx="26" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
      <rect x="178" y="168" width="444" height="252" rx="10" fill="#0b1220"/>
      ${screenUI(186, 176, 428, 236)}
      <circle cx="400" cy="452" r="9" fill="#cbd5e1"/>
      <rect x="376" y="480" width="48" height="56" fill="#cbd5e1"/>
      <path d="M292 566 Q292 534 328 534 H472 Q508 534 508 566 Z" fill="url(#gMetal)"/>
    `
  },
  keyboard() {
    const keys = []
    const rows = 5
    const cols = 14
    const kw = 30
    const kh = 24
    const gap = 7
    const x0 = 400 - (cols * kw + (cols - 1) * gap) / 2
    const y0 = 318
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const isAccent = (r === 0 && (c === 0 || c === cols - 1)) || (r === 4 && c > 3 && c < 9)
        keys.push(
          `<rect x="${x0 + c * (kw + gap)}" y="${y0 + r * (kh + gap)}" width="${isAccent && r === 4 ? kw * 2 + gap : kw}" height="${kh}" rx="6" fill="${isAccent ? '#2563eb' : r % 2 ? '#2b3a52' : '#334155'}"/>`
        )
      }
    }
    return `
      ${shadow(400, 560, 290, 20)}
      <rect x="84" y="290" width="632" height="238" rx="30" fill="#0f172a"/>
      <rect x="96" y="302" width="608" height="214" rx="22" fill="#1e293b"/>
      ${keys.join('')}
    `
  },
  mouse() {
    return `
      ${shadow(400, 578, 120, 16)}
      <path d="M400 232 C488 232 540 318 540 414 C540 506 480 566 400 566 C320 566 260 506 260 414 C260 318 312 232 400 232 Z" fill="url(#gMetalDark)"/>
      <path d="M400 236 V300" stroke="#0b1220" stroke-width="5" opacity=".55"/>
      <rect x="387" y="286" width="26" height="62" rx="13" fill="#0f172a" stroke="#06b6d4" stroke-width="4"/>
      <path d="M400 240 C450 244 492 290 506 344" stroke="#3b82f6" stroke-width="4" fill="none" opacity=".55" stroke-linecap="round"/>
    `
  },
  headset() {
    return `
      ${shadow(400, 590, 190, 18)}
      <path d="M232 420 V370 C232 250 322 168 400 168 C478 168 568 250 568 370 V420" fill="none" stroke="#111827" stroke-width="36" stroke-linecap="round"/>
      <path d="M240 404 V372 C240 262 324 190 400 190 C476 190 560 262 560 372 V404" fill="none" stroke="#334155" stroke-width="10" stroke-linecap="round"/>
      <rect x="188" y="348" width="116" height="196" rx="52" fill="#1e293b"/>
      <rect x="496" y="348" width="116" height="196" rx="52" fill="#1e293b"/>
      <rect x="270" y="376" width="40" height="140" rx="20" fill="#3b82f6" opacity=".9"/>
      <rect x="490" y="376" width="40" height="140" rx="20" fill="#06b6d4" opacity=".9"/>
      <path d="M214 512 Q214 588 300 588 H330" fill="none" stroke="#111827" stroke-width="16" stroke-linecap="round"/>
      <rect x="320" y="572" width="64" height="30" rx="15" fill="#1e293b"/>
    `
  },
  bag() {
    return `
      ${shadow(400, 610, 240, 20)}
      <path d="M316 270 C316 200 484 200 484 270" fill="none" stroke="#1e293b" stroke-width="22" stroke-linecap="round"/>
      <rect x="180" y="258" width="440" height="342" rx="44" fill="url(#gMetalDark)"/>
      <rect x="216" y="388" width="368" height="170" rx="28" fill="#0b1220" opacity=".55"/>
      <path d="M216 392 H584" stroke="#3b82f6" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 14"/>
      <rect x="392" y="392" width="16" height="34" rx="6" fill="#06b6d4"/>
      <rect x="238" y="290" width="86" height="44" rx="12" fill="#334155"/>
      <path d="M262 312 H300" stroke="#94a3b8" stroke-width="6" stroke-linecap="round"/>
    `
  },
  charger() {
    return `
      ${shadow(380, 588, 190, 16)}
      <path d="M470 392 C560 392 560 500 640 500 C680 500 700 470 704 448" fill="none" stroke="#334155" stroke-width="12" stroke-linecap="round"/>
      <rect x="676" y="424" width="54" height="26" rx="12" fill="#1e293b"/>
      <rect x="240" y="300" width="240" height="176" rx="34" fill="url(#gMetal)" stroke="#cbd5e1" stroke-width="2"/>
      <rect x="196" y="344" width="48" height="18" rx="6" fill="#94a3b8"/>
      <rect x="196" y="414" width="48" height="18" rx="6" fill="#94a3b8"/>
      <text x="360" y="400" text-anchor="middle" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="800" font-size="46" fill="#334155">65W</text>
      <text x="360" y="432" text-anchor="middle" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="600" font-size="17" letter-spacing="3" fill="#64748b">USB-C</text>
    `
  },
  hub() {
    return `
      ${shadow(400, 560, 190, 16)}
      <path d="M256 394 H170 C120 394 96 350 96 300" fill="none" stroke="#334155" stroke-width="12" stroke-linecap="round"/>
      <rect x="80" y="278" width="34" height="22" rx="8" fill="#1e293b"/>
      <rect x="236" y="330" width="360" height="128" rx="30" fill="url(#gMetalDark)"/>
      <rect x="270" y="386" width="44" height="20" rx="6" fill="#0b1220"/><rect x="330" y="386" width="44" height="20" rx="6" fill="#0b1220"/>
      <rect x="390" y="382" width="60" height="28" rx="6" fill="#0b1220"/>
      <circle cx="494" cy="396" r="10" fill="#0b1220"/><circle cx="530" cy="396" r="10" fill="#0b1220"/>
      <circle cx="270" cy="360" r="4" fill="#22c55e"/><rect x="284" y="356" width="46" height="8" rx="4" fill="#334155"/>
    `
  },
  portableSsd() {
    return `
      ${shadow(400, 570, 190, 16)}
      <rect x="246" y="252" width="308" height="280" rx="46" fill="url(#gMetalDark)"/>
      <rect x="246" y="252" width="308" height="280" rx="46" fill="none" stroke="#334155" stroke-width="2"/>
      <rect x="286" y="470" width="228" height="10" rx="5" fill="#06b6d4"/>
      <text x="300" y="368" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="800" font-size="72" fill="#f8fafc">1TB</text>
      <text x="302" y="404" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="600" font-size="20" letter-spacing="4" fill="#94a3b8">PORTABLE SSD</text>
      <rect x="366" y="500" width="68" height="16" rx="8" fill="#0b1220"/>
    `
  },
  nvme() {
    return `
      ${shadow(400, 520, 250, 14, 0.12)}
      <rect x="104" y="344" width="592" height="112" rx="14" fill="#0f172a"/>
      <rect x="104" y="344" width="592" height="112" rx="14" fill="none" stroke="#334155" stroke-width="2"/>
      <rect x="140" y="366" width="86" height="68" rx="8" fill="#1e293b"/><rect x="236" y="366" width="86" height="68" rx="8" fill="#1e293b"/>
      <rect x="332" y="366" width="86" height="68" rx="8" fill="#1e293b"/><rect x="428" y="366" width="86" height="68" rx="8" fill="#1e293b"/>
      <rect x="540" y="378" width="110" height="44" rx="8" fill="#2563eb"/>
      <text x="595" y="407" text-anchor="middle" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="800" font-size="24" fill="#fff">NV3</text>
      <path d="M620 456 H676 V378" stroke="#f59e0b" stroke-width="8" fill="none" stroke-linejoin="round"/>
      <rect x="664" y="372" width="10" height="26" fill="#f59e0b"/>
    `
  },
  hdd() {
    return `
      ${shadow(400, 612, 220, 20)}
      <rect x="178" y="180" width="444" height="416" rx="34" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="3"/>
      <circle cx="400" cy="372" r="118" fill="#f8fafc" stroke="#cbd5e1" stroke-width="6"/>
      <circle cx="400" cy="372" r="46" fill="#cbd5e1"/>
      <path d="M470 296 L422 360" stroke="#64748b" stroke-width="14" stroke-linecap="round"/>
      <circle cx="474" cy="292" r="22" fill="#94a3b8"/>
      <circle cx="570" cy="214" r="8" fill="#94a3b8"/><circle cx="230" cy="214" r="8" fill="#94a3b8"/>
      <circle cx="570" cy="562" r="8" fill="#94a3b8"/><circle cx="230" cy="562" r="8" fill="#94a3b8"/>
      <rect x="270" y="520" width="260" height="44" rx="10" fill="#f8fafc" stroke="#cbd5e1"/>
    `
  },
  externalHdd() {
    return `
      ${shadow(400, 568, 200, 18)}
      <rect x="226" y="240" width="348" height="304" rx="44" fill="url(#gMetalDark)"/>
      <rect x="262" y="284" width="276" height="160" rx="22" fill="#0b1220" opacity=".6"/>
      <circle cx="312" cy="364" r="24" fill="none" stroke="#3b82f6" stroke-width="8"/>
      <circle cx="312" cy="364" r="6" fill="#06b6d4"/>
      <text x="356" y="358" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="800" font-size="38" fill="#f8fafc">2TB</text>
      <text x="358" y="386" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="600" font-size="15" letter-spacing="3" fill="#94a3b8">USB 3.2</text>
      <rect x="366" y="480" width="68" height="16" rx="8" fill="#0b1220"/>
    `
  },
  flashDrive() {
    return `
      ${shadow(400, 566, 130, 14)}
      <rect x="330" y="206" width="140" height="132" rx="18" fill="url(#gMetal)"/>
      <rect x="362" y="238" width="76" height="30" rx="6" fill="#64748b" opacity=".6"/><rect x="362" y="282" width="76" height="30" rx="6" fill="#64748b" opacity=".6"/>
      <rect x="304" y="330" width="192" height="238" rx="34" fill="url(#gMetalDark)"/>
      <circle cx="400" cy="516" r="14" fill="none" stroke="#3b82f6" stroke-width="6"/>
      <rect x="380" y="372" width="40" height="10" rx="5" fill="#06b6d4"/>
      <text x="400" y="440" text-anchor="middle" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="800" font-size="42" fill="#f8fafc">64</text>
      <text x="400" y="466" text-anchor="middle" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="600" font-size="15" letter-spacing="3" fill="#94a3b8">GB USB 3.2</text>
    `
  },
  webcam() {
    return `
      ${shadow(400, 580, 170, 18)}
      <rect x="286" y="512" width="228" height="44" rx="22" fill="#111827"/>
      <rect x="372" y="452" width="56" height="70" fill="#1e293b"/>
      <circle cx="400" cy="352" r="132" fill="url(#gMetalDark)"/>
      <circle cx="400" cy="352" r="78" fill="#0b1220" stroke="#334155" stroke-width="10"/>
      <circle cx="400" cy="352" r="44" fill="#111c33"/>
      <circle cx="384" cy="334" r="14" fill="#3b82f6" opacity=".8"/>
      <circle cx="416" cy="370" r="7" fill="#06b6d4" opacity=".7"/>
      <circle cx="486" cy="270" r="8" fill="#22c55e"/>
    `
  },
  printer(o = {}) {
    const body = o.dark ? 'url(#gMetalDark)' : 'url(#gMetal)'
    const sheet = (x, y, w, h, withContent = true) => `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
      ${withContent ? `<rect x="${x + 22}" y="${y + 22}" width="${w * 0.45}" height="9" rx="4.5" fill="#2563eb"/><rect x="${x + 22}" y="${y + 42}" width="${w * 0.7}" height="6" rx="3" fill="#cbd5e1"/><rect x="${x + 22}" y="${y + 58}" width="${w * 0.6}" height="6" rx="3" fill="#e2e8f0"/>` : ''}
    `
    const scanner = o.multifunction
      ? `<rect x="210" y="170" width="380" height="64" rx="16" fill="${o.dark ? '#1e293b' : '#f1f5f9'}" stroke="#cbd5e1" stroke-width="2"/>
         <rect x="240" y="150" width="240" height="18" rx="9" fill="${o.dark ? '#334155' : '#e2e8f0'}"/>
         <rect x="250" y="208" width="120" height="8" rx="4" fill="#94a3b8"/>`
      : `<rect x="250" y="168" width="300" height="100" rx="12" fill="${o.dark ? '#1e293b' : '#f1f5f9'}" stroke="#cbd5e1" stroke-width="2"/>
         <rect x="286" y="128" width="228" height="112" rx="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
         <rect x="308" y="150" width="110" height="9" rx="4.5" fill="#2563eb"/><rect x="308" y="170" width="170" height="6" rx="3" fill="#cbd5e1"/><rect x="308" y="186" width="140" height="6" rx="3" fill="#e2e8f0"/>`
    return `
      ${shadow(400, 630, 250, 20)}
      ${scanner}
      <rect x="160" y="248" width="480" height="230" rx="34" fill="${body}" stroke="${o.dark ? '#334155' : '#cbd5e1'}" stroke-width="2"/>
      <rect x="200" y="276" width="220" height="42" rx="12" fill="${o.dark ? '#0b1220' : '#ffffff'}" opacity="${o.dark ? 0.7 : 0.85}"/>
      <circle cx="228" cy="297" r="7" fill="#22c55e"/><rect x="248" y="292" width="90" height="9" rx="4.5" fill="#94a3b8"/>
      <circle cx="586" cy="295" r="13" fill="${o.dark ? '#3b82f6' : '#2563eb'}"/>
      <rect x="252" y="452" width="296" height="20" rx="10" fill="#0b1220" opacity=".85"/>
      ${sheet(282, 462, 236, 150)}
    `
  },
  scanner() {
    return `
      ${shadow(400, 610, 250, 20)}
      <rect x="160" y="300" width="480" height="250" rx="34" fill="url(#gMetal)" stroke="#cbd5e1" stroke-width="2"/>
      <rect x="196" y="330" width="408" height="54" rx="12" fill="#0b1220" opacity=".82"/>
      <rect x="214" y="346" width="150" height="22" rx="6" fill="#06b6d4" opacity=".85"/>
      <circle cx="576" cy="356" r="8" fill="#22c55e"/>
      <rect x="212" y="420" width="376" height="96" rx="20" fill="url(#gMetalDark)"/>
      <path d="M260 452 H540" stroke="#3b82f6" stroke-width="5" stroke-linecap="round" opacity=".55"/>
      <rect x="220" y="240" width="360" height="80" rx="16" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2" transform="rotate(-4 400 280)"/>
      <rect x="256" y="262" width="140" height="9" rx="4.5" fill="#2563eb" transform="rotate(-4 400 280)"/>
    `
  },
  toner() {
    return `
      ${shadow(400, 590, 220, 18)}
      <rect x="180" y="300" width="440" height="170" rx="30" fill="url(#gMetalDark)"/>
      <rect x="220" y="264" width="280" height="52" rx="16" fill="#1e293b"/>
      <rect x="180" y="452" width="440" height="56" rx="24" fill="#0b1220"/>
      <circle cx="580" cy="340" r="24" fill="#06b6d4"/><circle cx="580" cy="340" r="9" fill="#0b1220"/>
      <rect x="232" y="348" width="190" height="46" rx="10" fill="#f8fafc"/>
      <text x="327" y="379" text-anchor="middle" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="800" font-size="24" fill="#0f172a">106A</text>
      <path d="M454 366 H540" stroke="#3b82f6" stroke-width="8" stroke-linecap="round"/>
    `
  },
  ram() {
    const chipRow = (x, y) => {
      let s = ''
      for (let i = 0; i < 8; i++) s += `<rect x="${x + i * 58}" y="${y}" width="44" height="46" rx="6" fill="#1e293b"/>`
      return s
    }
    const stick = (y, fill) => `
      <rect x="164" y="${y}" width="490" height="72" rx="12" fill="${fill}"/>
      ${chipRow(180, y + 13)}
      <rect x="164" y="${y + 64}" width="490" height="10" rx="4" fill="#f59e0b"/>
      <rect x="654" y="${y}" width="14" height="30" rx="4" fill="${fill}"/>
    `
    return `
      ${shadow(400, 560, 260, 16, 0.14)}
      ${stick(400, '#334155')}
      ${stick(300, '#1e293b')}
      <rect x="560" y="316" width="62" height="30" rx="6" fill="#2563eb"/>
    `
  },
  gpu() {
    const fan = (cx, cy) => {
      let blades = ''
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2
        blades += `<path d="M${cx} ${cy} Q${cx + Math.cos(a) * 52} ${cy + Math.sin(a) * 22} ${cx + Math.cos(a + 0.5) * 56} ${cy + Math.sin(a + 0.5) * 56} Z" fill="#334155"/>`
      }
      return `<circle cx="${cx}" cy="${cy}" r="72" fill="#0b1220"/><g transform="rotate(18 ${cx} ${cy})">${blades}</g><circle cx="${cx}" cy="${cy}" r="22" fill="#1e293b"/><circle cx="${cx}" cy="${cy}" r="8" fill="#3b82f6"/>`
    }
    return `
      ${shadow(400, 580, 290, 18)}
      <rect x="118" y="270" width="584" height="250" rx="26" fill="#111827"/>
      <rect x="118" y="270" width="584" height="250" rx="26" fill="none" stroke="#334155" stroke-width="3"/>
      <rect x="150" y="300" width="520" height="190" rx="20" fill="#0b1220"/>
      ${fan(280, 396)}${fan(540, 396)}
      <rect x="150" y="520" width="420" height="12" rx="6" fill="#f59e0b"/>
      <rect x="118" y="250" width="16" height="300" rx="6" fill="#94a3b8"/>
      <rect x="420" y="240" width="96" height="36" rx="8" fill="#1e293b" stroke="#334155" stroke-width="3"/>
    `
  },
  cpu() {
    const pins = []
    for (let i = 0; i < 10; i++) {
      pins.push(`<rect x="${268 + i * 28}" y="228" width="10" height="26" rx="3" fill="#f59e0b"/>`)
      pins.push(`<rect x="${268 + i * 28}" y="546" width="10" height="26" rx="3" fill="#f59e0b"/>`)
      pins.push(`<rect x="224" y="${266 + i * 28}" width="26" height="10" rx="3" fill="#f59e0b"/>`)
      pins.push(`<rect x="550" y="${266 + i * 28}" width="26" height="10" rx="3" fill="#f59e0b"/>`)
    }
    return `
      ${shadow(400, 596, 190, 18)}
      ${pins.join('')}
      <rect x="240" y="244" width="320" height="312" rx="34" fill="url(#gMetal)" stroke="#94a3b8" stroke-width="3"/>
      <rect x="292" y="296" width="216" height="208" rx="22" fill="#0f172a"/>
      <rect x="330" y="334" width="140" height="132" rx="12" fill="url(#gGaming)" opacity=".9"/>
      <text x="400" y="411" text-anchor="middle" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="800" font-size="34" fill="#ffffff">CORE</text>
      <path d="M256 260 L276 280" stroke="#94a3b8" stroke-width="6" stroke-linecap="round"/>
    `
  },
  motherboard() {
    return `
      ${shadow(400, 610, 250, 20)}
      <rect x="158" y="146" width="484" height="456" rx="22" fill="#0b1a2e"/>
      <rect x="158" y="146" width="484" height="456" rx="22" fill="none" stroke="#1e3a5f" stroke-width="3"/>
      <rect x="204" y="194" width="150" height="150" rx="14" fill="#111827"/>
      <rect x="238" y="228" width="82" height="82" rx="8" fill="#334155"/>
      <rect x="386" y="190" width="26" height="200" rx="6" fill="#1e293b"/><rect x="424" y="190" width="26" height="200" rx="6" fill="#1e293b"/>
      <rect x="480" y="190" width="26" height="200" rx="6" fill="#1e293b"/><rect x="518" y="190" width="26" height="200" rx="6" fill="#1e293b"/>
      <rect x="200" y="390" width="220" height="34" rx="8" fill="#111827"/>
      <rect x="200" y="446" width="160" height="26" rx="6" fill="#111827"/>
      <rect x="454" y="400" width="150" height="110" rx="14" fill="#111827"/>
      <rect x="454" y="400" width="150" height="110" rx="14" fill="none" stroke="#3b82f6" stroke-width="4" opacity=".6"/>
      <path d="M232 262 H330 V340 H386 M330 262 V190 M360 420 H480 V450" stroke="#38bdf8" stroke-width="3" fill="none" opacity=".55"/>
      <circle cx="566" cy="196" r="14" fill="#1e293b"/><circle cx="566" cy="196" r="6" fill="#06b6d4"/>
      <circle cx="560" cy="558" r="20" fill="#1e293b"/>
      <rect x="200" y="520" width="120" height="44" rx="8" fill="#1e293b"/>
    `
  },
  router() {
    return `
      ${shadow(400, 580, 240, 18)}
      <path d="M246 428 L204 268" stroke="#1e293b" stroke-width="18" stroke-linecap="round"/>
      <path d="M554 428 L596 268" stroke="#1e293b" stroke-width="18" stroke-linecap="round"/>
      <path d="M296 322 Q400 232 504 322" fill="none" stroke="#3b82f6" stroke-width="10" stroke-linecap="round" opacity=".9"/>
      <path d="M332 340 Q400 276 468 340" fill="none" stroke="#06b6d4" stroke-width="10" stroke-linecap="round" opacity=".9"/>
      <circle cx="400" cy="352" r="10" fill="#3b82f6"/>
      <rect x="196" y="420" width="408" height="118" rx="34" fill="url(#gMetalDark)"/>
      <circle cx="250" cy="478" r="8" fill="#22c55e"/><circle cx="280" cy="478" r="8" fill="#3b82f6"/><circle cx="310" cy="478" r="8" fill="#06b6d4"/><circle cx="340" cy="478" r="8" fill="#f59e0b"/>
      <rect x="410" y="468" width="150" height="20" rx="10" fill="#0b1220"/>
    `
  },
  networkSwitch() {
    return `
      ${shadow(400, 560, 230, 16)}
      <rect x="132" y="332" width="536" height="162" rx="24" fill="url(#gMetalDark)"/>
      <rect x="132" y="332" width="536" height="162" rx="24" fill="none" stroke="#334155" stroke-width="3"/>
      <g fill="#0b1220">
        ${Array.from({ length: 8 }, (_, i) => `<rect x="${172 + i * 58}" y="392" width="42" height="38" rx="5"/>`).join('')}
        ${Array.from({ length: 8 }, (_, i) => `<rect x="${176 + i * 58}" y="362" width="8" height="6" rx="2" fill="#22c55e"/>`).join('')}
      </g>
      <circle cx="622" cy="366" r="7" fill="#3b82f6"/>
      <rect x="172" y="452" width="160" height="10" rx="5" fill="#334155"/>
    `
  },
  accessPoint() {
    return `
      ${shadow(400, 560, 170, 16)}
      <circle cx="400" cy="420" r="150" fill="#f8fafc" stroke="#cbd5e1" stroke-width="3"/>
      <circle cx="400" cy="420" r="96" fill="none" stroke="#e2e8f0" stroke-width="16"/>
      <circle cx="400" cy="520" r="12" fill="#3b82f6"/>
      <path d="M292 288 Q400 172 508 288" fill="none" stroke="#2563eb" stroke-width="12" stroke-linecap="round"/>
      <path d="M332 310 Q400 226 468 310" fill="none" stroke="#06b6d4" stroke-width="12" stroke-linecap="round"/>
    `
  },
  projector() {
    return `
      ${shadow(400, 596, 250, 20)}
      <rect x="160" y="286" width="480" height="262" rx="42" fill="url(#gMetal)" stroke="#cbd5e1" stroke-width="3"/>
      <circle cx="506" cy="418" r="78" fill="#0f172a"/>
      <circle cx="506" cy="418" r="52" fill="#1d4ed8"/>
      <circle cx="506" cy="418" r="38" fill="url(#gScreen)"/>
      <circle cx="488" cy="398" r="14" fill="#ffffff" opacity=".6"/>
      <path d="M212 350 H350 M212 382 H330 M212 414 H350 M212 446 H300" stroke="#94a3b8" stroke-width="8" stroke-linecap="round"/>
      <circle cx="590" cy="312" r="7" fill="#22c55e"/>
      <rect x="240" y="566" width="80" height="20" rx="10" fill="#94a3b8"/>
      <rect x="480" y="566" width="80" height="20" rx="10" fill="#94a3b8"/>
    `
  },
  ups() {
    return `
      ${shadow(400, 610, 200, 18)}
      <rect x="236" y="196" width="328" height="398" rx="34" fill="#111827"/>
      <rect x="236" y="196" width="328" height="398" rx="34" fill="none" stroke="#334155" stroke-width="3"/>
      <rect x="286" y="250" width="228" height="98" rx="16" fill="#0b1220"/>
      <rect x="310" y="276" width="110" height="22" rx="6" fill="#06b6d4"/>
      <rect x="310" y="310" width="60" height="12" rx="6" fill="#3b82f6" opacity=".8"/>
      <circle cx="470" cy="296" r="14" fill="none" stroke="#22c55e" stroke-width="5"/>
      <circle cx="400" cy="430" r="42" fill="#1e293b"/>
      <circle cx="400" cy="430" r="28" fill="none" stroke="#3b82f6" stroke-width="5"/>
      <path d="M388 430 H412 M400 418 V442" stroke="#93c5fd" stroke-width="6" stroke-linecap="round"/>
      <path d="M300 536 H500" stroke="#334155" stroke-width="8" stroke-linecap="round"/>
      <path d="M300 558 H460" stroke="#334155" stroke-width="8" stroke-linecap="round"/>
    `
  }
}

/* ------------------------------ Wrapper ------------------------------ */

function frame(inner, theme = 'light') {
  const dark = theme === 'dark'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800" role="img">
  <defs>
    <radialGradient id="gBg" cx="50%" cy="42%" r="78%">
      <stop offset="0%" stop-color="${dark ? '#1d2b47' : '#ffffff'}"/>
      <stop offset="100%" stop-color="${dark ? '#0a101c' : '#e7edf6'}"/>
    </radialGradient>
    <linearGradient id="gScreen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1d4ed8"/><stop offset="55%" stop-color="#2563eb"/><stop offset="100%" stop-color="#06b6d4"/>
    </linearGradient>
    <linearGradient id="gGaming" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#6d28d9"/><stop offset="52%" stop-color="#db2777"/><stop offset="100%" stop-color="#06b6d4"/>
    </linearGradient>
    <linearGradient id="gMetal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f8fafc"/><stop offset="100%" stop-color="#c3cedd"/>
    </linearGradient>
    <linearGradient id="gMetalDark" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3b4a63"/><stop offset="100%" stop-color="#131c2e"/>
    </linearGradient>
    <filter id="blur16" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="16"/></filter>
    <filter id="blur70" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="70"/></filter>
  </defs>
  <rect width="800" height="800" fill="url(#gBg)"/>
  ${dark
    ? `<circle cx="650" cy="150" r="190" fill="#1d4ed8" opacity=".28" filter="url(#blur70)"/><circle cx="140" cy="660" r="180" fill="#0891b2" opacity=".22" filter="url(#blur70)"/>`
    : `<circle cx="660" cy="140" r="200" fill="#bfdbfe" opacity=".7" filter="url(#blur70)"/><circle cx="130" cy="670" r="190" fill="#cffafe" opacity=".8" filter="url(#blur70)"/>`}
  ${inner}
</svg>`
}

function writeImage(kind, slug, inner, theme = 'light') {
  writeFileSync(resolve(OUT, kind, `${slug}.svg`), frame(inner, theme))
}

/* ------------------------------ Product artwork map ------------------------------ */

const pad = (fn, ...args) => drawings[fn](...args)

const productArt = {
  'hp-elitebook-840-g8': () => pad('laptop', { dark: false }),
  'dell-latitude-5420': () => pad('laptop', { dark: true }),
  'lenovo-thinkpad-x1-carbon-gen-9': () => pad('ultrabook'),
  'hp-victus-15-gaming-laptop': () => pad('gamingLaptop'),
  'asus-rog-strix-g16': () => pad('gamingLaptop'),
  'apple-macbook-air-13-m2': () => pad('ultrabook'),
  'dell-optiplex-7090-desktop': () => pad('desktop', {}),
  'hp-all-in-one-24-cr0000': () => pad('allInOne'),
  'hp-z2-g9-workstation': () => pad('desktop', { workstation: true }),
  'dell-ultrasharp-u2724d-27-monitor': () => pad('monitor', {}),
  'logitech-mx-keys-s-keyboard': () => pad('keyboard'),
  'logitech-mx-master-3s-mouse': () => pad('mouse'),
  'hyperx-cloud-iii-headset': () => pad('headset'),
  'targus-156-laptop-bag': () => pad('bag'),
  'hp-65w-usb-c-charger': () => pad('charger'),
  'anker-7-in-1-usb-c-hub': () => pad('hub'),
  'samsung-t7-shield-1tb-ssd': () => pad('portableSsd'),
  'logitech-c920-hd-webcam': () => pad('webcam'),
  'hp-smart-tank-580-printer': () => pad('printer', {}),
  'canon-i-sensys-lbp243dw-printer': () => pad('printer', { dark: true }),
  'hp-laserjet-mfp-m236sdw': () => pad('printer', { multifunction: true, dark: true }),
  'epson-perfection-v39-ii-scanner': () => pad('scanner'),
  'hp-106a-laser-toner': () => pad('toner'),
  'corsair-vengeance-16gb-ddr4-ram': () => pad('ram'),
  'kingston-nv3-1tb-nvme-ssd': () => pad('nvme'),
  'wd-blue-2tb-desktop-hdd': () => pad('hdd'),
  'wd-elements-2tb-external-hdd': () => pad('externalHdd'),
  'sandisk-extreme-1tb-portable-ssd': () => pad('portableSsd'),
  'sandisk-ultra-64gb-flash-drive': () => pad('flashDrive'),
  'rtx-4060-8gb-graphics-card': () => pad('gpu'),
  'intel-core-i5-12400f-processor': () => pad('cpu'),
  'asus-prime-b760m-a-motherboard': () => pad('motherboard'),
  'cooler-master-hyper-212-cooler': () => pad('gpu'),
  'tp-link-archer-c6-router': () => pad('router'),
  'tp-link-tl-sg108-switch': () => pad('networkSwitch'),
  'ubiquiti-unifi-u6-plus-access-point': () => pad('accessPoint'),
  'epson-eh-tw740-projector': () => pad('projector'),
  'apc-back-ups-650va': () => pad('ups')
}

for (const [slug, fn] of Object.entries(productArt)) {
  writeImage('products', slug, fn(), 'light')
  writeImage('products', `${slug}-alt`, fn(), 'dark')
}

/* ------------------------------ Category artwork ------------------------------ */

const categoryArt = {
  computers: () => pad('laptop', {}),
  accessories: () => pad('keyboard'),
  printers: () => pad('printer', {}),
  components: () => pad('ram'),
  networking: () => pad('router'),
  storage: () => pad('portableSsd'),
  'office-equipment': () => pad('projector'),
  'business-laptops': () => pad('laptop', { dark: false }),
  'gaming-laptops': () => pad('gamingLaptop'),
  'desktop-computers': () => pad('desktop', {}),
  'all-in-one-pcs': () => pad('allInOne'),
  workstations: () => pad('desktop', { workstation: true })
}
for (const [slug, fn] of Object.entries(categoryArt)) {
  writeImage('categories', slug, fn(), slug.startsWith('gaming') || slug === 'workstations' ? 'dark' : 'light')
}
for (const slug of ['printers', 'networking', 'storage', 'office-equipment']) {
  writeImage('categories', slug, categoryArt[slug](), 'light')
}

/* ------------------------------ Brand wordmarks ------------------------------ */

const brands = [
  ['hp', 'HP', '#0096D6'],
  ['dell', 'DELL', '#007DB8'],
  ['lenovo', 'Lenovo', '#E2231A'],
  ['asus', 'ASUS', '#00539B'],
  ['acer', 'acer', '#83B81A'],
  ['apple', 'Apple', '#1D1D1F'],
  ['canon', 'Canon', '#CC0000'],
  ['epson', 'EPSON', '#003399'],
  ['brother', 'brother', '#0B4EA2'],
  ['samsung', 'SAMSUNG', '#1428A0'],
  ['logitech', 'logitech', '#00B8FC'],
  ['kingston', 'Kingston', '#B01F24'],
  ['corsair', 'CORSAIR', '#D4A21C'],
  ['tp-link', 'tp-link', '#4ACBD6'],
  ['anker', 'ANKER', '#00A7E1'],
  ['targus', 'TARGUS', '#1F2937'],
  ['sandisk', 'SanDisk', '#E11D48'],
  ['wd', 'WD', '#1F2937'],
  ['cooler-master', 'COOLER MASTER', '#7C3AED'],
  ['intel', 'intel', '#0068B5'],
  ['nvidia', 'NVIDIA', '#76B900'],
  ['apc', 'APC', '#1D4ED8'],
  ['ubiquiti', 'UBIQUITI', '#0559C9']
]
for (const [slug, name, color] of brands) {
  const fontSize = name.length > 8 ? 40 : 48
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120" width="320" height="120" role="img" aria-label="${name}">
  <rect width="320" height="120" rx="20" fill="#ffffff"/>
  <text x="160" y="74" text-anchor="middle" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="800" font-size="${fontSize}" letter-spacing="${name.length > 6 ? -1 : 0.5}" fill="${color}">${name}</text>
</svg>`
  writeFileSync(resolve(OUT, 'brands', `${slug}.svg`), svg)
}

/* ------------------------------ Misc brand marks ------------------------------ */

writeFileSync(
  resolve(process.cwd(), 'public/favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#101828"/><path d="M18 19l14 15 14-15" fill="none" stroke="#3b82f6" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 34v13" stroke="#06b6d4" stroke-width="6" stroke-linecap="round"/></svg>`
)
writeFileSync(
  resolve(process.cwd(), 'public/images/og-cover.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1220"/><stop offset="1" stop-color="#172554"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/><circle cx="980" cy="120" r="260" fill="#2563eb" opacity=".35"/><circle cx="1080" cy="520" r="200" fill="#06b6d4" opacity=".25"/><text x="80" y="300" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="800" font-size="72" fill="#ffffff">Yomlinks</text><text x="80" y="370" font-family="Inter,Segoe UI,Arial,sans-serif" font-weight="500" font-size="34" fill="#bfdbfe">Computers · Accessories · Printers · Repairs</text></svg>`
)

console.log(`Generated ${Object.keys(productArt).length * 2} product images, category art and ${brands.length} brand marks.`)
