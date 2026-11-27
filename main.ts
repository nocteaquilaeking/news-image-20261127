// The World in One Image — Friday 27 November 2026
// One-file Node program (stdlib only, no network, no clock, no randomness)
// that draws the day's world news as a dense 1024x1024 broadsheet PNG.
// Pass 1: canvas, PNG encoder, 5x7 bitmap font, world map data,
// lead art, masthead, lead story, right rail (date check + map).
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024, H = 1024;
const PAPER = [240, 233, 214];
const INK = [22, 22, 22];
const RED = [176, 32, 28];
const BLUE = [32, 64, 128];
const GREY = [110, 104, 90];
const LIGHT = [232, 224, 202];

const px = new Uint8Array(W * H * 3);
function set(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function fillRect(x, y, w, h, c) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c);
}
function frame(x, y, w, h, c, t = 2) {
  fillRect(x, y, w, t, c); fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c); fillRect(x + w - t, y, t, h, c);
}
function hline(x, y, w, c, t = 1) { fillRect(x, y, w, t, c); }
function vline(x, y, h, c, t = 1) { fillRect(x, y, t, h, c); }
function line(x0, y0, x1, y1, c) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy, x = x0, y = y0;
  for (;;) { set(x, y, c); if (x === x1 && y === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x += sx; } if (e2 <= dx) { e += dx; y += sy; } }
}
function disc(cx, cy, r, c) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++)
    if (x * x + y * y <= r * r) set(cx + x, cy + y, c);
}
function ring(cx, cy, r, c) {
  for (let a = 0; a < 360; a += 2) {
    const t = a * Math.PI / 180;
    set(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
  }
}

// ---- 5x7 bitmap font (uppercase ASCII) ----
const FONT = {
  " ": ["00000","00000","00000","00000","00000","00000","00000"],
  "A": ["01110","10001","10001","11111","10001","10001","10001"],
  "B": ["11110","10001","10001","11110","10001","10001","11110"],
  "C": ["01110","10001","10000","10000","10000","10001","01110"],
  "D": ["11110","10001","10001","10001","10001","10001","11110"],
  "E": ["11111","10000","10000","11110","10000","10000","11111"],
  "F": ["11111","10000","10000","11110","10000","10000","10000"],
  "G": ["01110","10001","10000","10111","10001","10001","01111"],
  "H": ["10001","10001","10001","11111","10001","10001","10001"],
  "I": ["01110","00100","00100","00100","00100","00100","01110"],
  "J": ["00111","00010","00010","00010","00010","10010","01100"],
  "K": ["10001","10010","10100","11000","10100","10010","10001"],
  "L": ["10000","10000","10000","10000","10000","10000","11111"],
  "M": ["10001","11011","10101","10101","10001","10001","10001"],
  "N": ["10001","11001","10101","10011","10001","10001","10001"],
  "O": ["01110","10001","10001","10001","10001","10001","01110"],
  "P": ["11110","10001","10001","11110","10000","10000","10000"],
  "Q": ["01110","10001","10001","10001","10101","10010","01101"],
  "R": ["11110","10001","10001","11110","10100","10010","10001"],
  "S": ["01111","10000","10000","01110","00001","00001","11110"],
  "T": ["11111","00100","00100","00100","00100","00100","00100"],
  "U": ["10001","10001","10001","10001","10001","10001","01110"],
  "V": ["10001","10001","10001","10001","10001","01010","00100"],
  "W": ["10001","10001","10001","10101","10101","11011","10001"],
  "X": ["10001","10001","01010","00100","01010","10001","10001"],
  "Y": ["10001","10001","01010","00100","00100","00100","00100"],
  "Z": ["11111","00001","00010","00100","01000","10000","11111"],
  "0": ["01110","10001","10011","10101","11001","10001","01110"],
  "1": ["00100","01100","00100","00100","00100","00100","01110"],
  "2": ["01110","10001","00001","00110","01000","10000","11111"],
  "3": ["11111","00010","00100","00010","00001","10001","01110"],
  "4": ["00010","00110","01010","10010","11111","00010","00010"],
  "5": ["11111","10000","11110","00001","00001","10001","01110"],
  "6": ["00110","01000","10000","11110","10001","10001","01110"],
  "7": ["11111","00001","00010","00100","01000","01000","01000"],
  "8": ["01110","10001","10001","01110","10001","10001","01110"],
  "9": ["01110","10001","10001","01111","00001","00010","01100"],
  ".": ["00000","00000","00000","00000","00000","01100","01100"],
  ",": ["00000","00000","00000","00000","01100","00100","01000"],
  "'": ["00100","00100","01000","00000","00000","00000","00000"],
  "-": ["00000","00000","00000","01110","00000","00000","00000"],
  ":": ["00000","01100","00000","00000","00000","01100","00000"],
  ";": ["00000","01100","00000","00000","01100","00100","01000"],
  "/": ["00001","00010","00010","00100","01000","01000","10000"],
  "(": ["00010","00100","01000","01000","01000","00100","00010"],
  ")": ["01000","00100","00010","00010","00010","00100","01000"],
  "&": ["01100","10010","10100","01000","10101","10010","01101"],
  "$": ["00100","01111","10100","01110","00101","11110","00100"],
  "%": ["11001","11010","00010","00100","01000","01011","10011"],
  "!": ["00100","00100","00100","00100","00100","00000","00100"],
  "?": ["01110","10001","00001","00110","00100","00000","00100"],
  "+": ["00000","00100","00100","11111","00100","00100","00000"],
  "=": ["00000","00000","11111","00000","11111","00000","00000"],
  '"': ["01010","01010","00000","00000","00000","00000","00000"],
  "\u2022": ["00000","01100","01100","01100","00000","00000","00000"],
  "\u00B7": ["00000","00000","01100","00000","00000","00000","00000"],
};
function textW(s, sc) { return s.length * 6 * sc - sc; }
function drawText(x, y, s, sc, c) {
  x = Math.round(x); y = Math.round(y); // fractional coords silently drop pixels on Uint8Array
  let cx = x;
  for (const ch of s) {
    const g = FONT[ch] || FONT["?"];
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++)
      if (g[r][col] === "1") fillRect(cx + col * sc, y + r * sc, sc, sc, c);
    cx += 6 * sc;
  }
  return cx;
}
function wrap(s, maxW, sc) {
  const words = s.split(" ");
  const lines = []; let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (textW(t, sc) <= maxW) cur = t;
    else { if (cur) lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function block(x, y, s, maxW, sc, c, gap = 2) {
  const lines = wrap(s, maxW, sc);
  lines.forEach((ln, i) => drawText(x, y + i * (7 * sc + gap), ln, sc, c));
  return y + lines.length * (7 * sc + gap);
}

// ---- CRC32 + PNG encoder (deterministic) ----
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePNG() {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

// ---- Dot-matrix world map from lon/lat land boxes ----
const LAND = [
  [-168, -55, 15, 72], [-92, -77, 7, 18], [-58, -20, 60, 84],
  [-80, -35, -55, 12], [-18, 51, -35, 32], [-10, 180, 36, 70],
  [68, 89, 8, 35], [95, 105, 5, 28], [95, 141, -10, 6],
  [113, 154, -40, -12], [-5, 2, 50, 59], [130, 146, 31, 46],
  [167, 178, -47, -34], [43, 51, -26, -12], [-22, -14, 63, 67],
  [80, 82, 6, 10], [120, 122, 22, 25], [126, 130, 34, 42],
  [35, 58, 12, 32],
];
function onLand(lon, lat) {
  return LAND.some(([a, b, c, d]) => lon >= a && lon <= b && lat >= c && lat <= d);
}
const MARKERS = [
  { n: 1, name: "KUWAIT CITY", lon: 47.98, lat: 29.38 },
  { n: 2, name: "GAZA", lon: 34.47, lat: 31.5 },
  { n: 3, name: "LONDON", lon: -0.13, lat: 51.5 },
  { n: 4, name: "BANGKOK", lon: 100.5, lat: 13.75 },
  { n: 5, name: "GENEVA", lon: 6.14, lat: 46.2 },
  { n: 6, name: "PYONGYANG", lon: 125.75, lat: 39.03 },
];
function drawMap(mx, my, mw, mh) {
  const proj = (lon, lat) => [mx + Math.round((lon + 170) / 360 * mw), my + Math.round((75 - lat) / 130 * mh)];
  for (let lon = -168; lon <= 180; lon += 4)
    for (let lat = -54; lat <= 74; lat += 4)
      if (onLand(lon, lat)) { const [x, y] = proj(lon, lat); fillRect(x, y, 2, 2, [90, 84, 70]); }
  for (const m of MARKERS) {
    const [x, y] = proj(m.lon, m.lat);
    disc(x, y, 5, RED);
    // London (3) and Geneva (5) project ~7px apart: offset their numbers so both read.
    const off = { 3: [-8, -8], 5: [6, 5] }[m.n];
    if (off) drawText(x + off[0] - 2, y + off[1] - 3, String(m.n), 1, RED);
    else drawText(x - 2, y - 3, String(m.n), 1, [255, 255, 255]);
  }
  return proj;
}

// ---- Lead art: drone over the Kuwait City skyline at dusk ----
function drawLeadArt(x, y, w, h) {
  const DUSK = [[26, 22, 54], [52, 34, 74], [96, 48, 74], [176, 92, 58], [226, 148, 72]];
  for (let j = 0; j < h; j++) {
    const band = Math.min(4, Math.floor(j / h * 5));
    hline(x, y + j, w, DUSK[band]);
  }
  disc(x + Math.round(w * 0.78), y + Math.round(h * 0.52), 13, [240, 190, 110]); // low sun
  // skyline silhouettes
  const SKY = [18, 16, 34];
  const base = y + h;
  const towers = [
    [0.02, 0.52, 0.05], [0.09, 0.38, 0.06], [0.17, 0.60, 0.05],
    [0.24, 0.44, 0.06], [0.30, 0.66, 0.05], [0.55, 0.40, 0.06],
    [0.63, 0.58, 0.05], [0.70, 0.46, 0.06], [0.78, 0.62, 0.05],
    [0.85, 0.42, 0.06], [0.93, 0.55, 0.05],
  ];
  for (const [fx, fh, fw] of towers)
    fillRect(x + Math.round(fx * w), base - Math.round(fh * h), Math.round(fw * w), Math.round(fh * h), SKY);
  // Kuwait Towers: three slender towers with spheres
  const kt = [[0.36, 0.86], [0.42, 0.72], [0.48, 0.62]];
  for (const [fx, fh] of kt) {
    const tx = x + Math.round(fx * w);
    fillRect(tx, base - Math.round(fh * h), 4, Math.round(fh * h), SKY);
    disc(tx + 2, base - Math.round(fh * h) + 12, 7, SKY);
  }
  disc(x + Math.round(0.42 * w) + 2, base - Math.round(0.72 * h) + 26, 5, SKY); // second sphere
  // drone silhouette, upper left (light grey so it reads against the dusk sky)
  const dx = x + Math.round(w * 0.16), dy = y + Math.round(h * 0.22);
  const DRONE = [225, 225, 225];
  fillRect(dx - 26, dy - 3, 52, 7, DRONE);
  fillRect(dx - 8, dy - 7, 16, 14, DRONE);
  hline(dx - 34, dy - 8, 20, DRONE, 2); hline(dx + 14, dy - 8, 20, DRONE, 2);
  disc(dx - 26, dy - 9, 3, DRONE); disc(dx + 26, dy - 9, 3, DRONE);
  disc(dx + 12, dy + 2, 2, RED);
  line(dx - 4, dy + 6, dx - 2, dy + 16, DRONE); line(dx + 4, dy + 6, dx + 6, dy + 16, DRONE);
  drawText(x + 8, y + h - 12, "DRAWN: A DRONE OVER THE KUWAIT CITY SKYLINE AT DUSK", 1, [255, 240, 210]);
}

// ---- Masthead ----
function drawMasthead() {
  fillRect(0, 0, W, H, PAPER);
  frame(10, 10, W - 20, H - 20, INK, 3);
  frame(16, 16, W - 32, H - 32, INK, 1);
  const t = "THE WORLD IN ONE IMAGE";
  drawText((W - textW(t, 4)) / 2, 28, t, 4, INK);
  hline(28, 66, W - 56, INK, 2);
  const sub = "FRIDAY \u00B7 27 NOVEMBER 2026 \u00B7 ALL THE DAY'S NEWS ON ONE PAGE";
  drawText((W - textW(sub, 1)) / 2, 74, sub, 1, INK);
  hline(28, 88, W - 56, INK, 1);
}

// ---- Lead story (left) ----
function drawLead() {
  const x = 28, w = 612;
  drawText(x, 100, "THE LEAD \u00B7 MIDDLE EAST", 1, RED);
  block(x, 114, "IRANIAN DRONE STRIKE ON KUWAIT KILLS TWO ITALIAN WORKERS", w, 2, INK, 3);
  drawLeadArt(x, 168, w, 118);
  block(x, 296, "AN IRANIAN DRONE STRUCK A SITE IN KUWAIT, KILLING TWO ITALIAN WORKERS. IRAN DENIED RESPONSIBILITY FOR THE STRIKE.", w, 1, INK, 2);
  block(x, 340, "THE ATTACK WAS REPORTED AROUND THE WORLD OVERNIGHT BY THE NEW YORK TIMES, THE BBC, NDTV AND MINT.", w, 1, INK, 2);
}

// ---- Right rail: date check + map ----
function drawRightRail() {
  const x = 656, w = 340;
  frame(x, 100, w, 108, INK, 2);
  fillRect(x + 4, 104, w - 8, 100, LIGHT);
  drawText(x + (w - textW("DATE CHECK", 2)) / 2, 110, "DATE CHECK", 2, RED);
  drawText(x + (w - textW("FRIDAY", 3)) / 2, 132, "FRIDAY", 3, INK);
  drawText(x + (w - textW("27 NOVEMBER 2026", 2)) / 2, 160, "27 NOVEMBER 2026", 2, INK);
  drawText(x + (w - textW("DAY 331 OF 2026", 1)) / 2, 184, "DAY 331 OF 2026", 1, GREY);
  drawText(x + (w - textW("THE DAY THIS PAGE SUMS UP", 1)) / 2, 196, "THE DAY THIS PAGE SUMS UP", 1, GREY);
  drawText(x, 222, "WHERE THE DAY HAPPENED", 1, INK);
  hline(x, 234, w, INK, 1);
  drawMap(x, 242, w, 96);
  const legend = "1 KUWAIT CITY \u00B7 2 GAZA \u00B7 3 LONDON";
  drawText(x, 346, legend, 1, INK);
  drawText(x, 358, "4 BANGKOK \u00B7 5 GENEVA \u00B7 6 PYONGYANG", 1, INK);
}

// ---- Hero panels ----
function flame(cx, cy, r) {
  disc(cx, cy, r, [200, 40, 20]);
  disc(cx, cy - Math.round(r * 0.3), Math.round(r * 0.65), [235, 120, 30]);
  disc(cx, cy - Math.round(r * 0.55), Math.round(r * 0.35), [250, 200, 80]);
}
function heroPanel(x, y, w, h, art, head, body) {
  frame(x, y, w, h, INK, 2);
  art(x + 6, y + 6, w - 12, 58);
  let cy = block(x + 8, y + 70, head, w - 16, 1, INK, 2);
  block(x + 8, cy + 2, body, w - 16, 1, INK, 2);
}
function artRefinery(x, y, w, h) {
  fillRect(x, y, w, h, [40, 32, 30]);
  const base = y + h;
  fillRect(x + 10, base - 34, 16, 34, [20, 18, 16]);
  fillRect(x + 34, base - 44, 14, 44, [20, 18, 16]);
  fillRect(x + 56, base - 28, 20, 28, [20, 18, 16]);
  disc(x + 68, base - 30, 12, [20, 18, 16]); // storage tank
  fillRect(x + 110, base - 40, 12, 40, [20, 18, 16]);
  fillRect(x + 130, base - 26, 18, 26, [20, 18, 16]);
  disc(x + 150, base - 28, 11, [20, 18, 16]);
  flame(x + 42, base - 46, 12); flame(x + 116, base - 42, 10); flame(x + 158, base - 30, 9);
  drawText(x + 6, y + h - 11, "BANGKOK REFINERY, IN FLAMES", 1, [255, 220, 180]);
}
function artChess(x, y, w, h) {
  fillRect(x, y, w, h, [30, 36, 60]);
  const bx = x + 8, by = y + 1, cell = 7;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++)
    fillRect(bx + c * cell, by + r * cell, cell, cell, (r + c) % 2 ? [240, 225, 200] : [60, 50, 40]);
  const pieces = [[0, 0, 0], [1, 0, 0], [4, 0, 0], [7, 0, 0], [2, 1, 0], [5, 1, 0], [0, 7, 1], [3, 7, 1], [4, 7, 1], [7, 7, 1], [2, 6, 1], [5, 6, 1], [2, 3, 1], [5, 4, 0]];
  for (const [c, r, wht] of pieces) disc(bx + c * cell + 3, by + r * cell + 3, 3, wht ? [250, 250, 250] : [15, 15, 15]);
  drawText(bx + 66, by + 6, "GAME 3", 1, [255, 255, 255]);
  drawText(bx + 66, by + 18, "MARATHON", 1, [255, 255, 255]);
  drawText(bx + 66, by + 30, "DRAW", 1, [255, 255, 255]);
  drawText(bx + 66, by + 44, "GENEVA", 1, [200, 200, 210]);
}
function artMissile(x, y, w, h) {
  for (let j = 0; j < h; j++) hline(x, y + j, w, [24 + j, 34 + j, 66 + j]);
  const mx = x + Math.round(w * 0.30), base = y + h;
  fillRect(x, base - 7, w, 7, [18, 18, 22]); // ground
  fillRect(mx - 4, y + 6, 8, 30, [240, 240, 240]); // missile body
  disc(mx, y + 6, 4, [200, 40, 30]); // nose
  fillRect(mx - 8, y + 30, 4, 6, [200, 200, 200]); // fins
  fillRect(mx + 4, y + 30, 4, 6, [200, 200, 200]);
  flame(mx, y + 42, 8);
  disc(mx + 12, y + 50, 6, [200, 196, 188]); // smoke trail
  disc(mx + 24, y + 54, 7, [180, 176, 168]);
  fillRect(x + Math.round(w * 0.62), base - 20, 44, 13, [28, 30, 48]); // low skyline
  fillRect(x + Math.round(w * 0.80), base - 14, 30, 7, [28, 30, 48]);
  // no bottom caption here: the flame/smoke use the full height (headline below names it)
}
function drawHeroes() {
  const y = 388, h = 168, w = 317;
  heroPanel(28, y, w, h, artRefinery, "MASSIVE FIRE AT BANGKOK OIL REFINERY", "SEVERAL PEOPLE ARE INJURED IN THE BLAZE. BANGCHAK SHUTS ALL UNITS AT THE REFINERY.");
  heroPanel(353, y, w, h, artChess, "GUKESH VS SINDAROV GAME 3 ENDS IN MARATHON DRAW", "THE WORLD CHESS CHAMPIONSHIP 2026 MATCH IN GENEVA STAYS LEVEL AFTER A LONG THIRD GAME.");
  heroPanel(678, y, w, h, artMissile, "US ARMY LAUNCHES FIRST HYPERSONIC DARK EAGLE MISSILES", "THE ARMY FIRES ITS FIRST GROUP OF HYPERSONIC DARK EAGLE MISSILES.");
}

// ---- Wire columns ----
const WIRE = [
  ["GAZA", "HAMAS WEIGHS ITS RESPONSE AFTER THE LATEST KILLINGS IN GAZA."],
  ["GAZA", "ISRAEL KILLS 10 PEOPLE IN GAZA, REUTERS REPORTS."],
  ["UNITED KINGDOM", "NET MIGRATION FALLS TO ITS LOWEST LEVEL SINCE 1997, EXCLUDING THE PANDEMIC."],
  ["NORTH KOREA", "KIM VOWS TO BUILD MORE NUCLEAR WEAPONS AFTER IGNORING TRUMP'S OVERTURE."],
  ["SOUTH AFRICA", "RAMAPHOSA WINS A COURT BID TO OVERTURN THE IMPEACHMENT REPORT."],
  ["SPAIN", "A DIESEL TANKER CARRYING UP TO 7,000 TONNES CAPSIZES NEAR IBIZA, KILLING ONE."],
  ["UNITED STATES", "TRUMP SEEKS A PROBE INTO ALLEGED 'FAKE' US GDP FIGURES."],
  ["UNITED STATES", "US GROWTH IS REVISED UP TO 4.3% AS TRUMP QUESTIONS THE FIGURES."],
  ["FRANCE", "GERARD DEPARDIEU IS TO STAND TRIAL OVER AN ALLEGED RAPE OF AN ACTRESS IN 2018."],
  ["RUSSIA", "AN OIL FACILITY IS REPORTEDLY ON FIRE IN BASHKORTOSTAN."],
  ["RUSSIA", "A SECOND OIL FACILITY IS REPORTEDLY ON FIRE IN SAMARA OBLAST."],
  ["UNITED STATES", "THANKSGIVING WEATHER DISRUPTS TRAVEL, DELAYING MORE THAN 6,000 FLIGHTS."],
  ["INDIA-CHINA", "BORDER AREAS REMAIN 'GENERALLY STABLE', CHINA SAYS."],
  ["TECHNOLOGY", "ANTHROPIC'S CLAUDE NOW LETS YOU TURN ARTIFACTS INTO APPS."],
  ["SPACE", "NEW EVIDENCE RAISES THE POSSIBILITY OF A GIANT PLANET BEYOND NEPTUNE."],
  ["TENNIS", "JANNIK SINNER IS OUT OF THE AUSTRALIAN OPEN 2027 WITH A KNEE INJURY."],
  ["INDIA", "CONSTITUTION DAY 2026 IS MARKED ACROSS INDIA."],
  ["INDIA", "TATA TRUSTS TO MOVE THE HIGH COURT OVER THE CHANDRASEKARAN REAPPOINTMENT."],
  ["INDIA", "THE CABINET APPROVES A RS 11,000 CRORE SCHEME FOR CONSTRUCTION EQUIPMENT."],
  ["UNITED STATES", "MUSK SAYS EVERY CHILD IN THE US WILL GET TWO SPACEX SHARES."],
];
function drawWire() {
  drawText(28, 570, "MORE OF THE DAY \u00B7 THE WIRE IN BRIEF", 1, RED);
  hline(28, 584, 968, INK, 1);
  const cols = [[], [], []];
  WIRE.forEach((b, i) => cols[i % 3].push(b));
  const xs = [28, 353, 678];
  // Justify every column to the same bottom edge (yT) so the wire fills
  // the page down to the ticker: the leftover space becomes inter-item
  // spacing, spread evenly inside each column. Text is untouched.
  const y0 = 594, yT = 934, baseGap = 8;
  cols.forEach((col, ci) => {
    const lines = col.map(([, body]) => wrap(body, 310, 1).length);
    const natural = lines.reduce((s, l) => s + 10 + l * 9, 0) + (col.length - 1) * baseGap;
    const extra = yT - y0 - natural;
    const per = Math.floor(extra / (col.length - 1));
    const rem = extra % (col.length - 1);
    let y = y0;
    col.forEach(([tag, body], i) => {
      drawText(xs[ci], y, tag, 1, RED);
      y = block(xs[ci], y + 10, body, 310, 1, INK, 2);
      if (i < col.length - 1) y += baseGap + per + (i < rem ? 1 : 0);
    });
  });
}

// ---- Ticker + footer ----
function drawTickerFooter() {
  const items = [
    "BANGKOK REFINERY FIRE INJURES SEVERAL",
    "CHESS TITLE MATCH LEVEL AFTER GAME 3",
    "DARK EAGLE HYPERSONIC LAUNCH",
    "UK MIGRATION LOWEST SINCE 1997",
    "KIM VOWS MORE NUCLEAR WEAPONS",
    "6,000+ THANKSGIVING FLIGHTS DELAYED",
    "SINNER OUT OF AUSTRALIAN OPEN 2027",
    "EVERY US CHILD TO GET TWO SPACEX SHARES",
  ];
  const s = "ALSO TODAY: " + items.join(" \u2022 ");
  block(28, 946, s, 968, 1, INK, 2);
  hline(28, 980, 968, INK, 1);
  const f = "DRAWN BY A PROGRAM IN ONE FILE \u00B7 SOURCES: THE DAY'S WIRES, 27 NOV 2026 \u00B7 NO PHOTOGRAPHS";
  drawText((W - textW(f, 1)) / 2, 992, f, 1, GREY);
}

// ---- Main (Pass 1: masthead + lead + right rail only) ----
function main() {
  drawMasthead();
  drawLead();
  drawRightRail();
  drawHeroes();
  drawWire();
  drawTickerFooter();
  const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/entry.png`, encodePNG());
}
main();
