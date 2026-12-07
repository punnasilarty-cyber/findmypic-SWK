// The poster is drawn here, once, so the screen, the printout and the PNG are the same picture.
// Coordinates are on a 1000 x 1414 sheet (A4), drawn at 200 dpi.
const canvas = document.getElementById('poster');
const W = 1000;
const H = 1414;
canvas.width = 1654;
canvas.height = 2339;
const g = canvas.getContext('2d');
g.scale(canvas.width / W, canvas.height / H);

const GOLD = '#f7c600';
const INK = '#0a0a12';

const picture = async (src) => {
  // anonymous: a photo from storage must not taint the canvas, or it could not be saved
  const img = Object.assign(new Image(), { crossOrigin: 'anonymous', src });
  await img.decode();
  return img;
};
const font = (file, weight) => new FontFace('Seed', `url(fonts/${file}) format('woff2')`, { weight }).load().then((f) => document.fonts.add(f));
const [logo, qr] = await Promise.all([
  picture('logo-cut.png'),
  picture('qr.svg'),
  font('LINESeedSansTH_W_Rg.woff2', '400'),
  font('LINESeedSansTH_W_Bd.woff2', '700'),
]);

// the drawn cards of the home page (tools/story_art.py), until this school has photos it may show
const sheet = await picture('story-sheet.jpg');
const photos = [0, 1, 2, 3, 4, 8].map((i) => {
  const card = Object.assign(document.createElement('canvas'), { width: 384, height: 512 });
  card.getContext('2d').drawImage(sheet, (i % 8) * 256, Math.floor(i / 8) * 256, 256, 256, 0, 0, 384, 512);
  return card;
});

const box = (x, y, w, h, r, fill, stroke, line = 2) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.lineWidth = line;
    g.strokeStyle = stroke;
    g.stroke();
  }
};
const say = (text, x, y, size, color = '#fff', weight = 700, align = 'center') => {
  g.font = `${weight} ${size}px Seed, 'Leelawadee UI', sans-serif`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.fillText(text, x, y);
};
const glow = (x, y, r, color) => {
  const fill = g.createRadialGradient(x, y, 0, x, y, r);
  fill.addColorStop(0, color);
  fill.addColorStop(1, 'transparent');
  g.fillStyle = fill;
  g.fillRect(0, 0, W, H);
};
// corner brackets, the mark of "a face was found here"
const brackets = (x, y, w, h, arm, line) => {
  g.lineWidth = line;
  g.strokeStyle = GOLD;
  g.lineCap = 'round';
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    g.beginPath();
    g.moveTo(cx + dx * arm, cy);
    g.lineTo(cx, cy);
    g.lineTo(cx, cy + dy * arm);
    g.stroke();
  }
};

// --- space ---
g.fillStyle = INK;
g.fillRect(0, 0, W, H);
glow(500, 790, 620, 'rgba(247, 198, 0, 0.30)');
glow(80, 180, 520, 'rgba(96, 70, 190, 0.42)');
glow(950, 1180, 520, 'rgba(30, 110, 190, 0.34)');

// light rays out of the code
g.save();
g.translate(500, 790);
for (let i = 0; i < 36; i++) {
  g.rotate(Math.PI / 18);
  const ray = g.createLinearGradient(0, 0, 760, 0);
  ray.addColorStop(0.2, 'rgba(255, 214, 60, 0.11)');
  ray.addColorStop(1, 'transparent');
  g.fillStyle = ray;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(760, -24);
  g.lineTo(760, 24);
  g.fill();
}
g.restore();

// the same stars every time
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 420; i++) {
  g.fillStyle = `rgba(255, ${230 + random() * 25 | 0}, ${180 + random() * 75 | 0}, ${0.25 + random() * 0.65})`;
  g.beginPath();
  g.arc(random() * W, random() * H, random() ** 3 * 2.6 + 0.4, 0, Math.PI * 2);
  g.fill();
}
for (const [rx, ry, turn, alpha] of [[480, 190, -0.22, 0.5], [540, 250, 0.18, 0.28]]) {
  g.beginPath();
  g.ellipse(500, 800, rx, ry, turn, 0, Math.PI * 2);
  g.lineWidth = 1.6;
  g.strokeStyle = `rgba(247, 198, 0, ${alpha})`;
  g.stroke();
}

