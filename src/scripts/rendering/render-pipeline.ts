import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {showcaseConfig as config} from '../showcase-config';

export function createRenderPipeline(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.Camera){
 let composer:EffectComposer|undefined,bloomComposer:EffectComposer|undefined,bloom:UnrealBloomPass|undefined,fxaa:ShaderPass|undefined;
 const bloomBackground=new THREE.Color(0);
 const bloomBlack=new THREE.MeshBasicMaterial({color:0x000000});
 const maskedMaterials=new Map<THREE.Mesh,THREE.Material|THREE.Material[]>(),hidden=new Set<THREE.Object3D>();
 function disposeComposer(){for(const chain of [composer,bloomComposer]){if(!chain)continue;for(const pass of chain.passes)pass.dispose();chain.dispose();}composer=undefined;bloomComposer=undefined;bloom=undefined;fxaa=undefined;}
 function configure(profile:{bloom:number;samples:number}){disposeComposer();sizes='';if(!profile.bloom){return 'off';}
  bloomComposer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType}));bloomComposer.setPixelRatio(1);bloomComposer.renderToScreen=false;bloomComposer.addPass(new RenderPass(scene,camera));
  bloom=new UnrealBloomPass(new THREE.Vector2(1,1),profile.bloom,config.quality.bloomRadius,config.quality.bloomThreshold);bloomComposer.addPass(bloom);
  const gl=renderer.getContext() as WebGL2RenderingContext,samples=Math.min(gl.getParameter(gl.MAX_SAMPLES),profile.samples);
  const target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples,depthBuffer:true});
  composer=new EffectComposer(renderer,target);composer.setPixelRatio(1);composer.addPass(new RenderPass(scene,camera));let antialias=`MSAA ${samples}x`;
  const blend=new ShaderPass({uniforms:{tDiffuse:{value:null},bloomTexture:{value:null}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform sampler2D tDiffuse;uniform sampler2D bloomTexture;varying vec2 vUv;void main(){gl_FragColor=texture2D(tDiffuse,vUv)+texture2D(bloomTexture,vUv);}'});
  // ShaderPass clones uniforms; render-target textures must be bound afterwards.
  blend.uniforms.bloomTexture.value=bloomComposer.renderTarget2.texture;
  composer.addPass(blend);composer.addPass(new OutputPass());fxaa=undefined;if(samples===0){fxaa=new ShaderPass(FXAAShader);composer.addPass(fxaa);antialias='FXAA fallback';}
  return antialias;
 }
 function renderScene(){
  if(!composer){renderer.render(scene,camera);return;}
  // Bloom authored light strips and the core; reflected metal and labels stay out of the mask.
  const background=scene.background;scene.background=bloomBackground;
  scene.traverseVisible(object=>{const mesh=object as THREE.Mesh;if(mesh.isMesh&&!mesh.userData.bloom&&!mesh.userData.contactShadow){maskedMaterials.set(mesh,mesh.material);mesh.material=bloomBlack;}if((object as THREE.Sprite).isSprite||mesh.userData.contactShadow){hidden.add(object);object.visible=false;}});
  const shadowUpdate=renderer.shadowMap.needsUpdate;
  renderer.shadowMap.needsUpdate=false;
  try{bloomComposer!.render();}finally{renderer.shadowMap.needsUpdate=shadowUpdate;scene.background=background;for(const [mesh,material] of maskedMaterials)mesh.material=material;for(const object of hidden)object.visible=true;maskedMaterials.clear();hidden.clear();}
  composer!.render();
 }
 let sizes='';
 function resize(width:number,height:number,dpr:number,bloomScale:number){
  const key=[width,height,dpr,bloomScale].join('/');if(key===sizes)return;sizes=key;
  composer?.setSize(width*dpr,height*dpr);
  bloomComposer?.setSize(width*bloomScale*Math.min(1,dpr),height*bloomScale*Math.min(1,dpr));
  fxaa?.uniforms.resolution.value.set(1/(width*dpr),1/(height*dpr));
 }
 return {configure,resize,render:renderScene,dispose:()=>{disposeComposer();bloomBlack.dispose();}};
}
