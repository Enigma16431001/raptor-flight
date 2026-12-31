// The camera and all flight objects use metres. +z is north and +y is up.
export const PI=Math.PI, D=PI/180, clamp=(n,l=0,h=1)=>Math.max(l,Math.min(n,h))
export const vec=(x=0,y=0,z=0)=>({x,y,z}), sub=(a,b)=>vec(a.x-b.x,a.y-b.y,a.z-b.z),
 dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z, add=(a,b,s=1)=>vec(a.x+b.x*s,a.y+b.y*s,a.z+b.z*s),
 norm=a=>Math.sqrt(dot(a,a)), unit=a=>add(vec(),a,1/(norm(a)||1))
export function axes(a){
 const x=Math.sin(a.yaw),z=Math.cos(a.yaw),c=Math.cos(a.pitch),s=Math.sin(a.pitch),v=Math.sin(a.roll),w=Math.cos(a.roll)
 return {f:vec(x*c,s,z*c),r:vec(z*w+x*s*v,-c*v,-x*w+z*s*v),u:vec(z*v-x*s*w,c*w,-x*v-z*s*w)}
}
export function camera(a,w,h){
 const cx=w/2, cy=h*(w/h<1?.395:.386), fl=Math.max(w*.625,Math.min(w*1.13,h*.91))
 const {r,u,f}=axes(a)
 function project(p,dir=false){
  const q=dir?p:sub(p,a), d=dot(f,q), k=fl/Math.max(.00001,d)
  return {x:cx+dot(r,q)*k,y:cy-dot(u,q)*k,d}
 }
 return {a,w,h,cx,cy,fl,r,u,f,project}
}
function pixels(image,size=image.width){
 const c=document.createElement('canvas')
 c.width=size;c.height=Math.round(size*image.height/image.width)
 const ctx=c.getContext('2d',{willReadFrequently:true})
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(image,0,0,c.width,c.height)
 const pix=ctx.getImageData(0,0,c.width,c.height).data;c.width=c.height=1
 return new Uint32Array(pix.buffer)
}
export class Geography{
 constructor(heights){
  this.height=new Float32Array(512*512)
  for(let i=0;i<heights.length;i++){
   const n=heights[i]
   this.height[i]=Math.max(0,((n&255)*256+((n>>8)&255)-4000)/8)
  }
 }
 at(x,z){
  x=x/80+256;z=z/80+256
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j
  const h=this.height,l=i&511,r=(i+1)&511,b=(j&511)*512,t=((j+1)&511)*512
  return ((1-u)*h[b+l]+u*h[b+r])*(1-v)+((1-u)*h[t+l]+u*h[t+r])*v
 }
 visible(a,b,range){
  if(Math.min(a.y,b.y)>2900)return true
  for(let k=1,n=Math.ceil(range/95);k<n;k++){
   let t=k/n
   if(this.at(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)>a.y+(b.y-a.y)*t)return false
  }
  return true
 }
}
// Packed, two-channel linear interpolation keeps the coastline smooth at low altitude.
function blend(a,b,v){
 return ((((a&0xff00ff)*(256-v)+(b&0xff00ff)*v)>>>8)&0xff00ff)|((((a&0xff00)*(256-v)+(b&0xff00)*v)>>>8)&0xff00)
}
export class World extends Geography{
 constructor(canvas,land,relief,sky){
  super(pixels(relief))
  this.ctx=canvas.getContext('2d',{alpha:false})
  this.land=pixels(land);this.mid=pixels(land,1024);this.far=pixels(land,512);this.sky=pixels(sky)
  this.rows=Array.from({length:2},()=>Array.from({length:270},()=>({x:0,y:0,iz:0,u:0,v:0,d:0,code:0})))
 }
 size(w,h){
  this.w=w;this.h=h
  const c=this.ctx;c.canvas.width=w;c.canvas.height=h
  this.frame=c.createImageData(w,h)
  this.rgb=new Uint32Array(this.frame.data.buffer);this.depth=new Float32Array(w*h)
 }
 // Perspective-correct scan conversion of a height field, including texture mip levels and aerial haze.
 triangle(a,b,c){
  if(a.code&b.code&c.code)return
  if(a.y>b.y){const t=a;a=b;b=t}
  if(b.y>c.y){const t=b;b=c;c=t}
  if(a.y>b.y){const t=a;a=b;b=t}
  const maxY=Math.min(this.cut,Math.ceil(c.y)),minY=Math.max(0,Math.ceil(a.y))
  if(maxY<=minY)return
  const h=c.y-a.y,k=(c.x-a.x)/h,mid=b.x-a.x-k*(b.y-a.y)
  if(Math.abs(mid)<1e-6)return
  const left=mid>0,inv=1/mid
  const zu=(c.u-a.u)/h,zv=(c.v-a.v)/h,zz=(c.iz-a.iz)/h
  const du=(b.u-a.u-zu*(b.y-a.y))*inv,dv=(b.v-a.v-zv*(b.y-a.y))*inv,dz=(b.iz-a.iz-zz*(b.y-a.y))*inv
  const slope1=(b.x-a.x)/(b.y-a.y||1),slope2=(c.x-b.x)/(c.y-b.y||1)
  const w=this.w,Z=this.depth,pix=this.rgb
  const distance=(a.d+b.d+c.d)/3
  const mip=distance>this.fl*21?2:distance>this.fl*10?1:0
  const land=mip===2?this.far:mip===1?this.mid:this.land,shift=11-mip,mask=(1<<shift)-1
  for(let y=minY;y<maxY;y++){
   const dy=y-a.y,x1=a.x+k*dy,x2=y<b.y?a.x+slope1*dy:b.x+slope2*(y-b.y)
   const start=Math.max(0,Math.ceil(left?x1:x2)),end=Math.min(w,Math.ceil(left?x2:x1))
   let z=a.iz+dy*zz+(start-x1)*dz,u=a.u+dy*zu+(start-x1)*du,v=a.v+dy*zv+(start-x1)*dv
   for(let i=y*w+start,last=y*w+end;i<last;i++,z+=dz,u+=du,v+=dv){
    if(z<=Z[i])continue
    Z[i]=z
    const d=1/z, scale=d*(256>>mip)
    const tx=(u*scale)|0,ty=(v*scale)|0,s=(tx>>8)&mask,t=((ty>>8)&mask)<<shift
    const s2=(s+1)&mask,t2=(((ty>>8)+1)&mask)<<shift
    const tex=blend(blend(land[t+s],land[t+s2],tx&255),blend(land[t2+s],land[t2+s2],tx&255),ty&255)
    const fog=Math.min(1,d*(.000039+.0000000006*d))
    const r=(tex&255),g=(tex>>8)&255,b=tex>>16&255
    pix[i]=0xff000000|((b+(223-b)*fog)<<16)|((g+(212-g)*fog)<<8)|(r+(189-r)*fog)
   }
  }
 }
 render(a,cut=.84){
  const {w,h,sky,rgb}=this,cam=camera(a,w,h),{cx,cy,fl,r,u,f}=cam
  this.depth.fill(0);this.cut=Math.floor(h*cut);this.fl=fl
  // Sample the equirectangular environment along the camera rays.
  const mul=1536/PI
  for(let y=0,pos=0;y<this.cut;y++){
   let v=(cy-y)/fl,x0=f.x+v*u.x,y0=f.y+v*u.y,z0=f.z+v*u.z
   let X=x0-cx/fl*r.x,Y=y0-cx/fl*r.y,Z=z0-cx/fl*r.z
   let sx=1536+Math.atan2(X,Z)*mul,sy=Y<=0?0:Math.atan2(Y,Math.sqrt(X*X+Z*Z))*529
   for(let x=0;x<w;x+=24){
    const k=(x+24-cx)/fl
    X=x0+k*r.x;Y=y0+k*r.y;Z=z0+k*r.z
    const nx=1536+Math.atan2(X,Z)*mul,ny=Y<=0?0:Math.atan2(Y,Math.sqrt(X*X+Z*Z))*529
    let dx=nx-sx;if(dx>1536)dx-=3072;if(dx< -1536)dx+=3072
    dx/=24
    const dy=(ny-sy)/24
    for(let n=Math.min(24,w-x);n;n--,pos++,sx+=dx,sy+=dy)
     rgb[pos]=sky[(sy|0)*3072+((sx+3072)|0)%3072]
    sx=nx;sy=ny
   }
  }
  // Two reusable vertex rows. A shared grid keeps the peaks fixed as the view moves.
  const step=2,rad=128,ox=Math.floor(a.x/160)*2,oz=Math.floor(a.z/160)*2
  const hf=this.height
  let row=this.rows[0],prev=this.rows[1]
  for(let j=-rad;j<=rad;j++){
   const iz=oz+j*step,z=iz*80-a.z,l=((iz+256)&511)*512
   const vz=z*f.z-a.y*f.y,uz=z*u.z-a.y*u.y,rz=z*r.z-a.y*r.y
   for(let i=0;i<=rad*2;i++){
    const ix=ox+(i-rad)*step,x=ix*80-a.x,p=row[i],y=hf[l+((ix+256)&511)]
    const d=x*f.x+vz+y*f.y
    if(d<=-400){p.code=31;p.d=d;p.iz=.125;p.x=cx+(x*r.x+rz+y*r.y)*fl/8;p.y=cy-(x*u.x+uz+y*u.y)*fl/8;p.u=p.v=0;continue}
    const q=1/Math.max(8,d),sx=cx+(x*r.x+rz+y*r.y)*fl*q,sy=cy-(x*u.x+uz+y*u.y)*fl*q
    p.code=(d<8||d>20100?16:0)|(sx<0?1:sx>=w?2:0)|(sy<0?4:sy>=this.cut?8:0)
    p.x=sx;p.y=sy;p.iz=q;p.u=(ix*4+1024+204800)*q;p.v=(iz*4+1024+204800)*q;p.d=d
   }
   if(j> -rad)for(let i=1;i<=rad*2;i++){
    const p=row[i],q=prev[i-1],b=row[i-1],c=prev[i]
    if(p.code&q.code&b.code&c.code)continue
    if(!(p.code&q.code&b.code))this.triangle(p,q,b)
    if(!(p.code&q.code&c.code))this.triangle(p,q,c)
   }
   const t=row;row=prev;prev=t
  }
  this.ctx.putImageData(this.frame,0,0)
 }
}
