// Canvas fish portraits: each species gets its body plan, colours, stripes,
// whiskers or sail fin, drawn swimming with a tail-beat. No image assets.
export function drawFish(c, sp, x, y, len, dir = 1, t = 0, opts = {}) {
  const h = len * (sp.shape === 'round' ? 0.62 : sp.shape === 'deep' ? 0.5 : sp.shape === 'long' ? 0.24 : sp.shape === 'cat' ? 0.4 : 0.34);
  const wag = Math.sin(t * 7 + (opts.phase || 0)) * len * 0.06;
  c.save(); c.translate(x, y); c.scale(dir, 1);
  if (opts.shadow) { c.fillStyle = 'rgba(4,40,60,.25)'; c.beginPath(); c.ellipse(0, h * 0.75, len * 0.55, h * 0.22, 0, 0, 7); c.fill(); }
  // tail
  c.fillStyle = sp.fin;
  c.beginPath(); c.moveTo(-len * 0.42, 0);
  c.quadraticCurveTo(-len * 0.68, -h * 0.55 + wag, -len * 0.72, -h * 0.62 + wag);
  c.quadraticCurveTo(-len * 0.6, wag * 0.4, -len * 0.72, h * 0.62 + wag);
  c.quadraticCurveTo(-len * 0.62, h * 0.4, -len * 0.42, 0); c.fill();
  // body
  const g = c.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, sp.body); g.addColorStop(0.55, sp.body); g.addColorStop(1, sp.belly);
  c.fillStyle = g; c.beginPath();
  c.moveTo(len * 0.5, 0);
  c.quadraticCurveTo(len * 0.28, -h * 0.52, -len * 0.1, -h * 0.46);
  c.quadraticCurveTo(-len * 0.44, -h * 0.3, -len * 0.46, 0);
  c.quadraticCurveTo(-len * 0.44, h * 0.32, -len * 0.08, h * 0.46);
  c.quadraticCurveTo(len * 0.3, h * 0.5, len * 0.5, 0); c.fill();
  // back stripe / spots
  c.save(); c.clip();
  c.fillStyle = sp.stripe; c.globalAlpha = 0.75;
  if (sp.id === 'perch' || sp.id === 'bluegill') {
    for (let i = 0; i < 5; i++) { c.save(); c.translate(len * (0.28 - i * 0.16), 0); c.rotate(0.25); c.fillRect(-len * 0.035, -h * 0.55, len * 0.07, h * 1.1); c.restore(); }
  } else if (sp.shape === 'long') {
    for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(len * (0.35 - i * 0.1), (i % 2 ? -1 : 1) * h * 0.16, len * 0.045, h * 0.13, 0, 0, 7); c.fill(); }
  } else {
    c.beginPath(); c.ellipse(0, -h * 0.18, len * 0.5, h * 0.17, 0, 0, 7); c.fill();
    c.globalAlpha = 0.5;
    for (let i = 0; i < 14; i++) { const px = len * (0.38 - (i * 37 % 80) / 100), py = -h * 0.3 + ((i * 53) % 60) / 100 * h; c.beginPath(); c.arc(px, py, Math.max(1.4, len * 0.016), 0, 7); c.fill(); }
  }
  c.restore();
  // dorsal fin (grayling gets a sail)
  c.fillStyle = sp.fin; c.globalAlpha = 0.92; c.beginPath();
  if (sp.id === 'grayling') { c.moveTo(len * 0.18, -h * 0.42); c.quadraticCurveTo(-len * 0.05, -h * 1.25, -len * 0.34, -h * 0.4); }
  else { c.moveTo(len * 0.12, -h * 0.46); c.quadraticCurveTo(-len * 0.08, -h * 0.85, -len * 0.3, -h * 0.42); }
  c.quadraticCurveTo(-len * 0.05, -h * 0.34, len * 0.12, -h * 0.46); c.fill(); c.globalAlpha = 1;
  // pectoral fin, gill, eye, mouth
  c.fillStyle = sp.fin; c.beginPath(); c.ellipse(len * 0.16, h * 0.22, len * 0.13, h * 0.16, 0.7 + wag * 0.01, 0, 7); c.fill();
  c.strokeStyle = 'rgba(20,40,50,.35)'; c.lineWidth = Math.max(1, len * 0.014);
  c.beginPath(); c.arc(len * 0.24, 0, h * 0.42, -1.1, 1.1); c.stroke();
  const open = opts.mouth || 0;
  c.fillStyle = '#5e2b2b'; c.beginPath(); c.ellipse(len * 0.48, h * 0.05, len * 0.045 + open * len * 0.03, h * 0.06 + open * h * 0.16, 0, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(len * 0.33, -h * 0.16, Math.max(2, len * 0.045), 0, 7); c.fill();
  c.fillStyle = '#14222c'; c.beginPath(); c.arc(len * 0.345, -h * 0.16, Math.max(1.2, len * 0.026), 0, 7); c.fill();
  if (sp.shape === 'cat') { // whiskers
    c.strokeStyle = sp.belly; c.lineWidth = Math.max(1, len * 0.012);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      c.beginPath(); c.moveTo(len * 0.46, h * 0.08 * s);
      c.quadraticCurveTo(len * 0.66, h * (0.1 + i * 0.16) * s, len * 0.82, h * (0.02 + i * 0.3) * s + wag * 0.3); c.stroke();
    }
    if (sp.id === 'boss') { c.fillStyle = '#ffd76a'; c.beginPath(); c.arc(len * 0.2, -h * 0.62, len * 0.05, 0, 7); c.fill();
      c.strokeStyle = '#ffd76a'; c.beginPath(); c.moveTo(len * 0.2, -h * 0.42); c.lineTo(len * 0.2, -h * 0.57); c.stroke(); }
  }
  c.restore();
}

