import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {browserOptions,baseURL} from './qa-browser.mjs';
import {featuredServices,services} from './src/data/services.ts';
const out='docs/qa';mkdirSync(out,{recursive:true});
const browser=await chromium.launch(browserOptions),errors=[],result={};
// Fix the physical path fixture at two stations while using the live catalogue
// to verify that filtering and fallback preserve all HTML services.
const fixture=JSON.stringify(featuredServices.filter(s=>s.exhibit)).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const state=p=>p.locator('#orbital-view').evaluate(e=>({progress:+e.dataset.progress,models:JSON.parse(e.dataset.orbit),timing:JSON.parse(e.dataset.timing),input:JSON.parse(e.dataset.input),fixed:JSON.parse(e.dataset.fixed),renders:+e.dataset.renderCount,quality:e.dataset.quality,performance:JSON.parse(e.dataset.performance)}));
async function open(options={}){const p=await browser.newPage({viewport:{width:900,height:700},...options});p.setDefaultTimeout(120000);p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',p.url(),e.message);});await p.addInitScript(()=>Object.defineProperty(navigator,'deviceMemory',{value:4}));await p.route(baseURL,async route=>{
 const response=await route.fetch(),html=await response.text();
 await route.fulfill({response,body:html.replace(/data-featured="[^"]*"/,`data-featured="${fixture}"`)});
 });await p.goto(baseURL,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.querySelector('#orbital-view')?.dataset.ready==='true');return p;}
