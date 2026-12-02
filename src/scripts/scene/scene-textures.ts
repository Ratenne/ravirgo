import {RepeatWrapping,TextureLoader,SRGBColorSpace} from 'three';

export function sceneTexture(name:string,{color=false,repeat=false,anisotropy=1,invalidate=()=>{}}={}){
 let resolve:()=>void;
 const ready=new Promise<void>(done=>{resolve=done;});
 const texture=new TextureLoader().load(`/assets/scene/${name}.webp`,()=>{resolve();invalidate();},undefined,()=>resolve());
 if(color)texture.colorSpace=SRGBColorSpace;
 if(repeat){texture.wrapS=texture.wrapT=RepeatWrapping;texture.flipY=false;}
 texture.anisotropy=anisotropy;
 return {texture,ready};
}
