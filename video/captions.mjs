import { readFileSync, writeFileSync } from 'node:fs';

const cues = JSON.parse(readFileSync(new URL('./captions.json', import.meta.url)));
const timestamp = ms => new Date(ms).toISOString().slice(11, 23);
const lines = [];
for (const cue of cues) {
  const words = cue.text.split(' ');
  const pieces = [];
  let line = '';
  for (const word of words) {
    if (line && line.length + word.length > 71) {
      pieces.push(line);
      line = word;
    } else line = line ? line + ' ' + word : word;
  }
  if (line) pieces.push(line);
  const counts = pieces.map(piece => piece.split(' ').length);
  let elapsed = 0;
  for (const [index, piece] of pieces.entries()) {
    const start = cue.startMs + Math.round((cue.endMs - cue.startMs) * elapsed / words.length);
    elapsed += counts[index];
    const end = cue.startMs + Math.round((cue.endMs - cue.startMs) * elapsed / words.length);
    lines.push(timestamp(start) + ' --> ' + timestamp(end) + '\n' + piece);
  }
}
writeFileSync(new URL('./output/captions.vtt', import.meta.url), 'WEBVTT\n\n' + lines.join('\n\n') + '\n');
