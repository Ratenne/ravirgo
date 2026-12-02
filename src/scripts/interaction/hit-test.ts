import * as THREE from 'three';

interface Actor {
 station:{group:THREE.Group};
}

function visible(object:THREE.Object3D){
 for(let parent:THREE.Object3D|null=object;parent;parent=parent.parent){
  if(!parent.visible)return false;
 }
 return true;
}

function visibleMesh(object:THREE.Object3D,minimumOpacity:number){
 if(!visible(object))return false;
 const material=(object as THREE.Mesh).material;
 return Array.isArray(material)
  ?material.some(item=>item.visible&&item.opacity>minimumOpacity)
  :material?.visible&&material.opacity>minimumOpacity;
}

export function createHitTest(camera:THREE.PerspectiveCamera,canvas:HTMLCanvasElement,deck:THREE.Group,world:THREE.Group){
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
 const groups:THREE.Object3D[]=[],occluders:THREE.Object3D[]=[];
 const hits:THREE.Intersection[]=[];
 const fixed=world.children.filter(child=>child!==deck).concat(deck.children.filter(child=>!(child as THREE.Light).isLight));

 function obscuresLabel(projected:THREE.Vector3,worldPosition:THREE.Vector3,station:THREE.Group){
  pointer.set(projected.x,projected.y);
  raycaster.setFromCamera(pointer,camera);
  raycaster.far=camera.position.distanceTo(worldPosition)-.08;
  occluders.length=0;hits.length=0;
  for(const object of deck.children)if(object.visible&&object!==station&&object.userData.stationSlug!==station.name)occluders.push(object);
  try{
   return raycaster.intersectObjects(occluders,true,hits).some(hit=>visibleMesh(hit.object,.7));
  }finally{raycaster.far=Infinity;}
 }
 function pick<T extends Actor>(x:number,y:number,actors:readonly T[]){
  const rect=canvas.getBoundingClientRect();
  pointer.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);
  raycaster.setFromCamera(pointer,camera);
  groups.length=0;hits.length=0;
  for(const actor of actors)groups.push(actor.station.group);
  const intersection=raycaster.intersectObjects(groups,true,hits).find(hit=>visibleMesh(hit.object,.05));
  if(!intersection)return;

  // Discard hits behind the architecture or a foreground connection.
  occluders.length=0;hits.length=0;
  for(const child of fixed)occluders.push(child);
  for(const child of deck.children)if(child.visible&&child.userData.stationSlug)occluders.push(child);
  raycaster.far=intersection.distance-.02;
  try{
   if(raycaster.intersectObjects(occluders,true,hits).some(hit=>visible(hit.object)))return;
  }finally{raycaster.far=Infinity;}
  for(let parent:THREE.Object3D|null=intersection.object;parent;parent=parent.parent){
   const actor=actors.find(entry=>entry.station.group===parent);
   if(actor)return actor;
  }
 }
 return {obscuresLabel,pick};
}
