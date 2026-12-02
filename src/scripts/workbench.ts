import {sceneTexture} from './scene/scene-textures';
import {batchStaticMeshes} from './scene/static-batches';
import * as THREE from 'three';
import {showcaseConfig} from './showcase-config';
import {defaultModel,normalizeModel,modelSpec} from './model-registry';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Authored architectural set, derived from the approved orbital-v2 model silhouettes. */
export function buildWorkbench(scene:THREE.Scene,renderer:THREE.WebGLRenderer,invalidate:()=>void){
 const instances=new Set<THREE.InstancedMesh>();
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
 const own=<T extends THREE.BufferGeometry>(g:T)=>{geometries.add(g);return g;};
 const material=(color:string,roughness:number,metalness:number)=>{const m=new THREE.MeshPhysicalMaterial({color,roughness,metalness});materials.add(m);return m;};
 const stone=material('#263244',.62,.06),edgeStone=material('#1b293b',.66,.06),gold=material('#c69750',.4,.92),darkSilver=material('#424f60',.32,.88),bronze=material('#8d795b',.38,.85);
 const lightMat=material('#ffcc76',.4,.1);lightMat.emissive.set('#ffb953');lightMat.emissiveIntensity=2.5;gold.anisotropy=.45;gold.anisotropyRotation=Math.PI/2;gold.clearcoat=.18;gold.clearcoatRoughness=.3;gold.envMapIntensity=.55;
 // Losslessly baked from the seeded stone, brushed metal and glow artwork.
 const textureReadiness:Promise<void>[]=[];
 const anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 function baked(name:string,color=false,repeat=true){
  const {texture,ready}=sceneTexture(name,{color,repeat,anisotropy,invalidate});
  textureReadiness.push(ready);textures.add(texture);
  return texture;
 }
 const stoneColor=baked('albedo',true),stoneRough=baked('rough'),stoneHeight=baked('height');
 for(const material of [stone,edgeStone]){
  material.map=stoneColor;material.roughnessMap=stoneRough;material.bumpMap=stoneHeight;
  material.bumpScale=.055;material.envMapIntensity=.23;material.specularIntensity=.32;
 }
 gold.roughnessMap=baked('brushed');gold.bumpMap=gold.roughnessMap;gold.bumpScale=.001;
 function studio(){const r=new RoomEnvironment();const card=new THREE.Mesh(new THREE.PlaneGeometry(6,8),new THREE.MeshBasicMaterial({color:'#92734d'}));card.position.set(-3,2,2);card.lookAt(0,1,0);r.add(card);return r;}
 const pmrem=new THREE.PMREMGenerator(renderer),room=studio();let environment=pmrem.fromScene(room,.035);scene.environment=environment.texture;scene.environmentIntensity=.75;room.dispose();pmrem.dispose();
 function restoreEnvironment(){environment.dispose();const p=new THREE.PMREMGenerator(renderer),r=studio();environment=p.fromScene(r,.035);scene.environment=environment.texture;r.dispose();p.dispose();}
 const world=new THREE.Group(),turntable=new THREE.Group();scene.add(world);world.add(turntable);
 function mesh(geometry:THREE.BufferGeometry,mat:THREE.Material,parent:THREE.Object3D,x=0,y=0,z=0,shadows=true){const m=new THREE.Mesh(geometry,mat);m.position.set(x,y,z);m.castShadow=shadows;m.receiveShadow=shadows;m.userData.bloom=mat===lightMat;parent.add(m);return m;}
 const geometryVariants=new Map<THREE.BufferGeometry,()=>THREE.BufferGeometry>();
 const reducedGeometries=new Map<THREE.BufferGeometry,THREE.BufferGeometry>();
 function lowerDetail(geometry:THREE.BufferGeometry){
  const factory=geometryVariants.get(geometry);
  if(!factory)return geometry;
  let reduced=reducedGeometries.get(geometry);
  if(!reduced){reduced=factory();reducedGeometries.set(geometry,reduced);}
  return reduced;
 }
 const boxes=new Map<string,THREE.BufferGeometry>(),cylinders=new Map<string,THREE.BufferGeometry>(),rings=new Map<string,THREE.BufferGeometry>();
 function box(w:number,h:number,d:number,mat:THREE.Material,parent:THREE.Object3D,x=0,y=0,z=0,bevel=.025){
  const key=`${w}/${h}/${d}/${bevel}`;
  let geometry=boxes.get(key);
  if(!geometry){geometry=own(new RoundedBoxGeometry(w,h,d,2,bevel));boxes.set(key,geometry);}
  return mesh(geometry,mat,parent,x,y,z);
 }
 function cylinder(radius:number,h:number,mat:THREE.Material,parent:THREE.Object3D,x=0,y=0,z=0){const id=`${radius}/${h}`,existing=cylinders.get(id);if(existing)return mesh(existing,mat,parent,x,y,z);const bevel=Math.min(.04,h*.28),profile=[new THREE.Vector2(0,-h/2),new THREE.Vector2(radius-bevel,-h/2)];for(let i=1;i<=6;i++){const angle=i/6*Math.PI/2;profile.push(new THREE.Vector2(radius-bevel+Math.sin(angle)*bevel,-h/2+bevel-Math.cos(angle)*bevel));}profile.push(new THREE.Vector2(radius,h/2-bevel));for(let i=1;i<=6;i++){const angle=i/6*Math.PI/2;profile.push(new THREE.Vector2(radius-bevel+Math.cos(angle)*bevel,h/2-bevel+Math.sin(angle)*bevel));}profile.push(new THREE.Vector2(0,h/2));const build=(segments:number)=>{const g=own(new THREE.LatheGeometry(profile,segments));const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++){if(Math.abs(p.getY(i))>h/2-.04){uv.setXY(i,p.getX(i)*.18,p.getZ(i)*.18);}else uv.setXY(i,Math.atan2(p.getX(i),p.getZ(i))*radius*.18,p.getY(i)*.5);}return g;};const geometry=build(160);geometryVariants.set(geometry,()=>build(48));cylinders.set(id,geometry);return mesh(geometry,mat,parent,x,y,z);}
 function ring(r:number,y:number,mat:THREE.Material,parent:THREE.Object3D,x=0,z=0,tube=.015){const id=`${r}/${tube}`;
  let geometry=rings.get(id);
  if(!geometry){geometry=own(new THREE.TorusGeometry(r,tube,12,160));rings.set(id,geometry);geometryVariants.set(geometry,()=>own(new THREE.TorusGeometry(r,tube,6,64)));}
  const m=mesh(geometry,mat,parent,x,y,z,false);m.rotation.x=-Math.PI/2;return m;}
 function arcSlab(outer:number,inner:number,h:number,y:number,mat:THREE.Material,parent:THREE.Object3D,start=0,end=Math.PI){const shape=new THREE.Shape();shape.absarc(0,0,outer,start,end,false);shape.lineTo(Math.cos(end)*inner,Math.sin(end)*inner);shape.absarc(0,0,inner,end,start,true);shape.closePath();const g=own(new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelSize:.015,bevelThickness:.015,bevelSegments:2,curveSegments:Math.max(3,Math.min(72,Math.ceil(72*(end-start)/Math.PI)))}));const m=mesh(g,mat,parent,0,y,0);m.rotation.x=-Math.PI/2;return m;}
 // The poster's terrace fills the foreground; the circular deck sits inside it.
 cylinder(13,.38,edgeStone,world,0,-.66,0);
 cylinder(10.8,.32,stone,world,0,-.34,0);
 cylinder(6.6,.72,edgeStone,turntable,0,.18,0);
 cylinder(6.53,.09,stone,turntable,0,.585,0);
 ring(6.58,-.155,lightMat,turntable,0,0,.028);
 const underglow=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{color:{value:new THREE.Color('#ffb04f')}},vertexShader:'varying vec2 local;void main(){local=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 local;uniform vec3 color;void main(){float d=(length(local)-6.62)/.23;float glow=exp(-d*d)*.6;gl_FragColor=vec4(color,glow);}'});
 materials.add(underglow);
 const wash=mesh(own(new THREE.RingGeometry(6.52,7.35,192)),underglow,world,0,-.148,0,false);wash.rotation.x=-Math.PI/2;
 ring(6.51,.635,gold,turntable,0,0,.014);
 ring(5.7,.638,darkSilver,turntable,0,0,.012);
 ring(7.7,-.172,darkSilver,world,0,0,.018);
 // A broad, flush bronze rim leaves a real opening at the front-left stairs.
 const stairAngle=-.48,opening=.14,front=-Math.PI/2+stairAngle;
 arcSlab(6.61,6.28,.025,.64,bronze,turntable,front+opening,front+Math.PI*2-opening);
 for(let i=0;i<16;i++){
  const a=i/16*Math.PI*2;
  const seam=box(.81,.008,.014,edgeStone,turntable,Math.sin(a)*6.09,.64,Math.cos(a)*6.09,.001);seam.rotation.y=a+Math.PI/2;
 }
 for(let i=0;i<20;i++){
  const a=i/20*Math.PI*2;
  const seam=box(3.3,.008,.016,edgeStone,world,Math.sin(a)*8.3,-.172,Math.cos(a)*8.3,.001);seam.rotation.y=a+Math.PI/2;
 }
 const stairs=new THREE.Group();stairs.rotation.y=stairAngle;world.add(stairs);
 for(let i=0;i<3;i++)box(1.65,.21,.46,stone,stairs,0,-.065+i*.24,7.42-i*.44,.018);
 for(const sign of [-1,1]){const cheek=box(.3,.27,1.62,edgeStone,stairs,sign*.98,.29,6.94);cheek.rotation.x=.46;}
 arcSlab(8.9,7.85,.32,-.15,edgeStone,world,.06,Math.PI-.06);
 arcSlab(8.93,7.82,.035,.19,stone,world,.06,Math.PI-.06);
 arcSlab(7.88,7.84,.018,.21,gold,world,1.1,1.8);
 // A continuous curved parapet and paired side piers frame the landscape.
 for(let i=0;i<18;i++){
  const start=-.18+i*(Math.PI+.36)/18,end=start+(Math.PI+.36)/18-.004;
  arcSlab(10.05,9.5,2.05,-.18,edgeStone,world,start,end);
  arcSlab(10.07,9.48,.045,1.88,stone,world,start,end);
 }
 for(const side of [-1,1]){
  for(let i=0;i<2;i++){
   const x=side*(8.55+i*.86);
   box(.53,7.4,.82,edgeStone,world,x,5.6,-5.45,.025);
   box(.68,.08,1.05,gold,world,x,1.93,-5.45,.015);
   box(.62,.018,.025,lightMat,world,x,1.985,-4.94,.004);
  }
 }
 const lintel=box(20.2,.5,1.25,edgeStone,world,0,6.4,-5.45,.025);lintel.rotation.z=-.025;
 RectAreaLightUniformsLib.init();
 const accentLights:THREE.Light[]=[];
 for(let i=0;i<9;i++){
  const a=.08+i/8*(Math.PI-.16),x=Math.cos(a)*9.47,z=-Math.sin(a)*9.47;
  if(i%3!==1){
   arcSlab(9.49,9.46,.025,.26,lightMat,world,a-.075,a+.075);
   const light=new THREE.RectAreaLight('#ffb568',12,1.4,.18);
   light.position.set(x*.985,.34,z*.985);light.lookAt(x,1.1,z);world.add(light);accentLights.push(light);
  }
 }
 for(const side of [-1,1]){
  const light=new THREE.RectAreaLight('#ffae58',18,.65,.16);
  light.position.set(side*8.55,2.04,-4.86);light.lookAt(side*8.55,3.2,-5.45);world.add(light);accentLights.push(light);
 }
 // The core is a low luminous disk within a separate open bronze orbital ring.
 const coreX=showcaseConfig.core.x,coreZ=showcaseConfig.core.z;
 const coreRing=arcSlab(1.24,1.07,.27,.65,gold,turntable,0,Math.PI*2);coreRing.position.x=coreX;coreRing.position.z=coreZ;
 cylinder(.86,.08,edgeStone,turntable,coreX,.67,coreZ);
 cylinder(.86,.23,gold,turntable,coreX,.825,coreZ);
 const coreMat=lightMat.clone();coreMat.emissiveIntensity=3.2;materials.add(coreMat);
 const coreEmitter=cylinder(.38,.018,coreMat,turntable,coreX,.95,coreZ);coreEmitter.userData.bloom=true;
 ring(.85,.94,gold,turntable,coreX,coreZ,.014);
 const glowTexture=baked('glow',false,false);
 function glow(x:number,y:number,z:number,scale:number){const m=new THREE.SpriteMaterial({map:glowTexture,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.4});materials.add(m);const sprite=new THREE.Sprite(m);sprite.position.set(x,y,z);sprite.scale.set(scale,scale*.6,1);turntable.add(sprite);}
 glow(coreX,1.02,coreZ,2.6);const coreLight=new THREE.PointLight('#ffbc69',14,7,2);coreLight.position.set(coreX,1.18,coreZ);turntable.add(coreLight);
 const setStaticLod=batchStaticMeshes([stairs,world,turntable],geometries,instances,lowerDetail);
 const contactMaterial=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'varying vec2 vUv;void main(){float alpha=(1.0-smoothstep(.30,.5,length(vUv-.5)))*.32;gl_FragColor=vec4(.025,.016,.014,alpha);}',
 });
 materials.add(contactMaterial);
 const contactGeometry=own(new THREE.PlaneGeometry(2.9,2.9));contactGeometry.rotateX(-Math.PI/2);
 let contactsEnabled=false;

 const stationLights:THREE.PointLight[]=[];
 function setStationLightCount(count:number){
  while(stationLights.length<count){
   const light=new THREE.PointLight('#ffc477',0,4.5,2);
   turntable.add(light);stationLights.push(light);
  }
  stationLights.forEach((light,index)=>{light.visible=index<count;});
 }
 type Station={group:THREE.Group;highlight:THREE.Mesh;light:THREE.PointLight;sculpture:THREE.Group;contact:THREE.Mesh};
 const stations=new Map<string,Station>();
 const ribbons:ReturnType<typeof createRibbon>[]=[];
 function createStation(id:string){
  const group=new THREE.Group();
  group.name=id;
  turntable.add(group);
  cylinder(1.16,.28,edgeStone,group,0,.62,0);cylinder(1.12,.025,gold,group,0,.775,0);cylinder(1.09,.035,stone,group,0,.805,0);const highlight=ring(1.145,.49,lightMat,group,0,0,.025);
  const accent=stationLights[stations.size];
  const sculpture=new THREE.Group();sculpture.position.y=.84;group.add(sculpture);
  const placeholder=normalizeModel(defaultModel(),modelSpec({slug:id} as never));sculpture.add(placeholder);
  placeholder.traverse(o=>{const m=o as THREE.Mesh;if(m.isMesh){geometries.add(m.geometry);for(const mat of Array.isArray(m.material)?m.material:[m.material])materials.add(mat);}});
  const contact=mesh(contactGeometry,contactMaterial,group,0,.642-showcaseConfig.modelHeight,0,false);
  contact.userData.contactShadow=true;contact.visible=contactsEnabled;contact.raycast=()=>{};
  const station={group,highlight,light:accent,sculpture,contact};
  stations.set(id,station);
  ribbons.push(createRibbon(id,station));
  return station;
 }
 // Swept rectangular bands reuse their buffers and update only when endpoints move.
 function createRibbon(slug:string,station:Station){
  const geometry=own(new THREE.BufferGeometry());
  const levels=new Map<number,{start:number;count:number}>();
  const indices:number[]=[];
  for(const segments of [16,32,64]){
   const start=indices.length;
   for(let i=0;i<segments;i++)for(let face=0;face<4;face++){
    const a=i*8+face*2,b=a+1,c=a+8,d=b+8;indices.push(a,b,c,b,d,c);
   }
   indices.push(0,3,1,0,5,3);
   const end=segments*8;indices.push(end,end+1,end+3,end,end+3,end+5);
   levels.set(segments,{start,count:indices.length-start});
  }
  geometry.setIndex(indices);
  for(const attribute of ['position','normal','uv']){
   const stride=attribute==='uv'?2:3;
   geometry.setAttribute(attribute,new THREE.BufferAttribute(new Float32Array(65*8*stride),stride).setUsage(THREE.DynamicDrawUsage));
  }
  geometry.boundingSphere=new THREE.Sphere();
  const band=mesh(geometry,gold,turntable);band.name='core-to-podium-band';band.userData.stationSlug=slug;band.visible=false;
  return {slug,station,band,geometry,levels,x:NaN,z:NaN,segments:0};
 }
 // Store shared scratch vectors and compute face normals from the same horizontal tangent.
 const curve=new THREE.CubicBezierCurve3(),point=new THREE.Vector3(),tangent=new THREE.Vector3();
 let ribbonSegments=64;
 function updateConnections(connected:ReadonlySet<string>){
  for(const ribbon of ribbons){
   const {slug,station,band,geometry,levels}=ribbon,p=station.group.position,segments=ribbonSegments;
   band.castShadow=ribbonSegments===64;
   band.visible=station.group.visible&&connected.has(slug);
   if(!band.visible||(ribbon.x===p.x&&ribbon.z===p.z&&ribbon.segments===segments))continue;
   if(ribbon.segments!==segments){
    const {start,count}=levels.get(segments)!;
    geometry.setDrawRange(start,count);
    const uv=geometry.attributes.uv;
    for(let i=0;i<=segments;i++)for(let v=0;v<8;v++)uv.setXY(i*8+v,i/segments*3,v%2);
    uv.needsUpdate=true;
   }
   ribbon.x=p.x;ribbon.z=p.z;ribbon.segments=segments;
   const distance=Math.hypot(p.x-coreX,p.z-coreZ),dx=(p.x-coreX)/distance,dz=(p.z-coreZ)/distance;
   const span=distance-2.19,bow=Math.min(.55,span*.22);
   curve.v0.set(coreX+dx*1.15,.77,coreZ+dz*1.15);
   curve.v3.set(p.x-dx*1.04,.77,p.z-dz*1.04);
   curve.v1.copy(curve.v0).add(tangent.set(dx*span*.32-dz*bow,0,dz*span*.32+dx*bow));
   curve.v2.copy(curve.v3).sub(tangent);
   const position=geometry.attributes.position,normal=geometry.attributes.normal;
   for(let i=0;i<=segments;i++){
    const t=i/segments,u=1-t;
    curve.getPoint(t,point);
    tangent.copy(curve.v1).sub(curve.v0).multiplyScalar(u*u)
     .addScaledVector(curve.v2,2*u*t).addScaledVector(curve.v1,-2*u*t)
     .addScaledVector(curve.v3,t*t).addScaledVector(curve.v2,-t*t).normalize();
    const nx=-tangent.z,nz=tangent.x;
    for(let vertex=0;vertex<8;vertex++){
     const face=vertex>>1,corner=(face+vertex%2)%4,side=corner===0||corner===3?-1:1;
     position.setXYZ(i*8+vertex,point.x+nx*.18*side,point.y+(corner<2?.14:-.14),point.z+nz*.18*side);
     normal.setXYZ(i*8+vertex,face%2?(face===1?nx:-nx):0,face===0?1:face===2?-1:0,face%2?(face===1?nz:-nz):0);
    }
   }
   position.needsUpdate=normal.needsUpdate=true;
   geometry.boundingSphere!.center.copy(curve.v0).lerp(curve.v3,.5);
   geometry.boundingSphere!.radius=Math.abs(span)*.5+Math.abs(bow)+.4;
  }
 }
 function setDetail(segments:number,lighting:'full'|'limited'|'simple'){
  ribbonSegments=segments;
  setStaticLod(segments<=16);
  contactsEnabled=lighting!=='full';
  for(const station of stations.values())station.contact.visible=contactsEnabled;
  for(const [index,light] of accentLights.entries())light.visible=lighting==='full'||(lighting==='limited'&&(index===0||index===3));
  const simple=lighting==='simple';
  gold.anisotropy=simple?0:.45;gold.clearcoat=simple?0:.18;
  for(const material of [stone,edgeStone]){material.bumpMap=simple?null:stoneHeight;material.roughnessMap=simple?null:stoneRough;material.needsUpdate=true;}
  gold.bumpMap=simple?null:gold.roughnessMap;gold.needsUpdate=true;
 }
 const key=new THREE.DirectionalLight('#ffe4bd',1.5);key.position.set(-4,8,2);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.5,far:35});key.shadow.bias=-.0002;key.shadow.normalBias=.025;key.shadow.radius=3;scene.add(key);
 const fill=new THREE.HemisphereLight('#b5c8e1','#10151d',.75);scene.add(fill);const sunset=new THREE.DirectionalLight('#ffbf78',1.25);sunset.position.set(9,3,-7);scene.add(sunset);
 let resolveSky:()=>void;const skyReady=new Promise<void>(resolve=>{resolveSky=resolve;});
 const sky=new THREE.TextureLoader().load('/assets/orbital-dusk.webp',()=>{invalidate();resolveSky();},undefined,()=>resolveSky());sky.colorSpace=THREE.SRGBColorSpace;
 // Compress the panorama into the opening above the parapet, with the sunset on the right.
 // Full-canvas background stretching formerly put the horizon below the deck.
 sky.repeat.set(1,1.7);sky.offset.set(0,-1.01);sky.updateMatrix();
 textures.add(sky);scene.background=sky;scene.backgroundIntensity=1;scene.fog=null;
 return {geometries,materials,textures,instances,turntable,world,stations,createStation,setDetail,setStationLightCount,key,coreEmitter,updateConnections,restoreEnvironment,ready:Promise.all([skyReady,...textureReadiness]),disposeEnvironment:()=>environment.dispose()};
}
