import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = await import(process.env.WICKLATCH_PLAYWRIGHT_MODULE ?? 'playwright');
const origin = process.env.WICKLATCH_CAPTURE_ORIGIN ?? 'http://127.0.0.1:4188';
const wallet = '3L2pUPH53eYS7ibC2gavuiFJx6Qw44kehivHQE4HpMyQ';
const phoenix = '2HVSbKcsfPjtPi79RJRmwannSVqC1ds8ZtLj4pjchNot';
const dir = new URL('./public/captures/', import.meta.url).pathname;
const scratch = process.env.WICKLATCH_CAPTURE_SCRATCH ?? '/tmp/wicklatch-premium-video';
await mkdir(dir,{recursive:true});
await mkdir(scratch,{recursive:true});
const browser = await chromium.launch({executablePath:process.env.WICKLATCH_CHROME_PATH});
const click = (p, name) => p.getByRole('button',{name,exact:true}).click();
const wait = (p, ms) => p.waitForTimeout(ms);
const scroll = (p, selector, block='start') => p.locator(selector).first().evaluate((el, b) => el.scrollIntoView({behavior:'smooth',block:b}),block);
const clips = [
  {id:'intro', seconds:16, hash:'', action:async p=>{
    await p.locator('.showcase-hero .case-instrument').hover();
    await wait(p,11500);
    await p.getByRole('link',{name:'Open terminal',exact:true}).click();
  }},
  {id:'orders',seconds:13,hash:'#terminal', action:async p=>{
    await click(p,'Open verified case');
    await wait(p,1000);
    await p.locator('.order summary').first().click();
    await scroll(p,'.dashboard','center');
  }},
  {id:'resize',seconds:14,hash:'#resize-replay', action:async p=>{
    for (let index=0;index<4;index++) {
      await p.locator('.replay-chapters article').nth(index).evaluate(el => window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top-285,behavior:'smooth'}));
      await wait(p,2850);
    }
  }},
  {id:'scenario',seconds:14,hash:'#terminal', prepare:async p=>{
    await click(p,'What if?');
    await p.locator('.what-if').evaluate(el => el.scrollIntoView({behavior:'instant',block:'center'}));
  }, action:async p=>{
    await wait(p,1000);
    await click(p,'$500 position, $250 stop');
    await wait(p,2200);
    await p.getByLabel('Hypothetical fixed stop (USD)').fill('297.49');
    await wait(p,1800);
    await click(p,'$500 position, $250 stop');
    await wait(p,600);
    assert.match(await p.locator('.what-if').innerText(),/50%/);
  }},
  {id:'evidence',seconds:11,hash:'#case='+wallet, prepare:async p=>{
    await p.getByRole('heading',{name:'Verify this calculation'}).waitFor();
    await p.getByText('Source transactions',{exact:true}).click();
    await p.locator('#evidence').evaluate(el => el.scrollIntoView({behavior:'instant',block:'center'}));
  }, action:async p=>{
    await wait(p,1700);
    await p.getByText('Decoded inputs and replay',{exact:true}).click();
    await scroll(p,'#evidence','center');
    assert.match(await p.locator('#evidence pre').innerText(),/297490000/);
  }},
  {id:'live',seconds:12,hash:'#terminal', prepare:async p=>{
    const response = p.waitForResponse(r=>r.url().endsWith('/api/inspect')&&r.request().method()==='POST');
    await p.getByLabel('Public Solana address').fill(wallet);
    await click(p,'Inspect wallet');
    const snapshot = await (await response).json();
    assert.equal(snapshot.source?.chain,'Helius');
    assert.equal(snapshot.mode,'live');
    await p.getByText('Live wallet',{exact:true}).waitFor();
    assert.ok(await p.locator('.position').count());
    await scroll(p,'#terminal');
    return {slot:snapshot.slot,commitment:snapshot.commitment,source:snapshot.source,checkedAt:snapshot.checkedAt};
  }, action:async p=>{
    await wait(p,1500); await click(p,'Evidence'); await scroll(p,'#evidence','center');
    assert.match(await p.locator('#evidence').innerText(), /Helius/);
  }},
  {id:'phoenix',seconds:12,hash:'#case='+phoenix,action:async p=>{
    await scroll(p,'#terminal'); await wait(p,800);
    await p.getByLabel('Open position').selectOption({label:'SOL long, $764.95, 100%'});
    await wait(p,1800);
    await click(p,'Save wallet');
    await p.getByRole('button',{name:/Watchlist/}).click();
    await scroll(p,'.watch-panel','center');
  }},
  {id:'closing',seconds:12,hash:'',action:async p=>{
    await p.getByRole('link',{name:'How to use',exact:true}).first().hover();
    await wait(p,6100);
    await p.getByRole('link',{name:'Open terminal',exact:true}).hover();
  }},
];
const result = [];
const selected = process.argv.slice(2);
async function record(clip) {
  const viewport = {width:1600,height:900};
  const context = await browser.newContext({viewport,recordVideo:{dir:scratch,size:viewport}});
  const start = Date.now();
  const p = await context.newPage();
  try {
    await p.goto(origin+clip.hash,{waitUntil:'domcontentloaded'});
    await p.locator('.showcase-hero .case-instrument').waitFor();
    await p.evaluate(async () => {
      await document.fonts.ready;
      const cursor=document.createElement('i');
      Object.assign(cursor.style,{position:'fixed',zIndex:'9999',pointerEvents:'none',width:'17px',height:'17px',border:'2px solid #f3d59a',borderRadius:'50%',opacity:'0'});
      document.body.append(cursor);
      addEventListener('pointermove',e=>{cursor.style.transform='translate(' + (e.clientX-8) + 'px,' + (e.clientY-8) + 'px)'; cursor.style.opacity='1';});
      addEventListener('pointerdown',()=>cursor.animate([{scale:1},{scale:1.65},{scale:1}],{duration:240}));
      cursor.style.inset='0 auto auto 0';
    });
    const observation=await clip.prepare?.(p);
    if (clip.id==='intro') await p.screenshot({path:scratch+'/poster.png'});
    await wait(p,750);
    const trimMs=Date.now()-start;
    await clip.action(p);
    await wait(p,Math.max(1000,clip.seconds*1000+1250-(Date.now()-start-trimMs)));
    const video = p.video();
    await context.close();
    await video.saveAs(dir+clip.id+'.webm');
    result.push({id:clip.id,trimMs,seconds:clip.seconds,observation});
    console.log('Captured',clip.id);
  } finally { await context.close(); }
}
try {
  const queue=clips.filter(clip=>!selected.length||selected.includes(clip.id));
  for(let i=0;i<queue.length;i+=3) {
    const batch=await Promise.allSettled(queue.slice(i,i+3).map(record));
    for(const row of batch) if(row.status==='rejected'){console.error(row.reason.message);process.exitCode=1;}
  }
  const {readFile}=await import('node:fs/promises');
  const location=new URL('./cuts.json',import.meta.url);
  const old=selected.length?JSON.parse(await readFile(location,'utf8').catch(()=> '[]')):[];
  const cuts=new Map([...old,...result].map(cut=>[cut.id,cut]));
  await writeFile(location,JSON.stringify(clips.flatMap(clip=>cuts.get(clip.id)??[]),null,2)+'\n');
} finally { await browser.close(); }
