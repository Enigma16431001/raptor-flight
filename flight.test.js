import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Flight,missions} from './flight.js'
import {vec,camera,dot,axes,add,Geography} from './world.js'
const flat={at:()=>0,visible:()=>true}
function run(g,duration,control=()=>({})){
 for(let n=0;n<duration*90&&!g.outcome;n++)g.tick(1/90,control(g))
}
for(let level=0;level<3;level++){
 test('Complete patrol '+(level+1)+' with player-authorized shots',()=>{
  const g=new Flight(flat,level)
  g.follow()
  run(g,120,()=>{
   if(g.inbound&&g.inbound.age>1)g.flaresOut()
   return {fire:g.lock===1&&!g.target.inFlight}
  })
  assert.equal(g.outcome,'任務完了')
  assert.equal(g.kills,missions[level].count)
  assert.equal(g.fired,g.kills)
 })
}
test('A missile requires lock and tracking does not shoot by itself',()=>{
 const g=new Flight(flat,0)
 assert.equal(g.shoot(),false)
 g.follow();run(g,1.5)
 assert.equal(g.lock,1);assert.equal(g.fired,0)
 g.choose(true);assert.equal(g.lock,0);assert.equal(g.shoot(),false)
})
test('Aiming the cannon can destroy a drone',()=>{
 const g=new Flight(flat,0)
 const e=g.target
 g.p.roll=g.p.pitch=0
 const pos=add(g.p,axes(g.p).f,310)
 Object.assign(e,pos,{speed:220,yaw:g.p.yaw,pitch:0,roll:0})
 run(g,1,()=>({gun:true}))
 assert.ok(g.kills>0);assert.ok(g.ammo<480)
})
test('Flare release breaks a threat and consumes one charge',()=>{
 const g=new Flight(flat,0)
 g.launch(g.enemies[0],g.p,true);run(g,.2)
 assert.ok(g.inbound);g.flaresOut();g.flaresOut();run(g,6)
 assert.equal(g.flares,5);assert.equal(g.hull,100);assert.equal(g.inbound,null)
})
test('Sustained banking evades an incoming shot',()=>{
 const g=new Flight(flat,0)
 g.launch(g.enemies[0],g.p,true);run(g,6,()=>({x:1}))
 assert.equal(g.hull,100);assert.equal(g.flares,6)
})
test('Impacts reduce hull and can end a mission',()=>{
 const g=new Flight(flat,0)
 for(let k=0;k<4;k++)g.launch(g.enemies[0],g.p,true)
 run(g,6)
 assert.equal(g.hull,0);assert.equal(g.outcome,'機体損傷')
})
test('Free flight allows manual climbs, turns and a terrain collision',()=>{
 const g=new Flight(flat,3)
 run(g,2,()=>({x:.83,y:.46,throttle:1}))
 assert.equal(g.enemies.length,0);assert.ok(g.p.y>1760&&g.p.yaw>.3)
 run(g,30,()=>({y:-1}))
 assert.equal(g.outcome,'海面に衝突')
})
test('Camera centre follows the nose including at high bank angles',()=>{
 const p={...vec(3,900,1),roll:1.1,pitch:-.4,yaw:.54}
 const cam=camera(p,852,393),q=cam.project(add(p,cam.f,2000))
 assert.ok(Math.abs(dot(cam.u,cam.f))<1e-8)
 assert.ok(Math.abs(q.x-cam.cx)+Math.abs(q.y-cam.cy)<1e-5)
})
test('Occlusion and interpolation work across the map seam',()=>{
 const terrain=new Geography([])
 terrain.height.fill(50)
 assert.equal(terrain.at(-20480,0),terrain.at(20480,0))
 assert.equal(terrain.visible(vec(100,1,0),vec(100,1,1000),1000),false)
})
test('Pursuit assistance maintains separation and yields to the stick',()=>{
 const g=new Flight(flat,0)
 g.follow();run(g,14)
 assert.ok(g.target.range>200&&g.target.range<700)
 assert.equal(g.lock,1)
 run(g,.25,()=>({x:1}))
 assert.equal(g.pursuing,false)
})
