/**
 * Nhạc nền màn đua: một vòng hợp âm nhịp nhanh tự tổng hợp bằng WebAudio
 * (không cần file nhạc). Bật/tắt bằng nút trên màn chiếu.
 */

let ctx: AudioContext | null = null;
let hen: ReturnType<typeof setInterval> | null = null;
let buoc = 0;

// La thứ – Fa – Đô – Sol, mỗi hợp âm 4 nốt rải
const VONG = [
  [220, 261.63, 329.63, 440],
  [174.61, 220, 261.63, 349.23],
  [261.63, 329.63, 392, 523.25],
  [196, 246.94, 293.66, 392],
];

function not(freq: number, luc: number, dai: number, am: number, kieu: OscillatorType) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = kieu;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, luc);
  g.gain.linearRampToValueAtTime(am, luc + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, luc + dai);
  o.connect(g).connect(ctx.destination);
  o.start(luc);
  o.stop(luc + dai + 0.05);
}

export function batNhac() {
  if (hen) return;
  ctx ??= new AudioContext();
  void ctx.resume();
  const nhip = 0.18;
  hen = setInterval(() => {
    if (!ctx) return;
    const t = ctx.currentTime + 0.05;
    const hop = VONG[Math.floor(buoc / 8) % VONG.length];
    not(hop[buoc % 4], t, nhip * 0.9, 0.05, "triangle");
    if (buoc % 4 === 0) not(hop[0] / 2, t, nhip * 3.5, 0.07, "sine");
    buoc++;
  }, 180);
}

export function tatNhac() {
  if (hen) clearInterval(hen);
  hen = null;
}

/** Tiếng "ting" khi có người vượt lên / về đích. */
export function ting() {
  if (!ctx) return;
  const t = ctx.currentTime + 0.02;
  not(880, t, 0.25, 0.08, "sine");
  not(1318.5, t + 0.08, 0.3, 0.06, "sine");
}
