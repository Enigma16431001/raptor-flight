// Short, synthesised non-musical sound effects. No samples or audio downloads.
export class Effects {
 constructor(enabled){this.enabled=enabled}
 start(){
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!this.enabled||!Audio)return
  try{
   if(!this.ctx){
    const c=this.ctx=new Audio()
    this.master=c.createGain();this.master.gain.value=.52;this.master.connect(c.destination)
    const b=this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate),data=b.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    const air=c.createBufferSource(),wind=this.wind=c.createBiquadFilter(),volume=this.volume=c.createGain()
    wind.type='lowpass';wind.frequency.value=550;wind.Q.value=.33;volume.gain.value=0
    air.buffer=b;air.loop=true;air.connect(wind).connect(volume).connect(this.master);air.start()
    const turbine=this.engine=c.createOscillator(),v=this.turbine=c.createGain()
    turbine.frequency.value=90;v.gain.value=0;turbine.connect(v).connect(this.master);turbine.start()
   }
   this.ctx.resume().catch(()=>{})
  }catch{}
 }
 update(g,live){
  if(!this.ctx)return
  const c=this.ctx,t=c.currentTime,on=live&&this.enabled
  this.master.gain.setTargetAtTime(this.enabled?.52:0,t,.03)
  this.wind.frequency.setTargetAtTime(130+g.p.speed*2.3,t,.2)
  this.volume.gain.setTargetAtTime(on?.21+g.throttle*.33:0,t,.09)
  this.turbine.gain.setTargetAtTime(on?.024:0,t,.11)
  this.engine.frequency.setTargetAtTime(65+g.throttle*52,t,.3)
 }
 play(name){
  if(!this.enabled||!this.ctx)return
  const c=this.ctx
  function fx(dest,noise,type,freq,end,dur,volume,delay=0){
   const t=c.currentTime+delay,g=c.createGain()
   let source,osc
   if(noise){
    source=c.createBufferSource();source.buffer=noise
    osc=c.createBiquadFilter();osc.type=type;osc.Q.value=.74
    source.connect(osc)
   }else{
    source=osc=c.createOscillator();osc.type=type
   }
   osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+dur)
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.009)
   g.gain.exponentialRampToValueAtTime(.0001,t+dur)
   osc.connect(g).connect(dest)
   source.start(t,noise?Math.random()*.6:0);source.stop(t+dur+.01)
  }
  const hiss=(...a)=>fx(this.master,this.noise,'lowpass',...a)
  const tone=(...a)=>fx(this.master,null,'sine',...a)
  if(name==='gun'){hiss(2300,120,.18,.62);tone(123,42,.125,.22)}
  if(name==='lock')tone(1170,1170,.25,.12)
  if(name==='launch'){hiss(400,4100,1.25,1.65);tone(240,52,.55,.18)}
  if(name==='alert')for(let i=0;i<4;i++)tone(760,560,.36,.16,i*.29)
  if(name==='boom'||name==='hit'){hiss(1040,170,2.1,1.45);tone(108,34,1.06,.42);hiss(2900,240,.51,.84,.06)}
  if(name==='flare')for(let i=0;i<4;i++)hiss(1700,4300,.35,.48,i*.08)
 }
}
