# WickLatch walkthrough production

This editable Remotion composition uses genuine Chromium captures of the redesigned WickLatch interface. No trading writes or wallet signing are involved. Live venue data can change between captures.

- `capture.mjs` records eight chapters and writes the edit timings to `cuts.json`.
- `narration.json` holds the script and line cues. The approved Kokoro AM Michael neural voice is used throughout. There is no music.
- `voice.mjs` uses the local licensed Kokoro ONNX model and a compatible Node inference runtime. Set `WICKLATCH_VOICE_RUNTIME` and `WICKLATCH_VOICE_MODELS` to those local installations.
- `captions.mjs` builds a WebVTT track from the narration timing. The final MP4 uses 1920 × 1080, 30 fps, H.264 and AAC.

Run the product from the project root. With capture and narration assets present, open the shared Remotion installation from this directory and render the composition.

```sh
WICKLATCH_CAPTURE_ORIGIN=http://127.0.0.1:4188 node capture.mjs
node voice.mjs
node captions.mjs
node render-capture.mjs
npm run studio
npm run render
```

Use `WICKLATCH_PLAYWRIGHT_MODULE` and `WICKLATCH_CHROME_PATH` to point to installed tools for capture. Browser footage and synthesized audio are distributed with the editable review bundle, outside Git.
