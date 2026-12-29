// Görseli modele hazırlar ve modeli tarayıcı içinde çalıştırır (Web Worker).
import * as ort from './ort/ort.wasm.min.mjs';
ort.env.wasm.wasmPaths = new URL('./ort/', import.meta.url).href;
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;

const KISA = 440, KIRP = 384;
const ORT = [0.485, 0.456, 0.406], SAPMA = [0.229, 0.224, 0.225];

// Pillow'un "bilinear" küçültmesinin aynısı: eğitimdekiyle birebir aynı görüntüyü vermek için.
function agirliklar(giris, cikis) {
  const olcek = giris / cikis, yay = Math.max(olcek, 1), liste = [];
  for (let i = 0; i < cikis; i++) {
    const m = (i + 0.5) * olcek;
    const bas = Math.max(0, Math.floor(m - yay + 0.5)), son = Math.min(giris, Math.floor(m + yay + 0.5));
    const w = new Float32Array(son - bas); let t = 0;
    for (let x = bas; x < son; x++) { const v = Math.max(0, 1 - Math.abs((x + 0.5 - m) / yay)); w[x - bas] = v; t += v; }
    for (let k = 0; k < w.length; k++) w[k] /= t;
    liste.push([bas, w]);
  }
  return liste;
}

export function hazirla({ data, width: W, height: H }) {
  const k = W <= H ? [KISA, Math.trunc(KISA * H / W)] : [Math.trunc(KISA * W / H), KISA];
  const [w2, h2] = k, sol = Math.round((w2 - KIRP) / 2), ust = Math.round((h2 - KIRP) / 2);
  const ax = agirliklar(W, w2).slice(sol, sol + KIRP), ay = agirliklar(H, h2).slice(ust, ust + KIRP);
  const y0 = ay[0][0], y1 = ay[KIRP - 1][0] + ay[KIRP - 1][1].length;
  const ara = new Uint8ClampedArray((y1 - y0) * KIRP * 3);
  for (let y = y0; y < y1; y++) for (let x = 0; x < KIRP; x++) {
    const [b, w] = ax[x]; let r = 0, g = 0, m = 0, p = (y * W + b) * 4;
    for (let i = 0; i < w.length; i++, p += 4) { r += data[p] * w[i]; g += data[p + 1] * w[i]; m += data[p + 2] * w[i]; }
    const o = ((y - y0) * KIRP + x) * 3; ara[o] = r; ara[o + 1] = g; ara[o + 2] = m;
  }
  const cik = new Float32Array(3 * KIRP * KIRP);
  for (let y = 0; y < KIRP; y++) {
    const [b, w] = ay[y];
    for (let x = 0; x < KIRP; x++) for (let c = 0; c < 3; c++) {
      let t = 0; for (let i = 0; i < w.length; i++) t += ara[((b - y0 + i) * KIRP + x) * 3 + c] * w[i];
      cik[c * KIRP * KIRP + y * KIRP + x] = (Math.min(255, Math.max(0, Math.round(t))) / 255 - ORT[c]) / SAPMA[c];
    }
  }
  return cik;
}

let ayar, oturum;
export async function yukle() {
  ayar = await (await fetch(new URL('./ayar.json', import.meta.url), { cache: 'no-cache' })).json();
  const y = await fetch(new URL(ayar.dosya, import.meta.url));
  if (!y.ok) throw new Error('Model dosyası indirilemedi (' + y.status + ')');
  const toplam = +y.headers.get('content-length') || 0, parca = []; let inen = 0;
  for (const r = y.body.getReader(); ;) {
    const { done, value } = await r.read(); if (done) break;
    parca.push(value); inen += value.length; self.postMessage?.({ tur: 'ilerleme', oran: toplam ? Math.min(1, inen / toplam) : null });
  }
  oturum = await ort.InferenceSession.create(new Uint8Array(await new Blob(parca).arrayBuffer()), { executionProviders: ['wasm'] });
  return ayar;
}

export async function incele(blob) {
  const t0 = performance.now(), resim = await createImageBitmap(blob);
  const { width, height } = resim;
  if (Math.min(width, height) < 32 || Math.max(width, height) / Math.min(width, height) > 12) throw new Error('Bu görsel çok küçük ya da çok uzun, incelenemiyor.');
  const o = Math.min(1, 4096 / Math.max(width, height)), W = Math.round(width * o), H = Math.round(height * o);
  const c = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.drawImage(resim, 0, 0, W, H);
  const besle = { pixel_values: new ort.Tensor('float32', hazirla(c.getImageData(0, 0, W, H)), [1, 3, KIRP, KIRP]) };
  if (ayar.videoGirdisi) besle.video = new ort.Tensor('bool', [false], [1]);
  const s = (await oturum.run(besle, [ayar.cikis]))[ayar.cikis].data[0];
  const { a, b } = ayar.kalibrasyon;
  return { ham: s, olasilik: 1 / (1 + Math.exp(-(a * s + b))), width, height, sure: performance.now() - t0 };
}

if (typeof WorkerGlobalScope !== 'undefined') {
  const hazir = yukle().then(a => self.postMessage({ tur: 'hazir', ayar: a }), e => { self.postMessage({ tur: 'hata', mesaj: e.message }); throw e; });
  hazir.catch(() => {});
  self.onmessage = async ({ data: { no, blob } }) => {
    try { await hazir; self.postMessage({ tur: 'sonuc', no, ...(await incele(blob)) }); }
    catch (e) { self.postMessage({ tur: 'sonuc', no, hata: e.name === 'InvalidStateError' ? 'Bu dosya görsel olarak açılamadı.' : e.message }); }
  };
}