// activity cards drifting by
[[116, 132, -0.15], [884, 132, 0.14], [128, 662, -0.12], [872, 650, 0.13], [126, 928, 0.1], [874, 938, -0.11]].forEach(([x, y, turn], i) => {
  const photo = photos[i];
  if (!photo) return;
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.shadowColor = 'rgba(0, 0, 0, 0.65)';
  g.shadowBlur = 40;
  g.shadowOffsetY = 20;
  box(-108, -83, 216, 166, 10, '#fbf9f1');
  g.shadowColor = 'transparent';
  // fill the frame, cutting what does not fit
  const scale = Math.max(200 / photo.width, 150 / photo.height);
  const [w, h] = [200 / scale, 150 / scale];
  g.drawImage(photo, (photo.width - w) / 2, (photo.height - h) / 2, w, h, -100, -75, 200, 150);
  g.restore();
});

// --- words ---
g.shadowColor = 'rgba(247, 198, 0, 0.7)';
g.shadowBlur = 50;
g.fillStyle = GOLD;
g.beginPath();
g.arc(500, 116, 72, 0, Math.PI * 2);
g.fill();
g.shadowColor = 'transparent';
g.drawImage(logo, 438, 54, 124, 124);

say('โรงเรียนสุรวิทยาคาร', 500, 230, 28, '#e9e7f2', 400);
say('ในรูปกิจกรรม', 500, 330, 80);
const gold = g.createLinearGradient(0, 350, 0, 460);
gold.addColorStop(0, '#fff1a8');
gold.addColorStop(0.55, GOLD);
gold.addColorStop(1, '#d99400');
g.shadowColor = 'rgba(247, 198, 0, 0.65)';
g.shadowBlur = 60;
say('มีคุณอยู่ไหม?', 500, 450, 118, gold);
g.shadowColor = 'transparent';
say('เลือกรูปหน้าของคุณ ให้ระบบช่วยหาในรูปกิจกรรม', 500, 520, 31, '#e9e7f2', 400);

// --- the code ---
g.shadowColor = 'rgba(247, 198, 0, 0.75)';
g.shadowBlur = 80;
box(295, 585, 410, 410, 28, '#fff');
g.shadowColor = 'transparent';
g.imageSmoothingEnabled = false;
g.drawImage(qr, 310, 600, 380, 380);
g.imageSmoothingEnabled = true;
brackets(265, 555, 470, 470, 70, 11);

// how to use it: point a camera at the code. Nothing here may look like a button to press.
g.font = `700 56px Seed, 'Leelawadee UI', sans-serif`;
const wide = g.measureText('สแกน QR นี้').width;
const left = 500 - (84 + wide) / 2;
box(left, 1044, 60, 104, 12, null, '#fff', 4);
box(left + 22, 1052, 16, 4, 2, '#fff');
brackets(left + 13, 1075, 34, 34, 9, 3.5);
box(left + 9, 1091, 42, 3, 1.5, GOLD);
say('สแกน QR นี้', left + 84, 1096, 56, GOLD, 700, 'left');
say('ใช้กล้องมือถือส่อง', left + 84, 1138, 28, '#fff', 400, 'left');
// an arrow from the words up to the code
g.fillStyle = GOLD;
for (const x of [left - 46, left + 84 + wide + 46]) {
  g.beginPath();
  g.moveTo(x, 1054);
  g.lineTo(x + 24, 1088);
  g.lineTo(x + 9, 1088);
  g.lineTo(x + 9, 1138);
  g.lineTo(x - 9, 1138);
  g.lineTo(x - 9, 1088);
  g.lineTo(x - 24, 1088);
  g.fill();
}
say('หรือพิมพ์ในเบราว์เซอร์ punnasilarty-cyber.github.io/findmypic-SWK', 500, 1188, 22, '#d6d3e4', 400);

// --- what happens next: plain words, no boxes ---
[['สแกน QR', 'ด้วยกล้องมือถือ'], ['เข้าสู่ระบบ', 'ด้วย Google'], ['เลือกรูปหน้า', 'แล้วดูรูปของคุณ']].forEach(([a, b], i) => {
  const x = 80 + i * 300;
  say(String(i + 1), x + 20, 1280, 64, GOLD);
  say(a, x + 56, 1250, 25, '#fff', 700, 'left');
  say(b, x + 56, 1284, 21, '#d6d3e4', 400, 'left');
});

say('รูปหน้าที่ใช้ค้นไม่ถูกอัปโหลด · สแกนจาก LINE ให้กด "เปิดในเบราว์เซอร์"', 500, 1350, 21, '#e9e7f2', 400);
say('FindMyPic SWK · นักเรียนจัดทำ อยู่ระหว่างรอโรงเรียนอนุมัติ', 500, 1384, 18, GOLD, 400);

const save = document.getElementById('save');
save.disabled = false;
save.onclick = () => canvas.toBlob((blob) => {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'findmypic-swk-poster.png' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}, 'image/png');
