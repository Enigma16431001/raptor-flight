import {axes,vec,add,sub,clamp,dot,unit,PI} from './world.js'
function line(c,x,y,X,Y,color,w){
 c.beginPath();c.lineWidth=w;c.strokeStyle=color;c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
function light(c,x,y,size,color,strength=1,width=1){
 if(size<=0)return
 const grad=c.createRadialGradient(0,0,0,0,0,size)
 grad.addColorStop(0,'rgba('+color+','+strength+')');grad.addColorStop(.36,'rgba('+color+','+strength*.42+')')
 grad.addColorStop(1,'rgba('+color+',0)')
 c.save();c.translate(x,y);c.scale(width,1);c.fillStyle=grad;c.fillRect(-size,-size,size*2,size*2);c.restore()
}
function dotAt(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()
}
// The K-9 is a fictional twin-tail drone. Each facet is projected in the same space as the mountains.
const mesh=[]
function facet(color,...points){mesh.push({color,points:points.map(p=>vec(...p))})}
for(const side of [-1,1]){
 const face=(col,...ps)=>facet(col,...ps.map(([x,y,z])=>[x*side,y,z]))
 const nose=[0,.1,1.54],mid=[0,.26,.34],neck=[.23,.08,.52],tail=[.33,.07,-.79],wing=[1.28,-.025,-.53]
 face('#475769',nose,neck,mid)
 face('#233041',nose,neck,[.41,-.04,-.55],[0,-.12,-.55])
 face('#929aa1',mid,neck,tail,[0,.13,-.92])
 face('#334355',neck,wing,[1.18,-.025,-.68],[.32,.01,-.45])
 face('#788a96',neck,wing,[.43,.06,-.2])
 face('#c3c9cc',neck,[1.29,-.023,-.528],[1.24,-.019,-.54])
 face('#e65b3f',[.98,.004,-.277],[1.235,.002,-.5],[.97,.002,-.56],[.88,.006,-.4])
 face('#182231',[.15,.08,-.2],[.6,.022,-.53],[.77,.04,-1],[.43,.08,-.87],[.22,.08,-.79])
 face('#516477',[.15,.08,-.2],[.6,.022,-.53],[.77,.04,-1],[.37,.11,-.67])
 face('#1b2637',[.24,.085,-.17],[.51,.59,-.78],[.57,.58,-.97],[.31,.09,-.89])
 face('#bb4337',[.459,.5,-.678],[.51,.59,-.78],[.57,.58,-.97],[.528,.51,-.959])
 face('#758698',[.24,.084,-.17],[.51,.59,-.78],[.482,.52,-.756])
 face('#151b22',[.12,.1,-.96],[.3,.1,-.94],[.43,.05,.07],[.22,.14,.54])
 face('#465a6b',[.05,.13,-.86],[.27,.16,-.86],[.3,.21,-.02],neck)
 face('#111924',[.07,.11,-.94],[.294,.1,-.94],[.294,-.08,-.94],[.07,-.08,-.94])
 face('#132338',[0,.28,.25],[.105,.239,.38],[0,.16,1.02])
 face('#a6c3c9',[0,.29,.38],[.07,.26,.45],[0,.184,.9])
}
function aircraft(c,cam,e,t){
 const {project,fl,a}=cam,p=project(e),rays=axes(e)
 if(p.d<8||p.x<-220||p.x>cam.w+220||p.y<-200||p.y>cam.h*.86)return
 const size=Math.min(23,10+e.range*.014)*Math.min(1.24,Math.max(1,720/cam.w)),px=fl*size/p.d
 const point=(x,y,z)=>add(add(add(e,rays.r,x*size),rays.u,y*size),rays.f,z*size)
 const seen=dot(sub(e,a),rays.f)>0
 c.save()
 for(const sign of [-1,1]){
  const shift=add(vec(),rays.r,sign*size*.92)
  let last=project(point(.96*sign,0,-.63))
  for(let i=e.trail.length-1;i>=0;i--){
   const n=project(add(e.trail[i],shift))
   if(n.d<65||last.d<65)break
   const alpha=(i+1)/e.trail.length
   c.globalAlpha=alpha*alpha*.47
   line(c,last.x,last.y,n.x,n.y,'#e6fbff',Math.max(.65,fl*(.48+2.9*(1-alpha))/n.d))
   last=n
  }
 }
 c.globalAlpha=1
 const parts=mesh.map(face=>{
  const ps=face.points.map(v=>project(point(v.x,v.y,v.z)))
  return {ps,color:face.color,z:ps.reduce((d,p)=>d+p.d,0)/ps.length}
 }).sort((a,b)=>b.z-a.z)
 c.lineWidth=.46
 for(const m of parts){
  if(m.ps.some(p=>p.d<2))continue
  c.beginPath();for(const v of m.ps)c.lineTo(v.x,v.y)
  c.closePath();c.fillStyle=m.color;c.strokeStyle='#162332';c.stroke();c.fill()
 }
 for(const s of [-1,1]){
  if(seen){
   const b=project(point(.18*s,.012,-.961))
   if(b.d>2){
    dotAt(c,b.x,b.y,px*.103,'#0d141d')
    light(c,b.x,b.y,px*.32,'255,105,28',.85)
    dotAt(c,b.x,b.y,px*(.042+.01*Math.cos(t*55)), '#ffe2ad')
   }
  }
  const tip=project(point(s*1.26,0,-.53))
  if((t+e.id*.31)%1.4<.13&&tip.d>3)light(c,tip.x,tip.y,4,'255,223,193',.94)
 }
 c.restore()
}
export function drawScene(c,cam,g,time){
 const {a,w,h,fl,cx,cy,project}=cam
 c.save()
 c.lineJoin='round';c.lineCap='round'
 for(const e of [...g.enemies].sort((a,b)=>b.range-a.range))if(e.visible)aircraft(c,cam,e,time)
 for(const b of g.tracers){
  const p=project(b),q=project(add(b,b.v,-Math.min(.032,b.age*.8)))
  if(p.d<1||q.d<1)continue
  const width=clamp(fl/p.d*.27,.8,2)
  line(c,q.x,q.y,p.x,p.y,'#fb793a9f',width*3.5)
  line(c,q.x,q.y,p.x,p.y,'#fff7c2',width)
 }
 if(g.shake>0&&g.shake<=.045)light(c,cx-w*.185,h*.72,h*.3,'255,166,57',.43)
 for(const m of g.missiles){
  const p=project(m)
  if(p.d<1||m.hostile&&!m.goal)continue
  let last=p
  for(let i=m.trail.length-1;i>=0;i--){
   const q=project(m.trail[i])
   if(q.d<5)break
   c.globalAlpha=.58*(i+1)/m.trail.length
   line(c,last.x,last.y,q.x,q.y,'#faeee1',clamp(fl/q.d*(.82+(m.trail.length-i)*.034),1,10))
   last=q
  }
  c.globalAlpha=1
  const s=clamp(4+fl*1.2/p.d,4,26)
  light(c,p.x,p.y,s*2.8,'255,114,29',.92)
  dotAt(c,p.x,p.y,s*.35,'#fff9e0')
 }
 for(const q of g.dust){
  const p=project(q),life=q.life/q.max
  if(p.d<2)continue
  const r=clamp(fl*q.size/p.d,1,150)
  if(q.kind==='flash'){
   light(c,p.x,p.y,r*10,'255,158,60',life)
   light(c,p.x,p.y,r*1.8,'255,245,185',life,8)
  }else if(q.kind==='spark'||q.kind==='flare'){
   const b=project(add(q,q.v,-.068))
   if(b.d>1)line(c,p.x,p.y,b.x,b.y,'rgba(255,218,127,'+life+')',1.3)
   light(c,p.x,p.y,r*.64,'255,180,52',life)
  }else{
   const size=r*(2.25-life)
   light(c,p.x,p.y,size,'37,36,38',Math.min(life*1.5,.84))
   if(q.kind==='fire'&&life>.36){
    light(c,p.x,p.y,size*.99,'255,80,9',life)
    light(c,p.x,p.y,size*.75,'255,221,102',life)
   }
  }
 }
 const sun=project(unit(vec(.57,.305,1)),true)
 if(sun.d>.48&&sun.y<.85*h){
  const dx=sun.x-cx,dy=sun.y-cy
  c.globalCompositeOperation='screen'
  light(c,sun.x,sun.y,fl*.33,'254,221,163',.25)
  light(c,sun.x,sun.y,fl*.10,'255,247,225',.4,1.6)
  light(c,cx-dx*.49,cy-dy*.49,fl*.07,'53,149,190',.085)
  light(c,cx-dx*.36,cy-dy*.36,fl*.024,'255,113,39',.105)
  light(c,cx-dx*.95,cy-dy*.95,fl*.155,'255,147,55',.115)
 }
 c.restore()
}
