import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildPickttoup} from '../src/scripts/pickttoup-model.ts';
import {featuredServices} from '../src/data/services.ts';
import {createSchedule} from '../src/scripts/showcase-schedule.ts';

test('Pickttoup is featured with its own procedural model and stable URL',()=>{
 const service=featuredServices.find(s=>s.slug==='pickttoup');assert(service);
 assert.equal(service.modelType,'procedural');assert.equal(service.modelSource,'pickttoup');assert.equal(service.url,'https://ravirgo.com/pickttoup/');
 for(const capacity of [1,2,5]){const schedule=createSchedule(featuredServices.length,capacity,.5);const index=featuredServices.indexOf(service);assert(Math.abs(schedule.local(index*schedule.gap+.5,index)-.5)<1e-8);}
});

test('Mascot has four distinct 3D balls, real dome, readable face and bounded LODs',()=>{
 const budgets=[14000,8500,4000];let previous=Infinity;
 for(const [lod,compact,low] of [[0,false,false],[1,true,false],[2,true,true]]){
  const group=new THREE.Group(),geometries=new Set(),materials=new Set();buildPickttoup(group,geometries,materials,compact,low);
  const names=group.children.map(m=>m.name);assert.equal(names.filter(n=>n.startsWith('pickttoup-ball-')).length,4);assert.equal(names.filter(n=>n==='pickttoup-smile-eye').length,2);assert(names.includes('pickttoup-gold-cap'));assert(names.includes('pickttoup-body'));
  const dome=group.getObjectByName('pickttoup-glass-dome');assert(dome.material.transparent);assert.equal(dome.material.depthWrite,false);assert.equal(dome.material.transmission,0);assert(dome.material.opacity>0&&dome.material.opacity<1);
  const colors=new Set();let triangles=0;for(const mesh of group.children){assert(mesh.isMesh);assert(geometries.has(mesh.geometry));assert(materials.has(mesh.material));assert(mesh.geometry.attributes.position.array.every(Number.isFinite));triangles+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;if(mesh.name.startsWith('pickttoup-ball-'))colors.add(mesh.material.color.getHex());}
  assert.equal(colors.size,4);assert(group.children.length<=20);assert(triangles<=budgets[lod],`${lod}: ${triangles} triangles`);assert(triangles<previous);previous=triangles;
  const box=new THREE.Box3().setFromObject(group);assert(box.min.y>=-.02);assert(box.max.y>2.2);assert(box.max.z-box.min.z>.9);
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();
 }
});