export function drawAngler(c, x, y, t, rodBend = 0, casting = 0) {
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(4, 4, 34, 8, 0, 0, 7); c.fill();
  // legs + boots
  c.strokeStyle = '#4a5d3a'; c.lineWidth = 11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -52); c.lineTo(-12, -4); c.moveTo(2, -52); c.lineTo(16, -4); c.stroke();
  c.fillStyle = '#33302a'; c.fillRect(-24, -8, 22, 8); c.fillRect(8, -8, 22, 8);
  // jacket body, leaning with the fight
  c.save(); c.rotate(-rodBend * 0.12);
  c.fillStyle = '#e2672e'; c.beginPath(); c.roundRect(-17, -108, 36, 60, 13); c.fill();
  c.fillStyle = '#c6531f'; c.fillRect(-17, -66, 36, 9);
  c.fillStyle = '#f2c49b'; c.beginPath(); c.arc(3, -122, 15, 0, 7); c.fill(); // head
  c.fillStyle = '#2e6b4f'; c.beginPath(); c.ellipse(3, -133, 24, 7, -0.06, 0, 7); c.fill(); // hat brim
  c.beginPath(); c.arc(3, -134, 14, Math.PI, 0); c.fill();
  c.fillStyle = '#14222c'; c.beginPath(); c.arc(11, -121, 2.2, 0, 7); c.fill();
  c.strokeStyle = '#8a5a3a'; c.lineWidth = 2; c.beginPath(); c.arc(10, -113, 5, 0.2, 2.2); c.stroke();
  // arms to rod grip
  const swing = casting > 0 ? Math.sin(casting * Math.PI) * -0.9 : 0;
  c.strokeStyle = '#e2672e'; c.lineWidth = 10;
  c.beginPath(); c.moveTo(8, -96); c.quadraticCurveTo(30, -88 + swing * 22, 44, -80 + swing * 34); c.stroke();
  c.beginPath(); c.moveTo(4, -90); c.quadraticCurveTo(24, -76, 36, -72 + swing * 26); c.stroke();
  c.restore();
  // rod: grip at (40,-78), tip bends toward the fish under load
  const tipX = 40 + 150 - rodBend * 58, tipY = -78 - 118 + rodBend * 66 + casting * -30;
  c.strokeStyle = '#6e4a26'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(28, -68); c.lineTo(46, -82); c.stroke();
  c.strokeStyle = '#3c4a3a'; c.lineWidth = 3.4;
  c.beginPath(); c.moveTo(44, -81);
  c.quadraticCurveTo(44 + 95, -81 - 92 + rodBend * 30, tipX, tipY); c.stroke();
  c.fillStyle = '#c9a227'; c.beginPath(); c.arc(38, -70, 7, 0, 7); c.fill(); // reel
  c.fillStyle = '#8a6d14'; c.beginPath(); c.arc(38, -70, 3, 0, 7); c.fill();
  c.restore();
  return { tipX: x + tipX, tipY: y + tipY };
}

export function drawTree(c, x, y, s, t, hue = '#4c7d3c') {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.strokeStyle = '#6e4a26'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(3, -34, 0, -58); c.stroke();
  const sway = Math.sin(t * 0.9 + x) * 2;
  for (const [dx, dy, r] of [[0, -78, 30], [-24, -60, 21], [24, -62, 22], [0, -56, 24]]) {
    c.fillStyle = hue; c.beginPath(); c.arc(dx + sway, dy, r, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,220,.16)'; c.beginPath(); c.arc(dx + sway - r * 0.3, dy - r * 0.35, r * 0.55, 0, 7); c.fill();
  }
  c.restore();
}
