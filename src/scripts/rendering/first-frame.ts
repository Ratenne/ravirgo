/** Wait asynchronously for the first scene submission, with a deadline for drivers
 * that do not signal promptly. A timed-out fence does not disable the scene. */
export function firstFrameFence(gl:WebGL2RenderingContext,signal:AbortSignal,timeoutMs=1200){
 const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
 if(!fence)return Promise.resolve('unavailable');
 gl.flush();
 const deadline=performance.now()+timeoutMs;
 return new Promise<string>(resolve=>{
  let timer:ReturnType<typeof setTimeout>;
  const finish=(status:string)=>{
   clearTimeout(timer);
   signal.removeEventListener('abort',cancel);
   gl.deleteSync(fence);
   resolve(status);
  };
  const cancel=()=>finish('cancelled');
  const poll=()=>{
   if(gl.isContextLost())return finish('context-lost');
   const result=gl.clientWaitSync(fence,0,0);
   if(result===gl.WAIT_FAILED)return finish('unavailable');
   if(result!==gl.TIMEOUT_EXPIRED)return finish('complete');
   if(performance.now()>=deadline)return finish('timeout');
   timer=setTimeout(poll,16);
  };
  signal.addEventListener('abort',cancel,{once:true});
  if(signal.aborted)cancel();else poll();
 });
}
