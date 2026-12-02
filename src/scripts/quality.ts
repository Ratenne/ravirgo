export const profiles={
 high:{dpr:2,bloom:.3,bloomScale:.5,samples:4,shadow:2048,active:5,segments:64,lod:0,lighting:'full'},
 balanced:{dpr:1.25,bloom:.14,bloomScale:.25,samples:0,shadow:1024,active:2,segments:32,lod:1,lighting:'limited'},
 low:{dpr:.9,bloom:0,bloomScale:0,samples:0,shadow:0,active:1,segments:16,lod:2,lighting:'simple'},
} as const;

export type Quality=keyof typeof profiles;
export type QualityProfile=(typeof profiles)[Quality];
const lower:Record<Quality,Quality>={high:'balanced',balanced:'low',low:'low'};
export function initialQuality(memory:number|undefined,mobile:boolean,cores:number):Quality{
 if(memory!==undefined&&memory<=2&&cores<=4)return 'low';
 return !mobile&&cores>=8&&(memory===undefined||memory>=8)?'high':'balanced';
}

export function qualitySettings(base:Quality,stage:number){
 const profile=profiles[base],next=profiles[lower[base]];
 const effects=stage>=3?next:profile,geometry=stage>=4?next:profile;
 return {
  ...profile, ...effects, quality:stage>=6?lower[base]:base,
  dpr:Math.min(stage>=6?next.dpr:profile.dpr,profile.dpr*(stage>=2?.76:stage===1?.88:1)),
  segments:geometry.segments,lod:geometry.lod,
  lighting:stage>=5?next.lighting:profile.lighting,
  active:stage>=6?next.active:profile.active,
 };
}

/** Measure only active frames. Slow and fast windows have distinct thresholds
 * and counts so a single spike or short pause cannot change quality. */
export class PerformanceMonitor {
 private warmup=24;
 private costs:number[]=[];
 private slow=0;
 private fast=0;

 observe(frameMs:number,targetMs=25){
  if(this.warmup>0){this.warmup--;return 0;}
  this.costs.push(frameMs);
  if(this.costs.length<30)return 0;
  this.costs.sort((a,b)=>a-b);
  const p80=this.costs[23];
  this.costs.length=0;
  this.slow=p80>targetMs*1.3?this.slow+1:0;
  this.fast=p80<Math.max(18,targetMs*.78)?this.fast+1:0;
  const change=this.slow>=3?1:this.fast>=6?-1:0;
  if(change){this.slow=this.fast=0;this.warmup=24;}
  return change;
 }
}
