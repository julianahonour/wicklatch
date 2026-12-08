import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const runtime = createRequire(resolve(process.env.WICKLATCH_VOICE_RUNTIME ?? '/tmp/rulelock-voice-runtime', 'package.json'));
const { InferenceSession, Tensor } = runtime('onnxruntime-node');
const { AutoTokenizer } = runtime('@huggingface/transformers');
const { phonemize } = runtime('phonemizer');
const kokoroRoot = resolve(dirname(runtime.resolve('kokoro-js')), '..');
const assets = process.env.WICKLATCH_VOICE_MODELS ??
  join(kokoroRoot, '../@huggingface/transformers/.cache/onnx-community/Kokoro-82M-v1.0-ONNX');
const voiceFile = join(kokoroRoot, 'voices/am_michael.bin');
const voice = readFileSync(voiceFile);
const model = await InferenceSession.create(join(assets, 'onnx/model_quantized.onnx'), {
  intraOpNumThreads: 2,
  interOpNumThreads: 1,
  executionMode: 'sequential',
});
const tokenizer = await AutoTokenizer.from_pretrained(assets, { local_files_only: true });

function pcmWav(samples) {
  const bytes = Buffer.alloc(44 + 2 * samples.length);
  bytes.write('RIFF');
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(24000, 24);
  bytes.writeUInt32LE(48000, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36);
  bytes.writeUInt32LE(2 * samples.length, 40);
  for (let i = 0; i < samples.length; i++) {
    bytes.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + 2 * i);
  }
  return bytes;
}

async function synthesize(text) {
  const sounds = (await phonemize(text, 'en-us')).join(' ');
  const ids = tokenizer.encode(sounds, { add_special_tokens: true, truncation: true });
  const offset = 256 * Math.min(Math.max(ids.length - 2, 0), 509);
  const style = Float32Array.from({ length: 256 }, (_, i) => voice.readFloatLE((offset + i) * 4));
  const result = await model.run({
    input_ids: new Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
    style: new Tensor('float32', style, [1, 256]),
    speed: new Tensor('float32', [1.01], [1]),
  });
  return pcmWav(result.waveform.data);
}

if (process.argv.includes('--sample')) {
  writeFileSync('/tmp/wicklatch-neural-sample.wav', await synthesize('See what your stops are set to close.'));
} else {
  const lines = JSON.parse(readFileSync(join(root, 'narration.json'), 'utf8'));
  const destination = join(root, 'public/narration');
  const temporary = process.env.WICKLATCH_VOICE_SCRATCH ?? '/tmp/wicklatch-voice-wav';
  mkdirSync(destination, { recursive: true });
  mkdirSync(temporary, { recursive: true });
  const cues = [];
  for (const [index, line] of lines.entries()) {
    const raw = join(temporary, `${line.id}.wav`);
    const file = join(destination, `${line.id}.m4a`);
    if (!process.argv.includes('--reuse') || !existsSync(raw)) writeFileSync(raw, await synthesize(line.spoken ?? line.text));
    execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-af',
      'highpass=f=65,silenceremove=start_periods=1:start_threshold=-53dB,areverse,silenceremove=start_periods=1:start_threshold=-53dB,areverse,loudnorm=I=-16:TP=-2:LRA=8',
      '-ar', '48000', '-c:a', 'aac', '-b:a', '96k', file]);
    const durationOf = path => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]));
    let duration = durationOf(file);
    const gap = (lines[index + 1] && (lines[index + 1].startMs - line.startMs - 260) / 1000) || 10.7;
    if (duration > gap) {
      const fitted = join(temporary, line.id + '.m4a');
      execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', file, '-af',
        'atempo=' + (duration / (gap - .08)).toFixed(4), '-c:a', 'aac', '-b:a', '96k', fitted]);
      writeFileSync(file, readFileSync(fitted));
      unlinkSync(fitted);
      duration = durationOf(file);
    }
    cues.push({ text: line.text, startMs: line.startMs, endMs: line.startMs + Math.round(duration * 1000), timestampMs: null, confidence: null, id: line.id });
    console.log(line.id, duration.toFixed(2));
  }
  for (let index = 1; index < cues.length; index++) {
    if (cues[index].startMs < cues[index - 1].endMs) throw new Error(`Narration cues overlap at ${cues[index].id}`);
  }
  const timestamp = ms => new Date(ms).toISOString().slice(11, 23).replace('.', ',');
  writeFileSync(join(root, 'captions.json'), JSON.stringify(cues, null, 2) + '\n');
  writeFileSync(join(root, 'wicklatch.en.srt'), cues.map((cue, i) =>
    `${i + 1}\n${timestamp(cue.startMs)} --> ${timestamp(cue.endMs)}\n${cue.text}\n`).join('\n'));
}
