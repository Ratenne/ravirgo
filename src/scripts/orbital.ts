import {bindOrbitalInput} from './interaction/input-controller';
import {createHitTest} from './interaction/hit-test';
import {firstFrameFence} from './rendering/first-frame';
import {RenderMetrics} from './rendering/performance-monitor';
import * as THREE from 'three';
import {createRenderPipeline} from './rendering/render-pipeline';
import {buildWorkbench} from './workbench';
import {showcaseConfig as config} from './showcase-config';
import {createShowcasePath} from './showcase-path';

import type {Service as Featured} from '../data/services';
import {ModelCache,type ModelLease} from './model-loader';
import {MaterialFade} from './material-fade';
import {createSchedule} from './showcase-schedule';
import {qualitySettings,initialQuality,PerformanceMonitor,type Quality} from './quality';
/** Unbounded wheel/swipe progress drives repeated paths; time never advances models. */
export function mountOrbital(host:HTMLElement,resumeProgress:number=config.initialProgress,onError?:()=>void):()=>void{
 const startedAt=performance.now();
 const diagnostics=import.meta.env.DEV||new URLSearchParams(location.search).get('qa')==='1';
 const section=host.closest<HTMLElement>('[data-showcase]')!,stage=section.querySelector<HTMLElement>('.workbench')!;
 const controls=section.querySelector<HTMLElement>('[data-scene-controls]')!,hint=section.querySelector<HTMLElement>('.scene-hint')!;
 const progressBar=section.querySelector<HTMLElement>('.path-progress')!,progressFill=progressBar.querySelector<HTMLElement>('span')!;
 const status=section.querySelector<HTMLElement>('.scene-state')!;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=()=>host.clientWidth<600;
 const memory=(navigator as Navigator&{deviceMemory?:number}).deviceMemory;
 const automaticQuality=()=>initialQuality(memory,mobile(),navigator.hardwareConcurrency||4);
 const qualitySelect=section.querySelector<HTMLSelectElement>('select[data-quality]')!;
 const saveData=(navigator as Navigator&{connection?:{saveData:boolean}}).connection?.saveData;
 const fallback=(reason:string)=>{section.classList.add('is-static');section.classList.remove('is-active');host.dataset.state=reason;status.textContent='전체 서비스 목록을 표시합니다.';};
 if(reduced.matches||saveData){fallback(reduced.matches?'reduced-motion':'save-data');return ()=>{};}
 const featured=(JSON.parse(host.dataset.featured??'[]') as Featured[]);
 let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'});}catch{fallback('fallback');return ()=>{};}
 const metrics=diagnostics?new RenderMetrics(renderer):undefined;
 let initializing=true,firstSubmission=true,paintRequested=true;
 let disposed=false,lost=false,visible=true,raf=0,progress=0,renderCount=0,requestedAt=0;
 let manualQuality=qualitySelect.value!=='auto';
 let baseQuality=manualQuality?qualitySelect.value as Quality:automaticQuality(),adaptiveStage=0;
 let profile=qualitySettings(baseQuality,adaptiveStage),quality=profile.quality;
 let monitor=new PerformanceMonitor(),lastFrame=0,lastFrameEnd=0;
 const frameTimes:number[]=[];
 const events=new AbortController(),signal=events.signal;
 section.hidden=false;section.classList.remove('is-static');section.classList.add('is-active');controls.hidden=false;hint.hidden=false;progressBar.hidden=false;
 const canvas=renderer.domElement;host.append(canvas);canvas.setAttribute('aria-hidden','true');
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.86;
 renderer.shadowMap.enabled=false;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,120);
 let workbench:ReturnType<typeof buildWorkbench>;
 try{workbench=buildWorkbench(scene,renderer,invalidate);}catch{
  metrics?.dispose();renderer.dispose();canvas.remove();fallback('fallback');
  return ()=>{};
 }
 const set=workbench;
 const {geometries,materials,textures,instances,turntable:deck}=set;
 const cache=new ModelCache(renderer,false,metrics?invalidate:undefined);
 const materialFade=new MaterialFade();
 type Slot={id:string;station:ReturnType<typeof set.createStation>;service?:Featured;lease?:ModelLease;version:number;controller:AbortController;placeholder:THREE.Object3D;fade:THREE.Material[]};
 type Actor={service:Featured;station:Slot['station'];slot:Slot};
 const pool:Slot[]=[];
 let entries:Actor[]=[];
 const actors=new Map<Slot,Actor>();
 function fading(slot:Slot){
  const mats=new Set<THREE.Material>();
  slot.station.group.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh&&!m.userData.contactShadow)for(const mat of Array.isArray(m.material)?m.material:[m.material])mats.add(mat);});
  slot.fade=[...mats];
 }
 function newSlot(){
  const id=`slot-${pool.length}`,station=set.createStation(id);
  const slot:Slot={id,station,version:0,controller:new AbortController(),placeholder:station.sculpture.children[0],fade:[]};
  const clones=new Map<THREE.Material,THREE.Material>();
  station.group.traverse(o=>{
   const mesh=o as THREE.Mesh;
   if(!mesh.isMesh||mesh.userData.contactShadow)return;
   const copy=(material:THREE.Material)=>{
    let clone=clones.get(material);
    if(!clone){clone=material.clone();clones.set(material,clone);materials.add(clone);}
    return clone;
   };
   mesh.material=Array.isArray(mesh.material)?mesh.material.map(copy):copy(mesh.material);
   mesh.userData.authoredCaster=mesh.castShadow;
   mesh.castShadow=mesh.castShadow&&profile.shadow===2048;
  });
  station.group.visible=false;
  pool.push(slot);
  return slot;
 }
 function release(slot:Slot){
  slot.version++;slot.controller.abort();slot.lease?.release();slot.lease=undefined;
  slot.service=undefined;actors.delete(slot);slot.station.light.intensity=0;slot.station.group.visible=false;slot.placeholder.visible=true;
 }
 const pendingModels=new Set<Promise<void>>();
 function loadModel(slot:Slot,service:Featured){
  const version=++slot.version;
  slot.controller.abort();slot.controller=new AbortController();
  if(!slot.lease)slot.station.group.userData.modelState='loading';
  const pending=cache.acquire(service,slot.controller.signal,profile.lod).then(lease=>{
   if(disposed||version!==slot.version){lease.release();return;}
   slot.lease?.release();slot.lease=lease;slot.placeholder.visible=false;
   slot.station.sculpture.add(lease.group);
   slot.station.group.userData.modelState=lease.status;
   updateCaster(slot);
   fading(slot);layoutDirty=true;invalidate();
   cache.prune(keepModels,profile.active+2,profile.lod);
  }).catch(()=>{if(!disposed&&version===slot.version&&!slot.lease){slot.station.group.userData.modelState='fallback';invalidate();}});
  pendingModels.add(pending);void pending.finally(()=>pendingModels.delete(pending));
 }
 function updateCaster(slot:Slot){
  slot.station.group.traverse(object=>{if((object as THREE.Mesh).isMesh&&!object.userData.contactShadow)object.castShadow=(object.userData.authoredCaster??true)&&profile.shadow===2048;});
 }
 function assign(slot:Slot,service:Featured){
  release(slot);
  slot.service=service;
  actors.set(slot,{service,station:slot.station,slot});
  slot.station.light.intensity=service.slug===hovered?12:4;
  fading(slot);
  loadModel(slot,service);
 }
 let filtered=featured;let mobilePath=mobile(),path=createShowcasePath({mobile:mobilePath,capacity:profile.active});
 let schedule=createSchedule(filtered.length,profile.active,path.gap);
 let pendingProgress:number|undefined,layoutDirty=true,labelsDirty=true,inputX=0,inputY=0,hoverPending=false;
 let keepModels:Featured[]=[];
 let nextPreload:Featured|undefined,previousPreload:Featured|undefined;
 const wanted:typeof entries=[];
 const connected=new Set<string>();
 const hitTest=createHitTest(camera,canvas,deck,set.world);
 function updateSchedule(){set.setStationLightCount(Math.min(featured.length,profile.active));schedule=createSchedule(filtered.length,profile.active,path.gap);layoutDirty=true;invalidate();}
 function move(delta:number){pendingProgress=(pendingProgress??progress)+delta;invalidate();}
 const phases=new Map(featured.map(service=>[service.slug,{...path.sample(0),local:0}]));
 if(config.debugPath||(import.meta.env.DEV&&new URL(location.href).searchParams.get('pathDebug')==='1')){const debug=new THREE.Group();debug.name='development-path';scene.add(debug);for(const [curve,color] of [[path.entry,'#65d5d0'],[path.orbit,'#dfbd80'],[path.exit,'#a5c9f7']] as const){const geometry=new THREE.BufferGeometry().setFromPoints(curve.getSpacedPoints(300));geometries.add(geometry);const mat=new THREE.LineBasicMaterial({color,depthTest:false});materials.add(mat);debug.add(new THREE.Line(geometry,mat));}host.dataset.debugPath='true';}
 const rendererSize=new THREE.Vector2();
 const labels=new Map([...host.querySelectorAll<HTMLAnchorElement>('[data-model-label]')].map(label=>[label.dataset.modelLabel!,label]));
 const labelWorld=new THREE.Vector3(),labelProjected=new THREE.Vector3();
 const labelScreens=new Map(featured.map(service=>[service.slug,{x:0,y:0,visible:false}]));
 let hovered:string|null=null;
 // Sensitivity is recalculated from live layout; resizing never changes the route clock.
 const inputDistances={wheel:1,drag:1};
 let viewportWidth=0,viewportHeight=0;
 const pipeline=createRenderPipeline(renderer,scene,camera);
 function configurePipeline(){host.dataset.antialias=pipeline.configure(profile);}
 configurePipeline();
 function positionCamera(){const view=mobile()?config.camera.mobile:config.camera.desktop;camera.fov=view.fov;
  const target=new THREE.Vector3(...view.target),position=new THREE.Vector3(Math.sin(view.azimuth)*view.distance,view.height,Math.cos(view.azimuth)*view.distance);
  // Fit the stage on portrait tablets too; wide desktop framing stays unchanged.
  const offset=position.clone().sub(target),halfH=Math.atan(Math.tan(THREE.MathUtils.degToRad(view.fov/2))*camera.aspect);offset.setLength(Math.max(offset.length(),config.camera.fitRadius/Math.sin(halfH)));position.copy(target).add(offset);
  camera.position.copy(position);camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
 function resize(){if(disposed||lost)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
  const layoutChanged=viewportWidth!==w||viewportHeight!==h;
  viewportWidth=w;viewportHeight=h;resetWheelBounds();
  inputDistances.wheel=Math.max(1,document.documentElement.clientHeight)*config.wheelViewportHeightsPerCycle;
  inputDistances.drag=w*config.dragStageWidthsPerCycle;
  if(mobilePath!==mobile()){
   mobilePath=mobile();path=createShowcasePath({mobile:mobilePath,capacity:profile.active});updateSchedule();
   if(!manualQuality){baseQuality=automaticQuality();adaptiveStage=0;monitor=new PerformanceMonitor();applyQuality();return;}
  }
  renderer.shadowMap.enabled=profile.shadow>0;set.key.shadow.mapSize.set(profile.shadow||512,profile.shadow||512);const nativeDpr=devicePixelRatio||1;
  const scale=adaptiveStage>=8?.58:adaptiveStage===7?.67:adaptiveStage>=2?.76:adaptiveStage===1?.88:1;
  const adaptiveDpr=Math.max(.65,nativeDpr*scale);
  const ratio=Math.min(nativeDpr,adaptiveDpr,profile.dpr,mobile()?1.5:2,renderer.capabilities.maxTextureSize/Math.max(w,h));
  if(ratio!==renderer.getPixelRatio())renderer.setPixelRatio(ratio);
  const size=renderer.getSize(rendererSize);
  if(size.x!==w||size.y!==h)renderer.setSize(w,h,false);
  if(layoutChanged){camera.aspect=w/h;positionCamera();labelsDirty=true;}
  pipeline.resize(w,h,renderer.getPixelRatio(),profile.bloomScale);
  invalidate();
 }
 function applyProgress(value:number){progress=value;
  let next:Featured|undefined,previous:Featured|undefined,max=-Infinity,min=Infinity;
  for(let index=0;index<filtered.length;index++){
   const service=filtered[index],local=schedule.local(progress,index);
   if(local>=1){
    if(local>max){max=local;next=service;}
    if(local<min){min=local;previous=service;}
   }
  }
  let membershipChanged=false;
  for(const slot of pool)if(slot.service){
   const index=filtered.indexOf(slot.service);
   if(index<0||schedule.local(progress,index)>=1){
    labels.get(slot.service.slug)!.hidden=true;
    release(slot);
    membershipChanged=true;
   }
  }
  wanted.length=0;
  connected.clear();
  for(let index=0;index<filtered.length;index++){
   const service=filtered[index],local=schedule.local(progress,index);
   if(local>=1)continue;
   let slot=pool.find(slot=>slot.service===service);
   if(!slot){
    slot=pool.find(slot=>!slot.service)??newSlot();
    assign(slot,service);
    membershipChanged=true;
   }
   const sample=phases.get(service.slug)!;
   path.sample(local,sample);sample.local=local;
   const station=slot.station;
   station.group.position.copy(sample.position);
   station.light.position.copy(sample.position);station.light.position.y+=.58;
   station.group.visible=true;
   const fade=THREE.MathUtils.smoothstep(local,0,.035)*(1-THREE.MathUtils.smoothstep(local,.965,1));
   for(const material of slot.fade)materialFade.apply(material,fade);
   if(sample.phase==='orbit')connected.add(slot.id);
   wanted.push(actors.get(slot)!);
  }
  entries=wanted;
  if(membershipChanged||next!==nextPreload||previous!==previousPreload){
   nextPreload=next;previousPreload=previous;
   if(next)cache.preload(next,profile.lod);
   if(previous&&previous!==next)cache.preload(previous,profile.lod);
   keepModels=[...entries.map(entry=>entry.service),...[next,previous].filter((s):s is Featured=>!!s)];
   cache.prune(keepModels,profile.active+2,profile.lod);
  }
  if(diagnostics)for(const service of featured){
   if(entries.some(entry=>entry.service===service))continue;
   const index=filtered.indexOf(service),local=index<0?schedule.period:schedule.local(progress,index),sample=phases.get(service.slug)!;
   path.sample(local,sample);sample.local=local;
  }
  const geometryStart=metrics?performance.now():0;
  set.updateConnections(connected);
  if(metrics)metrics.geometryMs+=performance.now()-geometryStart;
  const cycle=schedule.local(progress,0)/schedule.period;const fill=`scaleX(${cycle})`,valueText=String(Math.round(cycle*100));
  if(progressFill.style.transform!==fill)progressFill.style.transform=fill;
  if(progressBar.getAttribute('aria-valuenow')!==valueText)progressBar.setAttribute('aria-valuenow',valueText);
  if(host.dataset.progress!==String(progress))host.dataset.progress=String(progress);
  if(diagnostics){
   const timing=JSON.stringify({entryEnd:path.entryEnd,orbitEnd:path.orbitEnd,gap:schedule.gap,period:schedule.period,inputPeriod:path.period});
   if(host.dataset.timing!==timing)host.dataset.timing=timing;
  }
  if(profile.shadow===2048)renderer.shadowMap.needsUpdate=true;
  labelsDirty=true;
 }
 function invalidate(paint=true){paintRequested||=paint;if(!initializing&&!raf&&!disposed&&!lost&&visible&&!document.hidden){requestedAt=performance.now();raf=requestAnimationFrame(frame);}}
 function frame(){const queueWait=performance.now()-requestedAt;raf=0;resetWheelBounds();if(initializing||disposed||lost||!visible||document.hidden)return;
  const motionFrame=pendingProgress!==undefined&&pendingProgress!==progress;
  if(layoutDirty||pendingProgress!==undefined){
   applyProgress(pendingProgress??progress);
   pendingProgress=undefined;layoutDirty=false;
  }
  if(labelsDirty||hoverPending)scene.updateMatrixWorld();
  // DOM names stay crisp and accessible; project their anchors through the same camera.
  if(labelsDirty)for(const {service,station} of entries){
   const label=labels.get(service.slug)!,world=station.group.localToWorld(labelWorld.set(0,.7,1.35)),projected=labelProjected.copy(world).project(camera);
   const x=(projected.x*.5+.5)*viewportWidth,y=(-projected.y*.5+.5)*viewportHeight;
   let show=station.group.visible&&phases.get(service.slug)?.phase==='orbit'&&projected.z>=-1&&projected.z<=1&&x>=0&&x<=viewportWidth&&y>=0&&y<=viewportHeight;
   if(show){
    const start=metrics?performance.now():0;
    show=!hitTest.obscuresLabel(projected,world,station.group);
    if(metrics)metrics.raycastMs+=performance.now()-start;
   }
   const half=(mobile()?120:166)/2,clamped=THREE.MathUtils.clamp(x,half+12,viewportWidth-half-12);
   if(label.hidden===show)label.hidden=!show;
   if(show){
    const transform=`translate3d(${clamped}px,${y}px,0) translate(-50%,-50%)`,zIndex=String(Math.max(1,Math.round(100-camera.position.distanceTo(world))));
    if(label.style.transform!==transform)label.style.transform=transform;
    if(label.style.zIndex!==zIndex)label.style.zIndex=zIndex;
   }
   if(diagnostics){const screen=labelScreens.get(service.slug)!;screen.x=clamped;screen.y=y;screen.visible=show;}
  }
  labelsDirty=false;
  const hoverChanged=hoverPending&&highlight(hit(inputX,inputY)?.service.slug??null,false);
  hoverPending=false;
  if(!paintRequested&&!hoverChanged)return;
  paintRequested=false;
  if(diagnostics)host.dataset.input=JSON.stringify(inputDistances);

  const query=metrics?.begin()??null;
  const begin=performance.now();
  try{pipeline.render();}catch{
   dispose();fallback('fallback');onError?.();return;
  }finally{if(!disposed)metrics?.end(query);}
  renderCount++;
  if(firstSubmission){
   firstSubmission=false;
   if(diagnostics){
    host.dataset.firstSubmitMs=String(performance.now()-startedAt);
    void firstFrameFence(renderer.getContext() as WebGL2RenderingContext,signal).then(result=>{
     if(disposed)return;
     host.dataset.first3dFence=result;
     host.dataset.first3dMs=String(performance.now()-startedAt);
    });
   }
  }
  const elapsed=performance.now()-begin,interval=lastFrame?begin-lastFrame:0;lastFrame=begin;
  // A gap caused by an idle user is not a slow animation frame.
  if(metrics&&interval>0&&interval<250){frameTimes.push(interval);if(frameTimes.length>180)frameTimes.shift();}
  const contiguous=lastFrameEnd>0&&requestedAt-lastFrameEnd<22;
  lastFrameEnd=performance.now();
  const target=quality==='low'?33:quality==='balanced'?25:17;
  const work=Math.max(elapsed,queueWait);
  if(!manualQuality&&motionFrame&&(contiguous||work>target)){
   const change=monitor.observe(Math.max(contiguous?interval:0,work),target);
   const maxStage=baseQuality==='low'?2:baseQuality==='balanced'?6:12;
   const next=THREE.MathUtils.clamp(adaptiveStage+change,0,maxStage);
   if(next!==adaptiveStage)queueMicrotask(()=>{if(!disposed&&!manualQuality){adaptiveStage=next;applyQuality();}});
  }
  if(metrics){
  host.dataset.performance=JSON.stringify({inputMs:metrics.inputMs,geometryMs:metrics.geometryMs,raycastMs:metrics.raycastMs,gpuMs:metrics.gpuMs,gpuSamples:metrics.gpuSamples,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,frames:frameTimes.length,meanFrameMs:frameTimes.length?frameTimes.reduce((a,b)=>a+b,0)/frameTimes.length:0,submitMs:elapsed,queueWaitMs:queueWait,memory:renderer.info.memory,cache:cache.stats(),active:entries.length});
  metrics.inputMs=metrics.geometryMs=metrics.raycastMs=0;
  // Small declarative diagnostics make actual transforms, occlusion depth and parking testable.
  host.dataset.orbit=JSON.stringify(featured.map(service=>{const entry=entries.find(e=>e.service.slug===service.slug),phase=phases.get(service.slug)!,p=phase.position;
   const projected=entry?entry.station.sculpture.localToWorld(new THREE.Vector3(0,.9,0)).project(camera):p.clone().project(camera),label=labelScreens.get(service.slug);
   return {slug:service.slug,visible:!!entry,phase:phase.phase,segment:phase.segment,local:phase.local,connected:!!entry&&phase.phase==='orbit',x:p.x,y:p.y,z:p.z,yaw:0,distance:camera.position.distanceTo(p),screenX:(projected.x*.5+.5)*viewportWidth,screenY:(-.5*projected.y+.5)*viewportHeight,labelX:label?.x,labelY:label?.y,labelVisible:!!entry&&!!label?.visible,modelState:entry?.station.group.userData.modelState};}));
  host.dataset.fixed=JSON.stringify({deck:deck.rotation.toArray().slice(0,3),core:set.coreEmitter.getWorldPosition(new THREE.Vector3()).toArray(),camera:camera.position.toArray()});
  }
  if(diagnostics)host.dataset.renderCount=String(renderCount);
  const dpr=String(renderer.getPixelRatio()),bloom=profile.bloom?'selective':'off',stage=String(adaptiveStage);
  if(host.dataset.dpr!==dpr)host.dataset.dpr=dpr;
  if(host.dataset.bloom!==bloom)host.dataset.bloom=bloom;
  if(host.dataset.quality!==quality)host.dataset.quality=quality;
  if(host.dataset.adaptiveStage!==stage)host.dataset.adaptiveStage=stage;
  if(host.dataset.ready!=='true'){host.dataset.ready='true';host.dataset.state='webgl';}
 }
 function hit(x:number,y:number){
  if(!metrics)return hitTest.pick(x,y,entries);
  const start=performance.now();
  try{return hitTest.pick(x,y,entries);}finally{metrics.raycastMs+=performance.now()-start;}
 }
 const highlight=(slug:string|null,render=true)=>{if(hovered===slug)return false;hovered=slug;canvas.dataset.hover=String(!!slug);for(const label of labels.values())label.classList.toggle('is-selected',label.dataset.modelLabel===slug);for(const {service,station} of entries)station.light.intensity=service.slug===slug?12:4;if(render)invalidate();return true;};
 const resetWheelBounds=bindOrbitalInput(host,signal,{
  progress:()=>pendingProgress??progress,
  move:(pixels,source)=>move(pixels/inputDistances[source]*path.period),
  hover:(x,y)=>{inputX=x;inputY=y;hoverPending=true;invalidate(false);},
  clearHover:()=>{hoverPending=false;highlight(null);},
  click:(x,y)=>{if(!initializing&&!lost){const entry=hit(x,y);if(entry)location.assign(entry.service.url);}},
  focus:highlight,
  wheelEnabled:()=>!lost&&!disposed,
  labels:labels.values(),
  measure:metrics?milliseconds=>{metrics.inputMs+=milliseconds;}:undefined,
 });
 function applyQuality(){
  const old=profile;
  const tier=adaptiveStage>6?'balanced':baseQuality;
  const stage=adaptiveStage>6?adaptiveStage-6:adaptiveStage;
  profile=qualitySettings(tier,stage);
  quality=profile.quality;
  if(old.samples!==profile.samples||old.bloom!==profile.bloom)configurePipeline();
  if(old.shadow!==profile.shadow){
   set.key.shadow.map?.dispose();set.key.shadow.map=null;
   for(const slot of pool)updateCaster(slot);
   renderer.shadowMap.needsUpdate=true;
  }
  if(old.lighting!==profile.lighting||old.segments!==profile.segments){
   set.setDetail(profile.segments,profile.lighting);
   layoutDirty=true;
  }
  if(old.active!==profile.active){
   for(const slot of pool.slice(profile.active)){
    if(slot.service)labels.get(slot.service.slug)!.hidden=true;
    release(slot);
   }
   path=createShowcasePath({mobile:mobilePath,capacity:profile.active});
   updateSchedule();
  }
  if(old.lod!==profile.lod){
   nextPreload=previousPreload=undefined;
   for(const slot of pool)if(slot.service&&(slot.service.modelType??(slot.service.exhibit?'procedural':'poster'))==='procedural')loadModel(slot,slot.service);
   layoutDirty=true;
  }
  resize();
 }
 qualitySelect.addEventListener('change',()=>{
  manualQuality=qualitySelect.value!=='auto';
  baseQuality=manualQuality?qualitySelect.value as Quality:automaticQuality();
  adaptiveStage=0;monitor=new PerformanceMonitor();applyQuality();
 },{signal});
 for(const button of section.querySelectorAll<HTMLButtonElement>('[data-step]'))button.addEventListener('click',()=>move(Number(button.dataset.step)*schedule.gap),{signal});
 document.addEventListener('ravirgo:select',e=>highlight((e as CustomEvent).detail.slug),{signal});
 const filter=()=>{
  const shown=new Set([...document.querySelectorAll<HTMLElement>('[data-service]:not([hidden])')].map(row=>row.dataset.service));
  filtered=featured.filter(service=>shown.has(service.slug));
  updateSchedule();
 };
 document.addEventListener('ravirgo:filter',filter,{signal});filter();
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0;}else invalidate();},{signal});
 const intersection=new IntersectionObserver(records=>{visible=records[0].isIntersecting;if(!visible&&raf){cancelAnimationFrame(raf);raf=0;}else invalidate();});intersection.observe(stage);
 const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);
 addEventListener('resize',resize,{signal});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;host.dataset.ready='false';canvas.hidden=true;for(const label of labels.values())label.hidden=true;if(raf)cancelAnimationFrame(raf);raf=0;host.dataset.state='context-lost';status.textContent='3D를 복구하는 동안 서비스 목록을 이용할 수 있습니다.';},{signal});
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;metrics?.restore();canvas.hidden=false;set.restoreEnvironment();renderer.shadowMap.needsUpdate=true;configurePipeline();resize();layoutDirty=true;status.textContent='3D 공간을 복구했습니다.';},{signal});
 addEventListener('pagehide',e=>{if(e.persisted){visible=false;if(raf)cancelAnimationFrame(raf);raf=0;}else dispose();},{signal});
 addEventListener('pageshow',e=>{if(e.persisted){visible=true;resize();}},{signal});
 function dispose(){if(disposed)return;disposed=true;events.abort();for(const slot of pool)release(slot);cache.dispose();if(raf)cancelAnimationFrame(raf);resizeObserver.disconnect();intersection.disconnect();pipeline.dispose();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const instance of instances)instance.dispose();for(const t of textures)t.dispose();set.disposeEnvironment();metrics?.dispose();renderer.dispose();canvas.remove();for(const label of labels.values())label.hidden=true;host.dataset.ready='false';section.classList.remove('is-active');section.classList.add('is-static');hint.hidden=true;progressBar.hidden=true;host.dataset.state='disposed';}
 set.setDetail(profile.segments,profile.lighting);
 host.dataset.state='loading';host.dataset.ready='false';host.dataset.quality=quality;
 if(diagnostics){delete host.dataset.first3dMs;delete host.dataset.first3dFence;}
 renderer.shadowMap.needsUpdate=true;
 resize();
 applyProgress(resumeProgress);layoutDirty=false;
 // Let the HTML and poster paint while assets arrive. Compile the main scene's
 // shaders in parallel when the driver supports it; the first frame warms the passes.
 void Promise.all([set.ready,...pendingModels]).then(async()=>{
  if(disposed)return;
  if(!lost){
   try{await renderer.compileAsync(scene,camera);}catch{/* Render will handle an unavailable context. */}
  }
  initializing=false;
  invalidate();
 });
 return dispose;
}
