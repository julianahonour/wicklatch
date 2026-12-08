import { spawn } from 'node:child_process';
import { readFile, mkdir, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const base = fileURLToPath(new URL('.', import.meta.url));
const load = async file => JSON.parse(await readFile(join(base,file),'utf8'));
const cuts = await load('cuts.json');
const cues = await load('captions.json');
const work = process.env.WICKLATCH_VIDEO_WORK ?? '/tmp/wicklatch-rendered-chapters';
await mkdir(work,{recursive:true});
function ffmpeg(args) {
  return new Promise((resolve,reject) => {
    const process = spawn('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:['ignore','inherit','inherit']});
    process.on('error',reject);
    process.on('exit',status=> status===0 ? resolve() : reject(new Error('FFmpeg exited with status '+status)));
  });
}
for(let i=0;i<cuts.length;i+=3) await Promise.all(cuts.slice(i,i+3).map(async cut => {
  const input=join(base,'public/captures',cut.id+'.webm');
  const chapter=join(work,cut.id+'.mp4');
  if (process.argv.includes('--reuse')) {
    const converted = await stat(chapter).catch(() => null);
    if (converted?.size && converted.mtimeMs >= (await stat(input)).mtimeMs) return;
  }
  const urlLabel = ":fontcolor=0xd1ee9d:fontsize=30:box=1:boxcolor=0x151817:boxborderw=16:x=w-tw-100:y=h-th-75";
  const footer = cut.id === 'closing' ? ',drawtext=text=wicklatch-rouge.vercel.app'+urlLabel : '';
  const scale = cut.id === 'intro' ? '1920:1080' : '1952:1098,crop=1920:1080:16:9';
  return ffmpeg(['-ss',String(cut.trimMs/1000),'-i',input,'-t',String(cut.seconds),'-an','-vf',
    'scale='+scale+',fps=30,tpad=stop_mode=clone:stop_duration=1'+footer,
    '-pix_fmt','yuv420p','-c:v','libx264','-threads','3','-preset','veryfast','-crf','18',chapter]);
}));
const list=join(work,'list.txt');
await writeFile(list,cuts.map(cut=>"file '"+cut.id+".mp4'").join('\n')+'\n');
const duration=cuts.reduce((sum,cut)=>sum+cut.seconds,0);
const inputs=cues.flatMap(cue=>['-i',join(base,'public/narration',cue.id+'.m4a')]);
const channels=cues.map((cue,index)=> '['+(index+1)+':a]'+'adelay='+cue.startMs+':all=1[a'+index+']');
const mix=cues.map((_,i)=>'[a'+i+']').join('')+'amix=inputs='+cues.length+':normalize=0,apad[voice]';
await ffmpeg(['-f','concat','-safe','0','-i',list,...inputs,'-filter_complex',[...channels,mix].join(';'),'-map','0:v','-map','[voice]',
  '-t',String(duration),'-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',join(base,'output/wicklatch.mp4')]);
