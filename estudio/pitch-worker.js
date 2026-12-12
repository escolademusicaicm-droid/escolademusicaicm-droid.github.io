/* Estúdio ICM · mudança de tom sem mudar a velocidade (phase vocoder + reamostragem) */
const N = 2048, HA = 512;
const win = new Float32Array(N);
for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);

// FFT radix-2 in-place
const LOG = Math.log2(N), rev = new Uint32Array(N), cosT = new Float32Array(N / 2), sinT = new Float32Array(N / 2);
for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < LOG; b++) r = (r << 1) | ((i >> b) & 1); rev[i] = r; }
for (let i = 0; i < N / 2; i++) { cosT[i] = Math.cos(2 * Math.PI * i / N); sinT[i] = Math.sin(2 * Math.PI * i / N); }
function fft(re, im, inv) {
  for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let size = 2; size <= N; size <<= 1) {
    const half = size >> 1, step = N / size;
    for (let i = 0; i < N; i += size) {
      for (let j = 0, k = 0; j < half; j++, k += step) {
        const wr = cosT[k], wi = inv ? sinT[k] : -sinT[k];
        const a = i + j, b = a + half;
        const tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
    }
  }
}

function stretch(x, r, report) {
  const HS = Math.round(HA * r), ratio = HS / HA;
  const pad = new Float32Array(x.length + 2 * N); pad.set(x, N);
  const frames = Math.floor((pad.length - N) / HA) + 1;
  const outLen = (frames - 1) * HS + N;
  const y = new Float32Array(outLen), wsum = new Float32Array(outLen);
  const re = new Float32Array(N), im = new Float32Array(N);
  const bins = N / 2 + 1, lastPh = new Float32Array(bins), sumPh = new Float32Array(bins);
  const TWO_PI = 2 * Math.PI;
  for (let f = 0; f < frames; f++) {
    const off = f * HA;
    for (let i = 0; i < N; i++) { re[i] = pad[off + i] * win[i]; im[i] = 0; }
    fft(re, im, false);
    for (let k = 0; k < bins; k++) {
      const mag = Math.hypot(re[k], im[k]), ph = Math.atan2(im[k], re[k]);
      const omega = TWO_PI * k * HA / N;
      if (f === 0) sumPh[k] = ph;
      else {
        let d = ph - lastPh[k] - omega;
        d -= TWO_PI * Math.round(d / TWO_PI);
        sumPh[k] += (omega + d) * ratio;
      }
      lastPh[k] = ph;
      re[k] = mag * Math.cos(sumPh[k]); im[k] = mag * Math.sin(sumPh[k]);
    }
    for (let k = 1; k < N / 2; k++) { re[N - k] = re[k]; im[N - k] = -im[k]; }
    fft(re, im, true);
    const o = f * HS;
    for (let i = 0; i < N; i++) { y[o + i] += re[i] / N * win[i]; wsum[o + i] += win[i] * win[i]; }
    if ((f & 255) === 0) report(f / frames);
  }
  for (let i = 0; i < outLen; i++) if (wsum[i] > 1e-3) y[i] /= wsum[i];
  // tira o preenchimento inicial (N amostras do original = N*ratio no esticado)
  return { y, start: Math.round(N * ratio), ratio };
}

function pitchShift(x, semis, report) {
  if (!semis) return x.slice();
  const r = Math.pow(2, semis / 12);
  const { y, start, ratio } = stretch(x, r, report);
  // reamostra: anda no sinal esticado em passos de "ratio" para voltar à duração original
  const out = new Float32Array(x.length);
  for (let i = 0; i < out.length; i++) {
    const p = start + i * ratio, j = Math.floor(p), fr = p - j;
    const a = y[j] || 0, b = y[j + 1] || 0;
    out[i] = a + (b - a) * fr;
  }
  // evita estouro
  let peak = 0; for (let i = 0; i < out.length; i++) { const v = Math.abs(out[i]); if (v > peak) peak = v; }
  if (peak > 0.99) { const g = 0.99 / peak; for (let i = 0; i < out.length; i++) out[i] *= g; }
  return out;
}

self.onmessage = e => {
  const { channels, semis } = e.data;
  const outs = [];
  channels.forEach((ch, ci) => {
    outs.push(pitchShift(ch, semis, p => self.postMessage({ progress: (ci + p) / channels.length })));
  });
  self.postMessage({ done: true, channels: outs }, outs.map(c => c.buffer));
};
