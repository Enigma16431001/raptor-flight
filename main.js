import {camera,World,clamp} from './world.js'
import {Flight,missions} from './flight.js'
import {drawScene} from './airspace.js'
import {instruments,shell} from './cockpit.js'
import {Effects} from './sound.js'
const $=id=>document.getElementById(id),q=s=>document.querySelector(s)
const traffic=$('traffic').getContext('2d'),hud=$('hud').getContext('2d')
const read=key=>{try{return localStorage.getItem('ridge-'+key)}catch{return null}}
const save=(key,v)=>{try{localStorage.setItem('ridge-'+key,v)}catch{}}
const audio=new Effects(read('sound')!=='off')
let world,game,width,height,level=0,state='loading',mode='',lastState='',prev=0,clock=0,elapsed=0,resolution=1,dirty=true,slowFrames=0,pending=0
const keys=new Set(),input={x:0,y:0,gun:false,fire:false,throttle:0}
let drag=null,queuedShot=0,activeFire=null,activeGun=null
function put(id,text){
 const e=id.includes(' ')?q('#'+id):$(id);if(e.textContent!==String(text))e.textContent=text
}
function showAudio(){
 q('#audio use').setAttribute('href',audio.enabled?'#sound':'#mute')
 $('audio').setAttribute('aria-pressed',String(audio.enabled))
}
function layout(){
 width=$('app').clientWidth;height=$('app').clientHeight
 if(!width||!height||!world)return
 const dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(3800000/(width*height)))
 for(const c of [traffic,hud]){
  c.canvas.width=width*dpr;c.canvas.height=height*dpr;c.setTransform(dpr,0,0,dpr,0,0)
 }
 shell($('frame'),width,height,dpr)
 resetWorldSize()
}
function resetWorldSize(){
 const density=Math.min(devicePixelRatio||1,1.65,Math.sqrt(850000/(width*height)))*(state==='play'?resolution:1)
 world.size(Math.ceil(width*density),Math.ceil(height*density))
 dirty=true
}
function resetInput(){
 drag=null;activeFire=null;activeGun=null;queuedShot=0;keys.clear()
 Object.assign(input,{x:0,y:0,gun:false,fire:false,throttle:0})
 $('knob').style.transform=''
 $('cannon').classList.remove('pressed');$('rocket').classList.remove('pressed')
}
function change(to){
 state=to;document.body.dataset.state=state
 $('briefing').hidden=state!=='ready';$('play').hidden=state!=='play'
 $('hold').hidden=state!=='play';$('cover').hidden=state!=='menu';$('loading').hidden=state!=='loading'
 $('help').hidden=state==='menu'
 $('full').hidden=!document.documentElement.requestFullscreen
 dirty=true;prev=0;pending=0;resetInput()
 audio.update(game,state==='play')
}
const make=()=>new Flight(world,level,e=>audio.play(e))
function select(index){
 level=(index+missions.length)%missions.length;game=make()
 const m=game.m
 put('title',m.name);put('sector',m.id+'  /  '+m.zone)
 put('brief',m.count?'敵の無人戦闘機 '+m.count+' 機を撃墜せよ':'交戦なしで峡湾の空を飛行')
 put('record',read('clear-'+level)?'✓ 達成':'')
 change('ready');resetWorldSize()
}
function start(){
 game=make()
 audio.start()
 $('play').classList.toggle('free',game.m.count===0)
 change('play');resetWorldSize()
}
function menu(type){
 if(state==='loading')return
 if(state!=='menu')lastState=state
 mode=type
 const win=game.outcome==='任務完了',help=type==='guide',pause=type==='pause',finish=type==='result'
 if(win)save('clear-'+level,'1')
 change('menu')
 $('guide').hidden=!help
 put('caption',help?'操縦と交戦':pause?'一時停止':game.outcome)
 put('kicker',help?'FLIGHT MANUAL':pause?'FLIGHT PAUSED':win?'MISSION COMPLETE':'MISSION FAILED')
 const stats='撃墜 '+game.kills+' / '+game.m.count+' 機　機体 '+game.hull+'%　飛行 '+game.t.toFixed(1)+' 秒'
 put('detail',help?'':game.m.count?game.m.name+'\n'+stats:'飛行時間 '+game.t.toFixed(1)+' 秒')
 $('home').hidden=help;$('again').hidden=help||finish&&!(win&&level<2)
 put('continue',help?'閉じる':pause?'飛行を再開':win&&level<2?'次の任務':'再出撃')
 $('modal').scrollTop=0
}
function proceed(){
 if(mode==='guide'&&lastState==='ready'){change('ready');return}
 if(mode==='result'){
  if(game.outcome==='任務完了'&&level<2)select(level+1);else start()
  return
 }
 audio.start();change('play')
}
function togglePause(){
 if(state==='play')menu('pause')
 else if(state==='menu'&&mode!=='result')proceed()
}
function updatePanel(){
 const g=game,t=g.t
 put('objective',g.m.count?'撃墜  '+g.kills+' / '+g.m.count:'自由飛行');put('health','機体  '+g.hull+'%')
 $('health').classList.toggle('critical',g.hull<=40)
 const thrust=Math.round(g.throttle*100)
 if(Number($('power').value)!==thrust)$('power').value=thrust
 put('powerText',thrust+'%')
 $('assist').classList.toggle('on',g.assist);put('assist span',g.assist?'ON':'OFF')
 const alert=g.inbound?.goal
 $('flare').classList.toggle('warn',!!alert)
 put('flare span',t<g.flareAt?Math.ceil(g.flareAt-t)+'s':g.flares)
 $('rocket').classList.toggle('lock',g.lock===1&&g.rockets&&t>=g.fireAt)
 put('rocket small',t<g.fireAt?(g.fireAt-t).toFixed(1)+'s':g.lock===1&&g.rockets?'LOCK  '+g.rockets:'× '+g.rockets)
 put('cannon small',g.hot?'冷却中':g.ammo)
 $('notice').classList.toggle('danger',!!(alert||g.warning))
 put('notice',g.warning?'地形接近　上昇せよ':alert?'敵ミサイル接近　フレアか急旋回で回避':t<g.until?g.event:g.hot?'機関砲 冷却中':g.target&&!g.target.visible?'山の陰に目標　高度を上げてください':g.t<4&&g.lock===1?'ロック完了　ミサイル発射可能':'')
}
function frame(now){
 requestAnimationFrame(frame)
 if(!world||!game||!width||!height||document.hidden)return
 const live=state==='play',preview=state==='ready'
 if(!dirty&&(!live&&(!preview||now-prev<65)))return
 const dt=prev?Math.min((now-prev)*.001,.1):0
 prev=now;clock+=dt
 if(live){
  const pressed=(a,b)=>+(keys.has(a)||keys.has(b))
  if(!drag){
   input.x=pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')
   input.y=pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')
  }
  input.throttle=pressed('ShiftLeft','ShiftRight')-pressed('ControlLeft','ControlRight')
  input.gun=game.m.count>0&&(activeGun!==null||keys.has('Space'))
  pending+=dt
  while(pending>=1/90){
   if(queuedShot>0&&game.t>=queuedShot&&!keys.has('KeyF')&&activeFire===null){input.fire=false;queuedShot=0}
   game.tick(1/90,input);pending-=1/90
  }
  updatePanel()
  if(now-elapsed>110){elapsed=now;audio.update(game,true)}
  if(dt>.039)slowFrames=Math.max(0,slowFrames)+1
  else slowFrames=Math.max(-120,slowFrames-1)
  if(slowFrames>12&&resolution>.58){
   resolution=Math.max(.58,resolution*.85);resetWorldSize();slowFrames=0
  }else if(slowFrames<=-120&&resolution<1&&dt<.021){
   resolution=Math.min(1,resolution+.06);resetWorldSize();slowFrames=0
  }
 }
 const a=game.p
 if(preview){
  // Only the target aircraft bank in the briefing. The sortie starts at this same viewpoint.
  game.enemies.forEach((e,i)=>{e.roll=[-.57,.55,-.37][i]+Math.sin(clock*.51+i)*.12})
 }
 const cam=camera(a,width,height)
 if(dirty||live)world.render(a,.86)
 traffic.clearRect(0,0,width,height);hud.clearRect(0,0,width,height)
 const shake=game.shake*Math.min(height,750)*.012
 if(shake>0){
  $('world').style.transform='scale(1.012) translate('+Math.sin(now)*shake+'px,'+Math.cos(now*.8)*shake+'px)'
 }else if($('world').style.transform)$('world').style.transform=''
 drawScene(traffic,cam,game,clock);instruments(hud,cam,game,clock,preview)
 dirty=false
 if(live&&game.outcome)menu('result')
}
function stickMove(e){
 if(!drag||e.pointerId!==drag.id)return
 let x=e.clientX-drag.x,y=e.clientY-drag.y
 const len=Math.hypot(x,y),radius=drag.radius
 if(len>radius){x*=radius/len;y*=radius/len}
 const force=v=>Math.sign(v)*Math.pow(clamp((Math.abs(v)/radius-.058)/.942),1.44)
 input.x=force(x);input.y=-force(y)
 $('knob').style.transform='translate('+x+'px,'+y+'px)'
}
function fire(){
 if(!game.m.count)return
 if(!game.rockets){game.report('ミサイル残弾なし',1);return}
 input.fire=true;queuedShot=game.t+.82
}
function press(e){
 if(state!=='play'||e.button>0)return
 const id=e.pointerId
 const b=e.target.closest('button')
 if(b?.id==='cannon'){activeGun=id;b.classList.add('pressed')}
 else if(b?.id==='rocket'){activeFire=id;fire();b.classList.add('pressed')}
 else if(!b&&!e.target.closest('label')&&!drag){
  const a=$('stick').getBoundingClientRect(),fixed=e.target.closest('#stick')
  if(e.pointerType!=='mouse'&&!fixed&&e.clientX>width*.6)return
  drag={id,x:fixed?a.x+a.width/2:e.clientX,y:fixed?a.y+a.height/2:e.clientY,radius:a.width*.31}
  stickMove(e)
 }else return
 e.target.setPointerCapture?.(id)
}
function release(e){
 const id=e.pointerId
 if(drag?.id===id){drag=null;input.x=input.y=0;$('knob').style.transform=''}
 if(id===activeGun){activeGun=null;$('cannon').classList.remove('pressed')}
 if(id===activeFire){activeFire=null;$('rocket').classList.remove('pressed')}
}
function keydown(e){
 const k=e.code
 if(state==='loading'||e.metaKey||e.altKey)return
 if(['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Space','KeyF','KeyP','KeyT','KeyQ','KeyC','Enter','Escape'].includes(k))e.preventDefault()
 if(e.repeat||keys.has(k))return
 keys.add(k)
 if(k==='KeyP'||k==='Escape'){togglePause();return}
 if(state==='ready'){
  if(k==='Enter'||k==='Space')start()
  if(k==='ArrowRight'||k==='ArrowLeft')select(level+(k==='ArrowRight'?1:-1))
 }else if(state==='menu'){
  if(k==='Enter')proceed()
 }else if(state==='play'){
  if(k==='KeyF')fire()
  if(game.m.count&&k==='KeyQ')game.choose(true)
  if(game.m.count&&k==='KeyC')game.flaresOut()
  if(k==='KeyT')game.follow()
 }
}
$('prev').onclick=()=>select(level-1)
$('nextMission').onclick=()=>select(level+1)
$('launch').onclick=start
$('hold').onclick=togglePause
$('continue').onclick=proceed
$('again').onclick=start
$('home').onclick=()=>select(level)
$('help').onclick=$('how').onclick=()=>menu('guide')
$('target').onclick=()=>game.choose(true)
$('assist').onclick=()=>game.follow()
$('flare').onclick=()=>game.flaresOut()
$('power').oninput=e=>{game.throttle=Number(e.target.value)/100}
$('audio').onclick=()=>{
 audio.enabled=!audio.enabled;save('sound',audio.enabled?'on':'off')
 if(audio.enabled)audio.start()
 if(game)audio.update(game,state==='play')
 showAudio()
}
$('full').onclick=async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }catch{$('full').hidden=true}
}
window.addEventListener('pointerdown',press)
window.addEventListener('pointermove',stickMove)
for(const k of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(k,release)
window.addEventListener('keydown',keydown)
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('resize',layout)
window.visualViewport?.addEventListener('resize',layout)
window.addEventListener('contextmenu',e=>e.preventDefault())
const leave=()=>{resetInput();if(state==='play')menu('pause')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();else dirty=true})
window.addEventListener('blur',leave)
$('retry').onclick=()=>location.reload()
showAudio()
async function init(){
 try{
  const images=await Promise.all(['land.webp','relief.png','sky.webp'].map(async src=>{
   const i=new Image();i.src=src;await i.decode();return i
  }))
  world=new World($('world'),...images);layout();select(0);requestAnimationFrame(frame)
 }catch(err){
  console.error(err);put('loading span','空域を読み込めませんでした')
  $('retry').hidden=false
 }
}
init()
