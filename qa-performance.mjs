import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {chromium} from '@playwright/test';
import {browserOptions,baseURL} from './qa-browser.mjs';

const frames=Math.floor(Math.max(12,Math.min(240,Number(process.env.QA_FRAMES)||40)));
const warmup=Math.min(10,Math.floor(frames/3));
const cpuRate=Number(process.env.QA_CPU_RATE)||1;
const viewport={width:Number(process.env.QA_WIDTH)||1440,height:Number(process.env.QA_HEIGHT)||900};
const deviceScaleFactor=Number(process.env.QA_DPR)||2;
const url=new URL(baseURL);
url.searchParams.set('qa','1');
const browser=await chromium.launch({
 ...browserOptions,
 args:[...browserOptions.args,...(process.env.QA_GPU==='software'?['--use-angle=swiftshader']:[])],
});
const results=[];
try {
 for(const quality of ['high','balanced','low']){
  const page=await browser.newPage({viewport,deviceScaleFactor});
  page.setDefaultTimeout(90000);
  const client=await page.context().newCDPSession(page);
  await client.send('Emulation.setCPUThrottlingRate',{rate:cpuRate});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#orbital-view')?.dataset.first3dMs);
  const environment=await page.evaluate(()=>{
   const host=document.querySelector('#orbital-view');
   const gl=host.querySelector('canvas').getContext('webgl2');
   const ext=gl.getExtension('WEBGL_debug_renderer_info');
   return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',userAgent:navigator.userAgent,first3dMs:+host.dataset.first3dMs,first3dFence:host.dataset.first3dFence??'complete'};
  });
  await page.locator('select[data-quality]').selectOption(quality);
  await page.waitForFunction(q=>document.querySelector('#orbital-view').dataset.quality===q,quality);
  await page.waitForFunction(()=>JSON.parse(document.querySelector("#orbital-view").dataset.orbit).every(model=>!model.visible||model.modelState!=="loading"));

  if(process.env.QA_CAPTURE_DIR){
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('#orbital-view canvas')).opacity==='1');
   mkdirSync(process.env.QA_CAPTURE_DIR,{recursive:true});
   await page.screenshot({path:join(process.env.QA_CAPTURE_DIR,`${quality}.png`)});
  }
  const sample=await page.evaluate(async({frames,warmup})=>{
   const host=document.querySelector('#orbital-view');
   const summary=list=>{
    if(!list.length)return null;
    const ordered=list.toSorted((a,b)=>a-b);
    return {samples:list.length,mean:list.reduce((a,b)=>a+b,0)/list.length,p95:ordered[Math.ceil(ordered.length*.95)-1]};
   };
   const wheel=deltaY=>host.dispatchEvent(new WheelEvent('wheel',{deltaY,clientY:200,bubbles:true,cancelable:true}));
   const raf=()=>new Promise(requestAnimationFrame);
   const {wheel:distance}=JSON.parse(host.dataset.input);
   const {inputPeriod}=JSON.parse(host.dataset.timing);
   wheel((.675-Number(host.dataset.progress))*distance/inputPeriod);
   let previous=await raf();
   const intervals=[],metrics=[],gpu=[];
   let lastGpu=JSON.parse(host.dataset.performance).gpuSamples;
   for(let i=0;i<frames;i++){
    for(let j=0;j<4;j++)wheel(3);
    host.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',isPrimary:true,clientX:innerWidth*.6,clientY:innerHeight*.45}));
    const now=await raf(),data=JSON.parse(host.dataset.performance);
    if(i>=warmup){
     intervals.push(now-previous);
     metrics.push(data);
     if(data.gpuMs!==null&&data.gpuSamples!==lastGpu)gpu.push(data.gpuMs);
    }
    lastGpu=data.gpuSamples;
    previous=now;
   }
   return {frameMs:summary(intervals),inputMs:summary(metrics.map(m=>m.inputMs)),geometryMs:summary(metrics.map(m=>m.geometryMs)),raycastMs:summary(metrics.map(m=>m.raycastMs)),gpuMs:summary(gpu),submitMs:summary(metrics.map(m=>m.submitMs)),calls:summary(metrics.map(m=>m.calls)),triangles:summary(metrics.map(m=>m.triangles)),textures:summary(metrics.map(m=>m.memory.textures)),profileAfter:host.dataset.quality};
  },{frames,warmup});
  assert.deepEqual(errors,[]);
  assert.equal(sample.profileAfter,quality);
  results.push({quality,...environment,...sample});
  console.log(quality,environment.gpu,JSON.stringify(sample));
  await page.close();
 }
 writeFileSync(process.env.QA_REPORT||'docs/qa/performance.json',JSON.stringify({viewport,deviceScaleFactor,cpuRate,frames,warmup,method:'Fixed quality and progress, four wheel events and one hover move per animation frame. Startup measured in automatic mode. GPU timing is optional.',results},null,2)+'\n');
}finally{await browser.close();}
