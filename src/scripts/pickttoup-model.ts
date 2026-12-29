import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Original mascot reconstructed as a solid, podium-scale sculpture.
 * +Z is its face. The tinted dome uses alpha rather than a second transmission pass. */
export function buildPickttoup(parent:THREE.Group,geometries:Set<THREE.BufferGeometry>,materials:Set<THREE.Material>,compact:boolean,low=false){
 const own=<T extends THREE.BufferGeometry>(g:T)=>{geometries.add(g);return g;};
 const material=(p:THREE.MeshPhysicalMaterialParameters)=>{const m=new THREE.MeshPhysicalMaterial(p);materials.add(m);return m;};
 const plastic=material({color:0xe9f2ff,roughness:.25,metalness:.12,clearcoat:low?0:.65,clearcoatRoughness:.22});
 const trim=material({color:0xb7d9f4,roughness:.24,metalness:.42});
 const visor=material({color:0x071321,roughness:.16,metalness:.28,clearcoat:low?0:.7});
 const led=material({color:0x28eaff,emissive:0x00cfe9,emissiveIntensity:1.8,roughness:.4});
 const cap=material({color:0xf4b62e,roughness:.22,metalness:.8});
 // Front-face alpha and no depth writes keep all four solid balls visible on mobile.
 const glass=material({color:0x87d8ff,roughness:.15,metalness:.08,transparent:true,opacity:.28,depthWrite:false,clearcoat:low?0:1,clearcoatRoughness:.1});
 const w=low?12:compact?18:24,h=low?8:compact?12:16;
 const sphere=own(new THREE.SphereGeometry(1,w,h));
 const add=(name:string,g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number)=>{const o=new THREE.Mesh(g,m);o.name=name;o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
 const ellipsoid=(name:string,m:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{const o=add(name,sphere,m,x,y,z);o.scale.set(sx,sy,sz);return o;};
 const bevel=low?2:compact?3:4;
 add('pickttoup-body',own(new RoundedBoxGeometry(1.51,.91,1.02,bevel,.43)),plastic,0,.55,0);
 for(const side of [-1,1]){
  const arm=ellipsoid('pickttoup-arm',plastic,side*.82,.64,.01,.20,.39,.20);arm.rotation.z=-side*.70;
  ellipsoid('pickttoup-foot',plastic,side*.39,.13,.18,.24,.14,.26);
 }
 const face=new THREE.Shape(),x=.55,y=.21,r=.18;
 face.moveTo(-x+r,-y);face.lineTo(x-r,-y);face.quadraticCurveTo(x,-y,x,-y+r);face.lineTo(x,y-r);face.quadraticCurveTo(x,y,x-r,y);face.lineTo(-x+r,y);face.quadraticCurveTo(-x,y,-x,y-r);face.lineTo(-x,-y+r);face.quadraticCurveTo(-x,-y,-x+r,-y);
 add('pickttoup-visor',own(new THREE.ExtrudeGeometry(face,{depth:.08,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:bevel,curveSegments:low?4:compact?6:10})),visor,0,.58,.46);
 // Rounded arch strokes, not a texture or flat sticker.
 for(const side of [-1,1]){
  const cx=side*.285,points=Array.from({length:9},(_,i)=>{const t=i*Math.PI/8;return new THREE.Vector3(cx-.13*Math.cos(t),.56+.105*Math.sin(t),.576);});
  const eye=add('pickttoup-smile-eye',own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),low?10:compact?14:20,.035,low?5:8,false)),led,0,0,0);
  eye.userData.bloom=true;
  for(const p of [points[0],points[8]]){const tip=ellipsoid('pickttoup-eye-tip',led,p.x,p.y,p.z,.035,.035,.035);tip.userData.bloom=true;}
 }
 // The globe is a cut sphere with a real circular rim meeting the body.
 const centerY=1.47,radius=.77,theta=2.28;
 const rimRadius=radius*Math.sin(theta),rimY=centerY+radius*Math.cos(theta);
 const ring=add('pickttoup-dome-rim',own(new THREE.TorusGeometry(rimRadius,.045,low?5:8,low?20:compact?32:48)),trim,0,rimY,0);ring.rotation.x=Math.PI/2;
 const balls=[
  {name:'yellow',color:0xffc20b,x:-.055,y:1.86,z:.16,r:.185},
  {name:'blue',color:0x00aeee,x:.365,y:1.58,z:.15,r:.183},
  {name:'pink',color:0xff438d,x:-.365,y:1.42,z:.18,r:.181},
  {name:'purple',color:0xb05aee,x:.055,y:1.22,z:.26,r:.187},
 ];
 for(const b of balls){const candy=material({color:b.color,roughness:.23,metalness:.09,clearcoat:low?0:.7,clearcoatRoughness:.15});ellipsoid(`pickttoup-ball-${b.name}`,candy,b.x,b.y,b.z,b.r,b.r,b.r);}
 const dome=add('pickttoup-glass-dome',own(new THREE.SphereGeometry(radius,low?16:compact?24:32,low?10:compact?16:20,0,Math.PI*2,0,theta)),glass,0,centerY,0);
 dome.renderOrder=1;dome.castShadow=false;dome.receiveShadow=false;dome.userData.authoredCaster=false;
 // A low, gold button on top closes the globe's crown.
 ellipsoid('pickttoup-gold-cap',cap,0,2.225,0,.235,.09,.235);
}
