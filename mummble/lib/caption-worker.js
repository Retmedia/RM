// Runs in its own process so transcribing never blocks the web server.
// In: {id, pcm} where pcm is a path to 16 kHz mono f32le. Out: {id, words:[[text, startSeconds]]}
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const sherpa = createRequire(import.meta.url)('sherpa-onnx-node');
const dir = process.argv[2], RATE = 16000;
const rec = new sherpa.OfflineRecognizer({
  featConfig: { sampleRate: RATE, featureDim: 80 },
  modelConfig: {
    transducer: { encoder: join(dir, 'encoder.int8.onnx'), decoder: join(dir, 'decoder.int8.onnx'), joiner: join(dir, 'joiner.int8.onnx') },
    tokens: join(dir, 'tokens.txt'), numThreads: 2, provider: 'cpu', modelType: 'nemo_transducer',
  },
});

// The model wants short pieces, so cut at the quietest moment between 18 and 28 seconds.
function cut(a, from) {
  if (a.length - from <= 28 * RATE) return a.length;
  let best = from + 28 * RATE, low = Infinity;
  for (let i = from + 18 * RATE; i < from + 28 * RATE; i += 800) {
    let e = 0;
    for (let j = i - 1600; j < i + 1600; j++) e += a[j] * a[j];
    if (e < low) { low = e; best = i; }
  }
  return best;
}

process.on('message', ({ id, pcm }) => {
  try {
    const b = readFileSync(pcm);
    const a = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)));
    const words = [];
    for (let at = 0; at < a.length;) {
      const end = cut(a, at), s = rec.createStream();
      s.acceptWaveform({ sampleRate: RATE, samples: a.slice(at, end) });
      rec.decode(s);
      const r = rec.getResult(s);
      r.tokens.forEach((t, i) => {
        const time = +(at / RATE + r.timestamps[i]).toFixed(2), clean = t.replace(/^[\s▁]+/, '');
        if (/^[\s▁]/.test(t) || !words.length) { if (clean) words.push([clean, time]); else words.push(['', time]); }
        else words[words.length - 1][0] += t;
      });
      at = end;
    }
    process.send({ id, words: words.filter(w => w[0].trim()) });
  } catch (e) { process.send({ id, error: String(e) }); }
});
process.send({ ready: true });
