/** The icon of the app: the sign of the game with the spire of the tower. Open tools/icon.html with `npm run dev` to draw it again. */
const CORAL = '#ff5470', AMBER = '#ffc46b', VIOLET = '#b26bff';

function tube(c, color, width, path) {
  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = c.shadowColor = color;
  c.lineWidth = width;
  for (const [blur, alpha] of [[90, 0.55], [36, 0.8], [0, 1]]) { c.shadowBlur = blur * c.getTransform().a; c.globalAlpha = alpha; path(); c.stroke(); }
  c.globalAlpha = 0.85; c.shadowBlur = 0; c.strokeStyle = '#fff3e6'; c.lineWidth = width * 0.3; path(); c.stroke();
  c.restore();
}
function lines(c, ...points) { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); }

/** `scale` below 1 leaves the edge free: Android cuts maskable icons into circles and other shapes. */
export function drawIcon(c, size, scale = 1) {
  c.setTransform(size / 1000, 0, 0, size / 1000, 0, 0);
  const night = c.createLinearGradient(0, 0, 0, 1000);
  night.addColorStop(0, '#2a1458'); night.addColorStop(0.55, '#150d38'); night.addColorStop(1, '#0b0a1f');
  c.fillStyle = night; c.fillRect(0, 0, 1000, 1000);
  const warm = c.createRadialGradient(500, 480, 0, 500, 480, 560);
  warm.addColorStop(0, 'rgba(255,84,112,.42)'); warm.addColorStop(1, 'rgba(255,84,112,0)');
  c.fillStyle = warm; c.fillRect(0, 0, 1000, 1000);
  c.translate(500, 500); c.scale(scale, scale); c.translate(-500, -500);
  // The board at the bottom, the spire on it, platforms inside.
  c.fillStyle = '#0c0822'; c.beginPath(); c.rect(150, 735, 700, 150); c.fill();
  tube(c, VIOLET, 34, () => { c.beginPath(); c.moveTo(190, 735); c.arcTo(850, 735, 850, 885, 40); c.arcTo(850, 885, 150, 885, 40); c.arcTo(150, 885, 150, 735, 40); c.arcTo(150, 735, 850, 735, 40); c.closePath(); });
  for (const x of [270, 385, 500, 615, 730]) { c.fillStyle = c.shadowColor = AMBER; c.shadowBlur = 40 * c.getTransform().a; c.beginPath(); c.arc(x, 810, 22, 0, 7); c.fill(); }
  c.shadowBlur = 0;
  tube(c, CORAL, 62, () => lines(c, [215, 640], [350, 310], [500, 120], [650, 310], [785, 640]));
  tube(c, AMBER, 56, () => { c.beginPath(); for (const [y, a, b] of [[348, 440, 575], [484, 385, 530], [620, 440, 640]]) { c.moveTo(a, y); c.lineTo(b, y); } });
}
