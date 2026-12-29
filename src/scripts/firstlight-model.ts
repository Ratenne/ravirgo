import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** A small New Year's dawn diorama, matching Firstlight's midnight-blue and champagne-gold palette.
 * All details are solid meshes; no year-specific lettering or extra textures. +Z faces the viewer. */
export function buildFirstlight(parent:THREE.Group,geometries:Set<THREE.BufferGeometry>,materials:Set<THREE.Material>,compact:boolean,low=false){
 const own=<T extends THREE.BufferGeometry>(g:T)=>{geometries.add(g);return g;};
 const mat=(p:THREE.MeshPhysicalMaterialParameters)=>{const m=new THREE.MeshPhysicalMaterial(p);materials.add(m);return m;};
 const navy=mat({color:0x142b49,metalness:.25,roughness:.46});
 const sea=mat({color:0x235270,metalness:.35,roughness:.30,clearcoat:low?0:.55});
 const far=mat({color:0x526481,metalness:.08,roughness:.72});
 const near=mat({color:0x1b3958,metalness:.16,roughness:.55});
 const sun=mat({color:0xffc85c,emissive:0xff9d27,emissiveIntensity:1.05,roughness:.24,metalness:.12});
 const champagne=mat({color:0xf5d199,metalness:.65,roughness:.27,emissive:0x96612e,emissiveIntensity:.32});
 const shimmer=mat({color:0xffc97a,metalness:.45,roughness:.29,emissive:0xca7333,emissiveIntensity:.38});
 const add=(name:string,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.name=name;o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
 const bevel=low?1:compact?2:3;
 add('firstlight-midnight-base',own(new RoundedBoxGeometry(1.74,.18,1.12,bevel,.08)),navy,0,.09,0);
 add('firstlight-sea',own(new RoundedBoxGeometry(1.67,.045,1.04,bevel,.02)),sea,0,.192,0);
 // Layered ridges leave a central valley, so the gold sun appears to rise out of the horizon.
 function ridge(name:string,points:number[][],z:number,depth:number,m:THREE.Material){
  const shape=new THREE.Shape();shape.moveTo(points[0][0],.20);for(const [x,y] of points)shape.lineTo(x,y);shape.lineTo(points.at(-1)![0],.20);shape.closePath();
  return add(name,own(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:bevel,curveSegments:1})),m,0,0,z);
 }
 ridge('firstlight-distant-mountains',[[-.81,.52],[-.63,.70],[-.44,.59],[-.27,.46],[0,.44],[.21,.51],[.48,.73],[.81,.54]],-.47,.085,far);
 const sphere=own(new THREE.SphereGeometry(.43,low?16:compact?24:32,low?10:compact?16:20));
 const orb=add('firstlight-rising-sun',sphere,sun,0,.72,-.08);orb.userData.bloom=true;
 ridge('firstlight-horizon',[[-.82,.42],[-.67,.52],[-.52,.46],[-.34,.33],[-.14,.30],[.1,.30],[.34,.36],[.57,.49],[.82,.41]],.13,.09,near);
 // Gold rays are bevel-less 3D radial bars combined into a single mesh.
 function merge(parts:THREE.BufferGeometry[]){const g=mergeGeometries(parts);for(const p of parts)p.dispose();if(!g)throw new Error('Firstlight geometry merge failed');return own(g);}
 const rays:THREE.BufferGeometry[]=[];
 for(let i=0;i<7;i++){
  const a=Math.PI*(.09+i*.82/6),len=i%2===0?.11:.075,rad=.53+len/2;
  const g=new THREE.CylinderGeometry(.016,.016,len,low?5:8);g.rotateZ(a-Math.PI/2);g.translate(Math.cos(a)*rad,.72+Math.sin(a)*rad,-.09);rays.push(g);
 }
 const rayMesh=add('firstlight-golden-rays',merge(rays),champagne);rayMesh.userData.bloom=true;
 // Seven staggered warm gold glints on the sea give the diorama a visible depth cue.
 const reflections:THREE.BufferGeometry[]=[];
 for(let i=0;i<7;i++){const z=.255+i*.041,width=.16+i*.055;const g=new THREE.BoxGeometry(width,.014,.014+(i%2)*.006);g.translate((i%3-1)*.018,.224,z);reflections.push(g);}
 add('firstlight-sea-reflection',merge(reflections),shimmer);
 // Four-point wish stars: extruded, bevelled gold silhouettes (not flat images).
 function star(x:number,y:number,z:number,r:number){const shape=new THREE.Shape();for(let i=0;i<8;i++){const a=Math.PI/2+i*Math.PI/4,v=i%2===0?r:r*.27;const px=Math.cos(a)*v,py=Math.sin(a)*v;if(i===0)shape.moveTo(px,py);else shape.lineTo(px,py);}shape.closePath();const g=new THREE.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:true,bevelThickness:.006,bevelSize:.005,bevelSegments:bevel,curveSegments:1});g.translate(x,y,z);return g;}
 const stars=add('firstlight-wish-stars',merge([star(-.66,1.22,-.05,.10),star(.62,1.36,-.07,.13),star(.37,1.48,-.1,.06)]),champagne);stars.userData.bloom=true;
}
