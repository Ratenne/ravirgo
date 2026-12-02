interface OrbitalInput {
 progress:()=>number;
 move:(pixels:number,source:'wheel'|'drag')=>void;
 hover:(x:number,y:number)=>void;
 clearHover:()=>void;
 click:(x:number,y:number)=>void;
 focus:(slug:string|null)=>void;
 wheelEnabled:()=>boolean;
 labels:Iterable<HTMLAnchorElement>;
 measure?:(milliseconds:number)=>void;
}

export function bindOrbitalInput(host:HTMLElement,signal:AbortSignal,input:OrbitalInput){
 let blockLabelClick=false;
 let gesture:{id:number;x:number;y:number;scroll:number;progress:number;time:number;moved:boolean;lastX:number;horizontal:boolean}|undefined;
 let wheelBottom:number|undefined,wheelScrollY=0;

 function timed<T extends Event>(callback:(event:T)=>void){
  const measure=input.measure;
  if(!measure)return callback;
  return (event:T)=>{
   const start=performance.now();
   try{callback(event);}finally{measure(performance.now()-start);}
  };
 }
 host.addEventListener('pointerdown',timed<PointerEvent>(event=>{
  if(event.button!==0||!event.isPrimary)return;
  input.clearHover();
  blockLabelClick=false;
  gesture={id:event.pointerId,x:event.clientX,y:event.clientY,scroll:scrollY,progress:input.progress(),time:performance.now(),moved:false,lastX:event.clientX,horizontal:false};
 }),{signal});
 host.addEventListener('pointermove',timed<PointerEvent>(event=>{
  if(!event.isPrimary)return;
  if(!gesture){
   if(event.pointerType==='mouse')input.hover(event.clientX,event.clientY);
   return;
  }
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
  if(Math.hypot(dx,dy)>6)gesture.moved=true;
  if(!gesture.horizontal&&Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.3){
   gesture.horizontal=true;
   host.setPointerCapture(event.pointerId);
  }
  if(gesture.horizontal)input.move(gesture.lastX-event.clientX,'drag');
  gesture.lastX=event.clientX;
 }),{signal});
 host.addEventListener('pointerleave',input.clearHover,{signal});
 host.addEventListener('pointercancel',event=>{if(gesture?.id===event.pointerId)gesture=undefined;},{signal});
 host.addEventListener('pointerup',timed<PointerEvent>(event=>{
  if(!event.isPrimary)return;
  const previous=gesture;
  gesture=undefined;
  blockLabelClick=!previous||previous.moved||
   Math.hypot(event.clientX-previous.x,event.clientY-previous.y)>6||
   Math.abs(scrollY-previous.scroll)>3||Math.abs(input.progress()-previous.progress)>.002||
   performance.now()-previous.time>600;
  if(!blockLabelClick&&!(event.target as Element).closest('[data-model-label]'))input.click(event.clientX,event.clientY);
 }),{signal});

 for(const label of input.labels){
  label.addEventListener('focus',()=>input.focus(label.dataset.modelLabel!),{signal});
  label.addEventListener('blur',()=>input.focus(null),{signal});
  label.addEventListener('click',event=>{if(event.detail!==0&&blockLabelClick)event.preventDefault();},{signal});
  label.addEventListener('dragstart',event=>event.preventDefault(),{signal});
 }
 // Only the stage owns wheel input; preserve zoom, alternate scroll and the lower escape area.
 host.addEventListener('wheel',timed<WheelEvent>(event=>{
  if(event.ctrlKey||event.altKey||!input.wheelEnabled())return;
  if(wheelBottom===undefined||wheelScrollY!==scrollY){
   wheelBottom=host.getBoundingClientRect().bottom;
   wheelScrollY=scrollY;
  }
  if(event.clientY>wheelBottom-90)return;
  const unit=event.deltaMode===1?16:event.deltaMode===2?host.clientHeight:1;
  const delta=Math.abs(event.deltaY)>=Math.abs(event.deltaX)?event.deltaY:event.deltaX;
  event.preventDefault();
  if(gesture)gesture.moved=true;
  input.move(delta*unit,'wheel');
 }),{passive:false,signal});
 return ()=>{wheelBottom=undefined;};
}
