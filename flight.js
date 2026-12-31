import {D,PI,clamp,axes,vec,add,sub,dot,norm,unit} from './world.js'
export const missions=[
 {name:'峡湾の迎撃',id:'01',zone:'KIRISAKI',count:3,x:300,y:1660,z:-15100,yaw:.025},
 {name:'稜線の攻防',id:'02',zone:'SHIRANE',count:5,x:-10800,y:2980,z:-8500,yaw:.72},
 {name:'最後の防衛線',id:'03',zone:'KITA STRAIT',count:7,x:2050,y:2110,z:2250,yaw:-.12},
 {name:'自由飛行',id:'FREE',zone:'KIRISAKI',count:0,x:300,y:1760,z:-15100,yaw:.025}
]
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const approach=(actual,target,factor)=>actual+(target-actual)*factor
const forward=a=>vec(Math.sin(a.yaw)*Math.cos(a.pitch),Math.sin(a.pitch),Math.cos(a.yaw)*Math.cos(a.pitch))
const pose=(p,body,dt)=>{p.x+=body.x*dt;p.y+=body.y*dt;p.z+=body.z*dt}
function closest(a,b,s){
 const d=sub(a,b),t=clamp(-dot(d,s)/(dot(s,s)||1))
 return norm(add(d,s,t))
}
function plane(pos,yaw,pitch,roll,speed){
 const a={...pos,yaw,pitch,roll,speed}
 a.v=add(vec(),forward(a),speed)
 return a
}
function terrainAhead(map,a,t){
 const dx=Math.sin(a.yaw)*a.speed,dz=Math.cos(a.yaw)*a.speed
 let margin=a.y-map.at(a.x,a.z)
 for(let k=.5;k<t;k+=.5){
  margin=Math.min(margin,a.y+a.v.y*k-map.at(a.x+k*dx,a.z+k*dz))
 }
 return margin
}
export class Flight{
 constructor(map,level,onSound=()=>{}){
  this.map=map;this.sound=onSound;this.m=missions[level];this.level=level
  const m=this.m
  this.p=plane(vec(m.x,m.y,m.z),m.yaw,-.028,-.23,234)
  this.enemies=[];this.missiles=[];this.tracers=[];this.dust=[]
  this.t=0;this.hull=100;this.ammo=480;this.rockets=m.count+3;this.flares=6
  this.kills=0;this.throttle=.68;this.lock=0;this.assist=false;this.pursuing=false
  this.inbound=null;this.outcome='';this.event='';this.until=0;this.heat=0
  this.damage=0;this.shake=0;this.burst=0;this.fired=0;this.hits=0;this.shots=0
  this.gunAt=0;this.fireAt=0;this.flareAt=0;this.foeAt=level===0?15:level===1?8:5.5
  this.altitude();this.spawn(Math.min(3,m.count));this.target=this.enemies[0]||null
  this.track(0)
 }
 altitude(){
  const p=this.p
  this.clearance=p.y-this.map.at(p.x,p.z)
  this.warning=terrainAhead(this.map,p,3.4)<110
 }
 spawn(n){
  const p=this.p,{f,r,u}=axes({...p,pitch:0,roll:0})
  // The later two patrols start spread out and the reinforcements approach from another heading.
  const formations=[
   [[505,37,20],[1010,-352,88],[1400,568,142]],
   [[1080,-132,-70],[1580,470,90],[2190,-1070,155]],
   [[1380,150,195],[1030,-510,72],[2020,890,-108]]
  ]
  const formation=this.kills===0?formations[this.level]||[]:
   this.level===1?[[1100,740,180],[180,-2400,25]]:
    [[670,-1190,280],[1250,1710,40],[-1940,1350,270],[1580,-2830,225]]
  for(let i=0;i<n;i++){
   let [dist,x,y]=formation[i]
   const pos=add(add(add(p,f,dist),r,x),u,y)
   pos.y=Math.max(pos.y,this.map.at(pos.x,pos.z)+460)
   const offset=(this.kills?[-.54,-1.35,1.94,-2.4]:[.015,.14,-.19,.08])[i]
   const foe=plane(pos,p.yaw+offset,.008,[-.57,.55,-.37,.28][i],200+9*i)
   Object.assign(foe,{hp:4,id:this.kills+i,home:pos.y,phase:i*2.1+this.kills,course:foe.yaw,trail:[],visible:true})
   for(let k=27;k>0;k--)foe.trail.push(add(add(foe,foe.v,-k*.08),u,-k*.12))
   this.enemies.push(foe)
  }
 }
 report(str,duration=1.5){this.event=str;this.until=this.t+duration}
 finish(message){
  if(this.outcome)return
  this.outcome=message
  this.sound(this.hull<=0?'hit':'done')
 }
 choose(next=false){
  this.lock=0
  if(next&&this.target){
   this.target=this.enemies[(this.enemies.indexOf(this.target)+1)%this.enemies.length]||null
   return
  }
  let best=-1e9;this.target=null
  for(const e of this.enemies){
   const rating=(e.visible?2:0)+(e.cos||0)-(e.range||0)/10500-(e.inFlight?.7:0)
   if(rating>best){best=rating;this.target=e}
  }
 }
 follow(){
  if(!this.m.count)return
  this.assist=!this.assist
  this.report(this.assist?'追尾補助 ON':'手動操縦',1)
 }
 track(dt){
  const p=this.p,f=forward(p)
  for(const e of this.enemies){
   const d=sub(e,p)
   e.range=norm(d);e.cos=dot(f,d)/(e.range||1);e.visible=this.map.visible(p,e,e.range)
   e.inFlight=this.missiles.some(a=>!a.hostile&&a.goal===e)
   const time=e.range/Math.max(850,1170-dot(sub(e.v,p.v),unit(d)))
   e.lead=add(e,sub(e.v,p.v),time)
  }
  if(!this.target&&this.enemies.length)this.choose()
  const e=this.target
  const can=e&&e.visible&&e.cos>Math.cos((this.level===0?12:this.level===1?9:7)*D)&&e.range<4900
  const last=this.lock
  this.lock=can?Math.min(1,this.lock+dt/(.65+.23*this.level)):0
  if(last<1&&this.lock>=1)this.sound('lock')
  this.inbound=this.missiles.find(m=>m.hostile&&m.goal===p)||null
 }
 guide(dt,input){
  const p=this.p,target=this.target
  let steer=input.x||0,lift=input.y||0
  this.pursuing=!!(this.assist&&target&&Math.hypot(steer,lift)<.08)
  if(this.pursuing){
   const point=add(target,target.v,clamp(target.range/1800,0,.6))
   const delta=sub(point,p),ang=wrap(Math.atan2(delta.x,delta.z)-p.yaw)
   steer=clamp((ang-.125*Math.sin(p.roll))*2.45,-1,1)
   let pitch=Math.atan2(delta.y,Math.hypot(delta.x,delta.z))
   if(Math.abs(ang)>1.3)pitch*=.4
   if(terrainAhead(this.map,p,5)<410||!target.visible)pitch=Math.max(.3,pitch)
   lift=clamp((pitch-p.pitch)*3.7+.33*p.pitch,-1,1)
  }
  p.roll=approach(p.roll,steer*1.13,1-Math.exp(-dt*5.6))
  p.pitch=clamp(p.pitch+dt*(lift*.48-p.pitch*(Math.abs(lift)<.08?.39:.16)),-1.07,1.15)
  if(p.y>8150)p.pitch=Math.min(p.pitch,Math.max(0,(8650-p.y)/900))
  const bank=Math.sin(p.roll)
  const accel=122+this.throttle*190+(this.throttle>.93?39:0)-Math.sin(p.pitch)*120-bank*bank*38
  // A closure limiter in assist mode keeps the target in view. Any stick input overrides it.
  const limiting=this.pursuing&&target.range<700
  const cap=limiting?clamp(target.speed+(target.range-415)*.31,125,320):391
  this.braking=limiting&&cap<accel
  p.speed=approach(p.speed,clamp(accel,100,cap),dt*(this.braking?1.12:.38))
  p.yaw=wrap(p.yaw+dt*.6*bank*clamp(226/p.speed,.66,1.26))
  p.v=add(vec(),forward(p),p.speed);pose(p,p.v,dt)
  this.altitude()
  if(this.clearance<7){this.hull=0;this.finish(p.y<15?'海面に衝突':'地形に衝突')}
 }
 enemyStep(e,dt){
  const p=this.p,k=e.phase,t=this.t,rank=Math.min(this.level,2)
  const range=e.range||1000
  const azimuth=Math.atan2(p.x-e.x,p.z-e.z)
  const jink=Math.sin(t*.45+k)*.27+Math.sin(t*.18+2*k)*.53
  let desired=e.course+jink*(.56+.17*rank)
  if(range>3300||e.attack) e.attack=range>920
  if(e.id===0&&this.level===0&&t<5.5)desired=e.course-.032
  else if(e.attack)desired=azimuth+.22*Math.sin(k+t*.7)
  else if(t>6&&range<760)desired=azimuth+PI+Math.sin(t*.52+k)*.7
  else if(t<4.5)desired=e.course+Math.cos(k)*.042*t
  const turn=clamp(wrap(desired-e.yaw)*.95,-.25-rank*.045,.25+rank*.045)
  e.yaw=wrap(e.yaw+dt*turn)
  e.roll=approach(e.roll,turn*3.15+Math.sin(t*1.1+k)*.13,dt*1.85)
  let goal=e.home+Math.sin(t*.39+k)*(82+24*rank)
  if(e.attack)goal=p.y+200
  for(let i=1;i<=6;i++){
   goal=Math.max(goal,this.map.at(e.x+Math.sin(e.yaw)*i*190,e.z+Math.cos(e.yaw)*i*190)+410)
  }
  e.pitch=approach(e.pitch,clamp((goal-e.y)/680,-.27,.54),dt*1.7)
  e.speed=approach(e.speed,198+rank*16+Math.cos(t*.35+k)*16,dt*.34)
  e.v=add(vec(),forward(e),e.speed);pose(e,e.v,dt)
  e.y=Math.max(e.y,this.map.at(e.x,e.z)+100)
  if(this.t>=e.foamAt||!e.foamAt){
   e.trail.push(vec(e.x,e.y,e.z));e.foamAt=this.t+.075
   if(e.trail.length>28)e.trail.shift()
  }
 }
 shoot(){
  const e=this.target
  if(!e||this.t<this.fireAt)return false
  if(this.rockets<=0){this.report('ミサイル残弾なし',.8);return false}
  if(this.lock<1){
   if(this.t>=this.until)this.report(!e.visible?'目標が山の陰です':e.range>4900?'目標まで接近してください':this.lock>0?'ロック中':'敵機を中央に捉えてください',.48)
   return false
  }
  if(e.inFlight){this.report('ミサイル追尾中',.55);return false}
  const p=this.p,{r,u,f}=axes(p)
  this.launch(add(add(add(p,f,7),u,-1.4),r,this.rockets%2?-3.7:3.7),e,false)
  this.rockets--;this.fired++;this.fireAt=this.t+1.45;this.shake=.14
  this.sound('launch');this.report('ミサイル発射',.88)
  return true
 }
 launch(p,goal,hostile){
  const dir=hostile?unit(sub(goal,p)):forward(this.p)
  const origin=vec(p.x,p.y,p.z)
  this.missiles.push({...origin,origin,goal,dir,hostile,age:0,trail:[],speed:hostile?350:430,turn:0,
   duration:hostile?4.35+clamp(norm(sub(goal,p))/1300,0,1.4)-.42*this.level:0})
 }
 cloud(origin,v,kind,life,size){
  this.dust.push({...vec(origin.x,origin.y,origin.z),v,kind,life,max:life,size})
 }
 flaresOut(){
  if(this.t<this.flareAt||!this.flares)return
  const p=this.p,{r,u}=axes(p)
  this.flares--;this.flareAt=this.t+3.5
  for(const m of this.missiles)if(m.hostile)m.goal=null
  for(let i=0;i<12;i++){
   this.cloud(add(p,r,i%2?3:-3),add(add(p.v,r,(i%2?1:-1)*(18+Math.random()*38)),u,Math.random()*28-12),'flare',1.5,2)
  }
  this.report(this.inbound?'敵弾を回避':'フレア放出',1.1);this.sound('flare')
 }
 boom(e){
  if(e.hp===0)return
  e.hp=0;this.kills++
  this.sound('boom');this.report('撃墜   '+this.kills+' / '+this.m.count,1.45)
  for(let i=0;i<54;i++){
   const v=add(add(vec(),e.v,.19),vec(Math.random()-.5,Math.random()-.5,Math.random()-.5),i<17?42:145)
   this.cloud(e,v,i===0?'flash':i<17?'fire':i<31?'smoke':'spark',i===0?.4:.6+Math.random()*1.1,6+Math.random()*14)
  }
  this.enemies.splice(this.enemies.indexOf(e),1)
  if(e===this.target)this.choose()
  if(!this.enemies.length)this.nextAt=this.t+(this.kills===this.m.count?1.62:2.5)
 }
 gun(){
  if(this.t<this.gunAt||this.ammo<=0||this.hot)return
  const p=this.p,{r,u,f}=axes(p)
  this.shots++;this.ammo--;this.gunAt=this.t+.038;this.heat+=.022;this.shake=.045
  if(this.heat>=1)this.hot=true
  const spread=add(add(f,r,(Math.random()-.5)*.011),u,(Math.random()-.5)*.011)
  let v=add(p.v,spread,1170)
  this.tracers.push({...add(add(add(p,r,-1.65),u,-.46),f,6),age:0,v})
  this.sound('gun')
 }
 tick(dt,input={}){
  if(this.outcome)return
  this.t+=dt
  for(const k of ['damage','shake','burst'])this[k]=Math.max(0,this[k]-dt)
  this.heat=Math.max(0,this.heat-dt*(this.hot||!input.gun?.48:.12))
  if(this.heat<.16)this.hot=false
  if(input.throttle)this.throttle=clamp(this.throttle+input.throttle*dt*.42)
  this.guide(dt,input)
  if(this.outcome)return
  if(this.nextAt&&this.t>this.nextAt){
   if(this.kills===this.m.count){this.finish('任務完了');return}
   this.spawn(this.m.count-this.kills);this.nextAt=0;this.report('新たな敵影を確認',2)
  }
  for(const e of this.enemies)this.enemyStep(e,dt)
  this.track(dt)
  if(input.gun)this.gun()
  if(input.fire&&this.shoot())input.fire=false
  if(this.t>this.foeAt&&!this.inbound){
   const e=this.enemies.find(e=>e.visible&&e.range<4950)
   if(e){
    this.launch(e,this.p,true);this.foeAt=this.t+[15,11,8][this.level]
    this.sound('alert')
   }
  }
  const p=this.p
  this.tracers=this.tracers.filter(b=>{
   b.age+=dt
   const step=add(vec(),b.v,dt)
   for(const e of this.enemies){
    if(closest(b,e,step)<23+Math.min(e.range,1300)*.014){
     this.hits++;this.burst=.21
     this.cloud(b,vec(),'spark',.16,11)
     if(e.hp<=1)this.boom(e);else e.hp--
     return false
    }
   }
   pose(b,b.v,dt)
   return b.age<1.65&&b.y>this.map.at(b.x,b.z)
  })
  this.missiles=this.missiles.filter(m=>{
   m.age+=dt
   const g=m.goal
   if(g&&g.hp===0)return false
   if(g){
    if(m.hostile){
     if(Math.abs(p.roll)>.80)m.turn+=dt
     else m.turn=Math.max(0,m.turn-2*dt)
     if(m.turn>1.22){m.goal=null;this.report('旋回で回避',1);return true}
    }
    // Hostile shots take an arcing path so close passes still give a consistent warning window.
    if(m.hostile){
     const t=clamp(m.age/m.duration)
     const point=add(m.origin,sub(g,m.origin),t)
     point.y+=Math.sin(PI*t)*280
     const delta=sub(point,m)
     m.dir=unit(delta);m.speed=norm(delta)/dt
    }else{
    const lead=clamp(norm(sub(g,m))/1500,0,.54)
    const aim=unit(sub(add(g,g.v,lead),m))
    m.dir=unit(add(m.dir,sub(aim,m.dir),clamp(dt*15)))
    m.speed=Math.min(1250,550+m.age*1100)
    }
    if(!m.hostile||m.age>=m.duration-.15){
     if(closest(m,g,add(vec(),m.dir,dt*m.speed))<(m.hostile?42:33)){
      if(m.hostile){
       this.hull=Math.max(0,this.hull-[27,33,37][this.level]);this.damage=.65;this.shake=.38;if(this.hull)this.sound('hit')
       this.report('被弾   機体 '+this.hull+'%',1.5)
       if(this.hull===0)this.finish('機体損傷')
      }else this.boom(g)
      return false
     }
    }
   }
   m.trail.push(vec(m.x,m.y,m.z));if(m.trail.length>36)m.trail.shift()
   pose(m,m.dir,m.speed*dt)
   if(m.y<this.map.at(m.x,m.z)||m.age>10||(!g&&m.age>5)){
    if(!m.hostile&&g)this.report('ミサイル失探',1)
    return false
   }
   return true
  })
  this.dust=this.dust.filter(q=>{q.life-=dt;pose(q,q.v,dt);q.v.y-=dt*9;return q.life>0})
  this.inbound=this.missiles.find(m=>m.hostile&&m.goal===p)||null
  if(!this.rockets&&!this.ammo&&!this.missiles.some(m=>!m.hostile)&&!this.tracers.length&&this.enemies.length)this.finish('弾薬切れ')
 }
}
