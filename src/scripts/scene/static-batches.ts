import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

type StaticMesh=THREE.Mesh<THREE.BufferGeometry,THREE.Material>;

/** Batch opaque siblings with the same render flags. Keep the individually bounded
 * source meshes for picking, and keep transparent washes in their authored order. */
export function batchStaticMeshes(
 parents:THREE.Group[],
 owned:Set<THREE.BufferGeometry>,
 instances:Set<THREE.InstancedMesh>,
 lowGeometry:(geometry:THREE.BufferGeometry)=>THREE.BufferGeometry,
){
 const switches:((low:boolean)=>void)[]=[];
 function batchGeometry(meshes:StaticMesh[],lowerDetail:boolean){
  const transformed=meshes.map(mesh=>(lowerDetail?lowGeometry(mesh.geometry):mesh.geometry).clone().applyMatrix4(mesh.matrix));
  const merged=mergeGeometries(transformed);
  for(const geometry of transformed)geometry.dispose();
  if(merged)owned.add(merged);
  return merged;
 }
 for(const parent of parents){
  const meshes=parent.children.filter((child):child is StaticMesh=>{
   const mesh=child as StaticMesh;
   return mesh.isMesh&&!Array.isArray(mesh.material)&&!mesh.material.transparent;
  });
  const frequency=new Map<THREE.BufferGeometry,number>();
  for(const mesh of meshes)frequency.set(mesh.geometry,(frequency.get(mesh.geometry)??0)+1);
  const groups=new Map<string,StaticMesh[]>();
  for(const mesh of meshes){
   mesh.updateMatrix();
   mesh.geometry.computeBoundingBox();
   const repeated=frequency.get(mesh.geometry)!>2?mesh.geometry.uuid:'merged';
   const key=[mesh.material.uuid,repeated,mesh.geometry.index!==null,mesh.castShadow,mesh.receiveShadow,!!mesh.userData.bloom].join(':');
   const group=groups.get(key);
   if(group)group.push(mesh);
   else groups.set(key,[mesh]);
  }
  for(const meshes of groups.values()){
   const first=meshes[0];
   const shared=meshes.every(mesh=>mesh.geometry===first.geometry);
   if(meshes.length===1){
    const original=first.geometry;
    switches.push(low=>{first.geometry=low?lowGeometry(original):original;});
    continue;
   }
   let batch:StaticMesh;
   if(shared){
    const instanced=new THREE.InstancedMesh(first.geometry,first.material,meshes.length);
    for(const [index,mesh] of meshes.entries())instanced.setMatrixAt(index,mesh.matrix);
    instanced.instanceMatrix.needsUpdate=true;
    instances.add(instanced);
    batch=instanced;
   }else{
    const merged=batchGeometry(meshes,false);
    if(!merged)continue;
    batch=new THREE.Mesh(merged,first.material);
   }
   const original=batch.geometry;
   let reduced:THREE.BufferGeometry|undefined;
   switches.push(low=>{
    if(low&&!reduced&&meshes.some(mesh=>lowGeometry(mesh.geometry)!==mesh.geometry)){
     reduced=shared?lowGeometry(first.geometry):batchGeometry(meshes,true)??original;
    }
    batch.geometry=low&&reduced?reduced:original;
   });
   batch.castShadow=first.castShadow;
   batch.receiveShadow=first.receiveShadow;
   batch.userData.bloom=first.userData.bloom;
   batch.raycast=(ray,hits)=>{
    for(const mesh of meshes)mesh.raycast(ray,hits);
   };
   parent.updateWorldMatrix(true,false);
   for(const mesh of meshes){mesh.updateWorldMatrix(false,false);mesh.removeFromParent();}
   parent.add(batch);
  }
 }
 return (low:boolean)=>{for(const toggle of switches)toggle(low);};
}
