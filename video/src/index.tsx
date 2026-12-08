import React from 'react';
import { AbsoluteFill, Audio, Composition, OffthreadVideo, Sequence, interpolate, registerRoot, staticFile, useCurrentFrame } from 'remotion';
import cuts from '../cuts.json';
import cues from '../captions.json';

const FPS = 30;
const frame = (ms: number) => Math.round(ms * FPS / 1000);
const duration = cuts.reduce((total, cut) => total + cut.seconds * FPS, 0);

function Footage({ id, trimMs, seconds }: typeof cuts[number]) {
  const f = useCurrentFrame();
  const scale = interpolate(f, [0, seconds * FPS], [1, id === 'intro' ? 1.018 : 1.035], { extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ overflow: 'hidden' }}>
    <OffthreadVideo src={staticFile('captures/' + id + '.webm')} trimBefore={frame(trimMs)} muted
      style={{ width: '100%', height: '100%', objectFit:'cover', transform: 'scale(' + scale + ')' }} />
    {id === 'closing' && <div style={{position:'absolute',right:96,bottom:64,padding:'18px 26px',
      background:'#151817',border:'1px solid #627367',color:'#d1ee9d',fontFamily:'monospace',fontSize:28}}>
      wicklatch-rouge.vercel.app
    </div>}
  </AbsoluteFill>;
}

function Demo() {
  let from = 0;
  return <AbsoluteFill style={{backgroundColor:'#111414'}}>
    {cuts.map(cut => {
      const start = from;
      from += cut.seconds * FPS;
      return <Sequence key={cut.id} from={start} durationInFrames={cut.seconds * FPS} name={cut.id}><Footage {...cut}/></Sequence>;
    })}
    {cues.map(cue => <Sequence key={cue.id} from={frame(cue.startMs)} durationInFrames={Math.max(1,frame(cue.endMs)-frame(cue.startMs))} name={cue.id}>
      <Audio src={staticFile('narration/' + cue.id + '.m4a')} />
    </Sequence>)}
  </AbsoluteFill>;
}

function Root() {
  return <Composition id="WickLatchDemo" component={Demo} durationInFrames={duration} fps={FPS} width={1920} height={1080}/>;
}
registerRoot(Root);
