import * as THREE from 'three';
import {showcaseConfig as c} from './showcase-config.ts';
export type PathPhase='before'|'entry'|'orbit'|'exit'|'after';
/** Horizontal closed orbit around the core; radii remain configurable. */
class ShowcaseOrbit extends THREE.Curve<THREE.Vector3>{
 constructor(){super();}
 getPoint(t:number,target=new THREE.Vector3()){
  const a=c.orbitStartAngle+t*Math.PI*2,front=THREE.MathUtils.clamp(-Math.sin(a)/.6,0,1);
  const r=THREE.MathUtils.lerp(c.orbitRadius,c.orbitFrontRadius,front*front*(3-2*front));
  return target.set(c.orbitCenter.x+r*Math.cos(a),c.modelHeight,c.orbitCenter.z-r*Math.sin(a));
 }
 getPointAt(t:number,target=new THREE.Vector3()){return this.getPoint(t,target);}
 getTangent(t:number,target=new THREE.Vector3()){
  // Wrapped central difference keeps tangents continuous at the closed seam.
  return target.copy(this.getPoint(t+.00001)).sub(this.getPoint(t-.00001)).normalize();
 }
 getTangentAt(t:number,target=new THREE.Vector3()){return this.getTangent(t,target);}
}
export function createShowcasePath({mobile=false,capacity=3}={}){
 const orbit=new ShowcaseOrbit(),join=orbit.getPoint(0),tangent=orbit.getTangent(0);
 // Exact shared endpoints and parallel tangent directions at entry→orbit→exit.
 const entry=new THREE.CubicBezierCurve3(new THREE.Vector3(...(mobile?c.entry.mobileStart:c.entry.start)),new THREE.Vector3(...c.entry.control),join.clone().addScaledVector(tangent,-c.entry.tangentLength),join.clone());
 const bendControl=new THREE.Vector3(...c.exit.bendControl),bendEnd=new THREE.Vector3(...c.exit.bendEnd);
 const exitA=new THREE.CubicBezierCurve3(join.clone(),join.clone().addScaledVector(tangent,c.exit.tangentLength),bendControl,bendEnd);
 const exitB=new THREE.CubicBezierCurve3(bendEnd.clone(),bendEnd.clone().add(bendEnd.clone().sub(bendControl)),new THREE.Vector3(...c.exit.control),new THREE.Vector3(...c.exit.end));
 const exit=new THREE.CurvePath<THREE.Vector3>();exit.add(exitA);exit.add(exitB);
 for(const curve of [entry,exitA,exitB,exit]){curve.arcLengthDivisions=1600;curve.updateArcLengths();}
 const ratios=capacity>=4?{entry:.005,orbit:.99,exit:.005}:c.phaseRatios;
 const sum=ratios.entry+ratios.orbit+ratios.exit;
 const entryEnd=ratios.entry/sum,orbitEnd=entryEnd+ratios.orbit/sum;
 // Preserve the original opposite rest positions for a two-service catalogue.
 const gap=c.modelPhaseGap*(orbitEnd-entryEnd);
 function sample(local:number,result:{position:THREE.Vector3;phase:PathPhase;segment:number}={position:new THREE.Vector3(),phase:'before',segment:0}){
  const position=result.position;
  // Wheel accumulation and cycle wrapping can differ by a sub-pixel input rounding at the dock.
  if(Math.abs(local-entryEnd)<1e-7)local=entryEnd;
  if(Math.abs(local-orbitEnd)<1e-7)local=orbitEnd;
  if(local<0){entry.getPoint(0,position);result.phase='before';result.segment=0;}
  else if(local>1){exitB.getPoint(1,position);result.phase='after';result.segment=1;}
  else if(local<entryEnd){result.segment=local/entryEnd;entry.getPointAt(result.segment,position);result.phase='entry';}
  else if(local<=orbitEnd){result.segment=(local-entryEnd)/(orbitEnd-entryEnd);orbit.getPointAt(result.segment,position);result.phase='orbit';}
  else{result.segment=(local-orbitEnd)/(1-orbitEnd);const point=exit.getPointAt(result.segment);if(point)position.copy(point);result.phase='exit';}
  return result;
 }
 const period=1+c.cyclePause;
 // Wrap only while offstage: each visible traversal still contains one whole circle.
 function modelProgress(global:number,index:number){const raw=global-index*gap;return ((raw%period)+period)%period;}
 return {entry,orbit,exit,entryEnd,orbitEnd,gap,period,sample,modelProgress};
}
