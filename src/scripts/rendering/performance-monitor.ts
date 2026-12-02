import type {WebGLRenderer} from 'three';

interface TimerQueryExtension {
 TIME_ELAPSED_EXT: number;
 GPU_DISJOINT_EXT: number;
}

export class RenderMetrics {
 private gl: WebGL2RenderingContext;
 private extension: TimerQueryExtension | null = null;
 private pending: WebGLQuery[] = [];
 gpuMs: number | null = null;
 gpuSamples = 0;
 inputMs = 0;
 geometryMs = 0;
 raycastMs = 0;

 constructor(private renderer: WebGLRenderer) {
  this.gl = renderer.getContext() as WebGL2RenderingContext;
  this.restore();
 }

 restore() {
  this.renderer.info.autoReset = false;
  this.pending.length = 0;
  this.gpuMs = null;
  this.extension = this.gl.getExtension('EXT_disjoint_timer_query_webgl2');
 }

 begin() {
  const {gl, extension} = this;
  this.renderer.info.reset();
  if (!extension) return null;
  if (gl.getParameter(extension.GPU_DISJOINT_EXT)) {
   this.dispose();
   this.gpuMs = null;
   return null;
  }
  while (this.pending.length && gl.getQueryParameter(this.pending[0], gl.QUERY_RESULT_AVAILABLE)) {
   const query = this.pending.shift()!;
   this.gpuMs = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
   this.gpuSamples++;
   gl.deleteQuery(query);
  }
  if (this.pending.length >= 4) return null;
  const query = gl.createQuery();
  if (query) gl.beginQuery(extension.TIME_ELAPSED_EXT, query);
  return query;
 }

 end(query: WebGLQuery | null) {
  if (!query) return;
  this.gl.endQuery(this.extension!.TIME_ELAPSED_EXT);
  this.pending.push(query);
 }

 dispose() {
  for (const query of this.pending) this.gl.deleteQuery(query);
  this.pending.length = 0;
 }
}