async function seek(p,value){await p.evaluate(()=>scrollTo(0,0));const s=await state(p),r=await p.locator('#orbital-view').boundingBox();await p.mouse.move(r.x+r.width*.72,r.y+r.height*.55);await p.mouse.wheel(0,(value-s.progress)*s.input.wheel/s.timing.inputPeriod);await p.waitForFunction(v=>Math.abs(+document.querySelector('#orbital-view').dataset.progress-v)<.00002,value);await p.waitForFunction(v=>Math.abs(JSON.parse(document.querySelector('#orbital-view').dataset.orbit)[0].local-v)<.00002,((value%s.timing.period)+s.timing.period)%s.timing.period);return state(p);}
try{
 console.log('Opening balanced-profile regression page');const page=await open(),initial=await state(page),period=initial.timing.period;
 assert(initial.models.every(m=>m.visible&&m.phase==='orbit'));assert.equal(await page.locator('[data-model-label]:visible').count(),2);
 for(const turns of [1,3,-2]){const s=await seek(page,initial.progress+period*turns);for(let i=0;i<2;i++)for(const k of ['x','y','z'])assert(Math.abs(s.models[i][k]-initial.models[i][k])<.0001);assert.deepEqual(s.fixed,initial.fixed);}result.reversalAndRepeat=true;console.log('PASS reversalAndRepeat');
 for(let i=0;i<2;i++)for(const [local,phase] of [[.1,'entry'],[.5,'orbit'],[.95,'exit'],[1.06,'after']]){const s=await seek(page,period*2+local+i*initial.timing.gap);assert.equal(s.models[i].phase,phase);assert.equal(s.models[i].visible,phase!=='after');assert.equal(s.models[i].connected,phase==='orbit');}result.phases=true;console.log('PASS phases');
 await seek(page,initial.progress);await page.waitForTimeout(500);const parked=await state(page);await page.waitForTimeout(500);assert.equal((await state(page)).renders,parked.renders);result.demandRendering=true;console.log('PASS demandRendering');
 await page.locator('#service-query').fill('excel');assert.equal(await page.locator('[data-service]:visible').count(),1);assert.equal((await state(page)).progress,parked.progress);await page.locator('#service-query').fill('unmatched');assert(await page.locator('.empty-state').isVisible());await page.locator('[data-reset]').click();assert.equal(await page.locator('[data-service]:visible').count(),services.length);await page.getByRole('button',{name:'가격 정보',exact:true}).click();assert.equal(await page.locator('[data-service]:visible').count(),1);await page.getByRole('button',{name:'전체',exact:true}).click();result.searchAndFilter=true;console.log('PASS searchAndFilter');
 await page.evaluate(()=>scrollTo(0,0));await page.locator('[data-scene=toggle]').click();assert.equal(await page.locator('#orbital-view canvas').count(),0);await page.locator('[data-scene=toggle]').click();await page.waitForFunction(()=>document.querySelector('#orbital-view')?.dataset.ready==='true');assert.equal((await state(page)).progress,parked.progress);result.toggleResume=true;console.log('PASS toggleResume');
 await page.locator('[data-step="1"]').focus();const before=(await state(page)).progress;await page.keyboard.press('Enter');await page.waitForFunction(v=>+document.querySelector('#orbital-view').dataset.progress>v,before);await page.locator('[data-step="-1"]').click();result.keyboardStep=true;console.log('PASS keyboardStep');
 // Natural wheel escape area, native anchor and browser history.
 const r=await page.locator('#orbital-view').boundingBox();await page.mouse.move(r.x+r.width*.5,r.y+r.height-75);await page.mouse.wheel(0,300);await page.waitForFunction(()=>scrollY>0);assert.equal((await state(page)).progress,before);await page.evaluate(()=>scrollTo(0,0));await page.locator('.scene-list-link').click();assert.equal(new URL(page.url()).hash,'#services');await page.goBack();await page.waitForTimeout(300);result.wheelEscapeAndHistory=true;console.log('PASS wheelEscapeAndHistory');
 // Click actual model bodies; capture external requests without contacting services.
 result.modelClicks=[];
 for(const actor of [0,1]){await seek(page,initial.progress);await page.waitForFunction(()=>JSON.parse(document.querySelector('#orbital-view').dataset.orbit).every(m=>m.modelState==='ready'));const s=await state(page),box=await page.locator('#orbital-view').boundingBox(),m=s.models[actor],destination=actor===0?'https://price-pulse.ravirgo.com/':'https://receipt-to-excel.ravirgo.com/';
  await page.route(destination+'**',route=>route.fulfill({contentType:'text/html',body:'Service destination'}));await page.mouse.click(box.x+m.screenX,box.y+m.screenY);await page.waitForURL(destination);result.modelClicks.push(destination);await page.goBack();await page.waitForFunction(()=>document.querySelector('#orbital-view')?.dataset.ready==='true');}
 await page.locator('[data-model-label=pricepulse]').focus();await page.keyboard.press('Enter');await page.waitForURL('https://price-pulse.ravirgo.com/');await page.goBack();await page.waitForFunction(()=>document.querySelector('#orbital-view')?.dataset.ready==='true');result.nativeLabelLink=true;console.log('PASS nativeLabelLink');
 // Recover a real WebGL context and repeat toggles; cache and live renderer counts remain bounded.
 await page.evaluate(()=>{const canvas=document.querySelector('#orbital-view canvas');const ext=canvas.getContext('webgl2').getExtension('WEBGL_lose_context');window.__context=ext;ext.loseContext();});await page.waitForFunction(()=>document.querySelector('#orbital-view').dataset.state==='context-lost');await page.evaluate(()=>window.__context.restoreContext());await page.waitForFunction(()=>document.querySelector('#orbital-view').dataset.state==='webgl');result.contextRecovery=true;console.log('PASS contextRecovery');
 const allocations=[];for(let i=0;i<2;i++){await page.locator('[data-scene=toggle]').click();await page.locator('[data-scene=toggle]').click();await page.waitForFunction(()=>document.querySelector('#orbital-view').dataset.ready==='true');await page.waitForFunction(()=>JSON.parse(document.querySelector('#orbital-view').dataset.performance).cache.loading===0);allocations.push((await state(page)).performance.memory);assert.equal(await page.locator('#orbital-view canvas').count(),1);}assert(allocations.at(-1).geometries<=allocations[0].geometries+2);result.toggleAllocations=allocations;
 await page.locator('select[data-quality]').selectOption('low');await page.waitForFunction(()=>document.querySelector('#orbital-view').dataset.quality==='low');const low=await state(page);assert(low.performance.active<=1);assert.equal(await page.locator('#orbital-view').getAttribute('data-bloom'),'off');await page.waitForFunction(()=>JSON.parse(document.querySelector('#orbital-view').dataset.orbit).some(model=>model.visible&&model.modelState==='ready'));
 assert.equal(await page.locator('#orbital-view').getAttribute('data-adaptive-stage'),'0');
 await page.locator('select[data-quality]').selectOption('auto');
 await page.waitForFunction(()=>document.querySelector('#orbital-view').dataset.quality==='balanced');
 result.lowProfile=true;console.log('PASS lowProfile');
 await page.locator('.archive-shortcut').click();await page.waitForURL('**/archive/');assert.equal(await page.locator('canvas').count(),0);await page.locator('#service-query').fill('excel');assert.equal(await page.locator('[data-service]:visible').count(),1);await page.waitForURL(url=>url.searchParams.get('q')==='excel');
 await page.goto(page.url(),{waitUntil:'domcontentloaded'});assert.equal(await page.locator('#service-query').inputValue(),'excel');await page.goBack();result.archiveAndHistory=true;console.log('PASS archiveAndHistory');await page.close();
 const mobile=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}),client=await mobile.context().newCDPSession(mobile),ms=await state(mobile);
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:320,y:400}]});for(let i=1;i<=8;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:320-i*20,y:400}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await mobile.waitForFunction(before=>+document.querySelector('#orbital-view').dataset.progress>before,ms.progress);assert.equal(await mobile.evaluate(()=>scrollY),0);
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:190,y:530}]});for(let i=1;i<=8;i++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:190,y:530-i*25}]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await mobile.waitForFunction(()=>scrollY>0);assert(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));result.mobileGestures=true;console.log('PASS mobileGestures');await mobile.close();
 for(const mode of ['reduced','webgl','saveData','noJS']){const p=await browser.newPage(mode==='reduced'?{reducedMotion:'reduce'}:mode==='noJS'?{javaScriptEnabled:false}:{});if(mode==='webgl')await p.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...args){return t==='webgl'||t==='webgl2'?null:get.call(this,t,...args);};});if(mode==='saveData')await p.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{saveData:true}}));await p.goto(baseURL);await p.waitForTimeout(300);assert.equal(await p.locator('#orbital-view canvas').count(),0);assert.equal(await p.locator('.launch-link').count(),services.length);await p.goto(baseURL+'archive/');assert.equal(await p.locator('.launch-link').count(),services.length);await p.close();result[mode]=true;}
 const loading=await browser.newPage();
 let releaseSky;
 const skyGate=new Promise(resolve=>{releaseSky=resolve;});
 await loading.route('**/orbital-dusk.webp',async route=>{await skyGate;await route.continue();});
 await loading.goto(baseURL,{waitUntil:'domcontentloaded'});
 await loading.waitForFunction(()=>document.querySelector('#orbital-view')?.dataset.state==='loading');
 await loading.locator('#service-query').fill('excel');
 assert.equal(await loading.locator('[data-service]:visible').count(),1);
 await loading.locator('[data-scene=toggle]').click();
 releaseSky();
 await loading.waitForFunction(()=>document.querySelector('#orbital-view')?.dataset.state==='disabled');
 assert.equal(await loading.locator('#orbital-view canvas').count(),0);
 await loading.close();result.usableWhileLoading=true;
 assert.deepEqual(errors,[]);result.errors=errors;writeFileSync(`${out}/regression.json`,JSON.stringify(result,null,2));console.log(result);
}finally{await browser.close();}
