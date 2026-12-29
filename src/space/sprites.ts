import type { Camera } from './scene'
import type { Point } from '../orbits'

type Sprite = {p:Point;size:number;alpha:number;color:string}
let renderer:ReturnType<typeof init>|undefined
function init() {
  const surface=document.createElement('canvas')
  const gl=surface.getContext('webgl2',{alpha:true,antialias:false})
  if (!gl) return null
  const program=gl.createProgram()!
  const shader=(type:number,source:string)=>{
    const part=gl.createShader(type)!
    gl.shaderSource(part,source)
    gl.compileShader(part)
    gl.attachShader(program,part)
    gl.deleteShader(part)
  }
  shader(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0) in vec4 point;
    layout(location=1) in vec4 color;
    uniform vec4 rotation;
    uniform vec4 frame;
    uniform vec3 mode;
    out vec4 light;
    void main() {
      float u=point.x*rotation.x-point.z*rotation.y;
      float z=point.x*rotation.y+point.z*rotation.x;
      float depth=z*rotation.z+point.y*rotation.w;
      float v=point.y*rotation.z-z*rotation.w;
      float k=mode.x==0. ? 3.8/max(.4,3.8-depth) : mode.x>0. ? 1./mode.x : 1./max(depth,.000001);
      gl_Position=vec4(vec2(u,v)*2.*frame.z*k/frame.xy,0.,1.);
      if ((mode.y>0. && point.z>.2) || (mode.x<0. && depth<=0.)) gl_Position.x=20.;
      gl_PointSize=max(1.,point.w*frame.w*(mode.x==0. ? k : 1.));
      light=color;
    }`)
  shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision mediump float;
    in vec4 light;
    uniform vec3 mode;
    out vec4 fragColor;
    void main() {
      float r=2.*length(gl_PointCoord-.5);
      float a=light.a*(mode.z>0. ? 1.-smoothstep(.72,1.,r) : exp(-4.*r));
      fragColor=vec4(light.rgb*a,a);
    }`)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE,gl.ONE)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  for(let i=0;i<2;i++) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)
  }
  const uniform=(name:string)=>gl.getUniformLocation(program,name)
  const rotation=uniform('rotation'), frame=uniform('frame'), mode=uniform('mode')
  let last:Sprite[]|undefined
  return (ctx:CanvasRenderingContext2D,dots:Sprite[],camera:Camera,w:number,h:number,cut:boolean,extent:number)=>{
    if (gl.isContextLost()) return false
    const ratio=ctx.canvas.width/w
    if(surface.width!==ctx.canvas.width || surface.height!==ctx.canvas.height) {
      surface.width=ctx.canvas.width
      surface.height=ctx.canvas.height
      gl.viewport(0,0,surface.width,surface.height)
    }
    if (last!==dots) {
      const data=new Float32Array(dots.length*8)
      dots.forEach(({p,size,color,alpha},i)=>{
        const c=parseInt(color.slice(1),16)
        data.set([...p,size,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,alpha],i*8)
      })
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
      last=dots
    }
    const {yaw,pitch,zoom}=camera
    gl.uniform4f(rotation,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch))
    const scale=extent ? Math.min(w,h)*.42 : Math.min(w*.43,h*.53)
    const size=extent ? 1 : Math.min(1.35,Math.max(.51,Math.min(w,h)/590))*Math.sqrt(zoom)
    gl.uniform4f(frame,w,h,scale*zoom,size*ratio)
    gl.uniform3f(mode,extent,Number(cut),Number(!!extent))
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.POINTS,0,dots.length)
    ctx.drawImage(surface,0,0,w,h)
    return true
  }
}

export function sprites(ctx:CanvasRenderingContext2D,dots:Sprite[],camera:Camera,w:number,h:number,cut=false,extent=0) {
  if(dots.length<1200) return false
  if(renderer===undefined) renderer=init()
  return renderer?.(ctx,dots,camera,w,h,cut,extent)
}
