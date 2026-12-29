import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildFirstlight} from '../src/scripts/firstlight-model.ts';
import {featuredServices} from '../src/data/services.ts';
import {createSchedule} from '../src/scripts/showcase-schedule.ts';

test('Firstlight and Pickttoup are featured in the orbit without changing their URLs',()=>{
 const firstlight=featuredServices.find(s=>s.slug==='firstlight');assert(firstlight);assert.equal(firstlight.modelType,'procedural');assert.equal(firstlight.modelSource,'firstlight');assert.equal(firstlight.url,'https://ravirgo.com/firstlight/');assert(featuredServices.some(s=>s.slug==='pickttoup'));
 for(const budget of [1,2,5]){const schedule=createSchedule(featuredServices.length,budget,.5);const index=featuredServices.indexOf(firstlight);assert(Math.abs(schedule.local(index*schedule.gap+.5,index)-.5)<1e-8);}
});
test('Dawn diorama has real 3D geometry and bounded LOD costs',()=>{
 let previous=Infinity;for(const [compact,low] of [[false,false],[true,false],[true,true]]){
  const group=new THREE.Group(),geometries=new Set(),materials=new Set();buildFirstlight(group,geometries,materials,compact,low);
  for(const name of ['firstlight-rising-sun','firstlight-golden-rays','firstlight-distant-mountains','firstlight-horizon','firstlight-sea-reflection','firstlight-wish-stars'])assert(group.getObjectByName(name));
  const bounds=new THREE.Box3().setFromObject(group);assert(bounds.min.y>=-.01);assert(bounds.max.y>1.4);assert(bounds.max.z-bounds.min.z>1);
  let triangles=0;for(const m of group.children){assert(m.isMesh);assert(geometries.has(m.geometry));assert(materials.has(m.material));assert(m.geometry.attributes.position.array.every(Number.isFinite));triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;}
  assert(group.children.length<=10);assert(triangles<6000);assert(triangles<previous);previous=triangles;for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
 }
});
