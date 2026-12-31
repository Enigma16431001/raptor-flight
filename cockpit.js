import {PI,D,clamp,sub,dot} from './world.js'
const tau=PI*2
function stroke(c,pts,color,lw=1){
 c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
 c.strokeStyle=color;c.lineWidth=lw;c.stroke()
}
function poly(c,pts,color,border,lw=1){
 c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath()
 if(color){c.fillStyle=color;c.fill()}
 if(border){c.strokeStyle=border;c.lineWidth=lw;c.stroke()}
}
function rect(c,x,y,w,h,color,border,r=0){
 c.beginPath()
 if(r&&c.roundRect)c.roundRect(x,y,w,h,r)
 else c.rect(x,y,w,h)
 if(color){c.fillStyle=color;c.fill()}
 if(border){c.strokeStyle=border;c.lineWidth=1;c.stroke()}
}
function ring(c,x,y,r,color,lw=1,start=0,end=tau,fill){
 c.beginPath();c.arc(x,y,r,start,end)
 if(fill){c.fillStyle=fill;c.fill()}
 if(color){c.strokeStyle=color;c.lineWidth=lw;c.stroke()}
}
function label(c,str,x,y,px,color,align='center',weight=500){
 c.font=weight+' '+px+'px "SFMono-Regular","Roboto Mono",Consolas,monospace'
 c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(str,x,y)
}
function grad(c,x,y,x2,y2,...colors){
 const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
}
function bolt(c,x,y,r=4){
 ring(c,x,y,r,'#667078',.65,0,tau,'#060a0e')
 ring(c,x,y,r*.74,'#020508',.8,0,tau,grad(c,x,y-r,x,y+r,'#66696b','#14161a','#323539'))
 stroke(c,[x-r*.56,y+r*.37,x+r*.56,y-r*.37],'#040507',1.2)
}
function key(c,x,y,w,h,str,on=false){
 rect(c,x-1.5,y-1.5,w+3,h+3,'#020507','#434850',3)
 rect(c,x,y,w,h,grad(c,x,y,x,y+h,'#59616a','#292f34','#21262a','#171d21'),'#15191b',2)
 stroke(c,[x+2,y+1,x+w-2,y+1],'#79838d',.6)
 if(on)rect(c,x+3,y+2,w-6,1.8,'#82efbf')
 label(c,str,x+w*.5,y+h*.57,Math.min(8,w*.3),'#d6dad4','center',700)
}
function instrument(c,x,y,width,height,active){
 c.save();c.translate(x,y)
 const w=width,h=height
 rect(c,-32,-29,w+64,h+60,'#0d1116','#555c60',8)
 rect(c,-29,-26,w+58,h+54,grad(c,0,0,0,h,'#343942','#181c21','#292a2d'),'#070a0d',7)
 rect(c,-6,-6,w+12,h+12,'#05070b','#656768',2)
 rect(c,0,0,w,h,grad(c,0,-10,w,h,'#192f3c','#07141a','#060f14','#091924'),'#07090b')
 for(const xx of [-19,w+10])for(const yy of [-17,h+17])bolt(c,xx+4,yy,3.7)
 for(let i=0;i<5;i++){
  key(c,(w-8)/5*i+7,-23,(w-8)/5-7,14,['NAV','A-A','TSD','SYS','COM'][i],i===active)
  for(const right of [false,true])key(c,right?w+9:-25,i*(h-9)/5+8,16,17,['1','2','3','4','5'][i])
 }
 c.restore()
}
function dashboard(c,w,h){
 const sc=Math.min(w/1220,h/625),scaleX=Math.max(sc,w/1780,Math.min(h/850,w/550)),scaleY=h/650
 c.save();c.translate(w*.5,h*.644);c.scale(scaleX,scaleY)
 const reach=w/scaleX*.51
 for(const s of [-1,1]){
  c.save();c.scale(s,1)
  // Padded side coamings, the canopy seal, rocker switch banks and their fasteners.
  const edge=reach*.978
  const rail=new Path2D()
  rail.moveTo(edge+65,-224);rail.bezierCurveTo(edge-28,-38,edge-131,46,Math.min(284,edge*.58),133)
  rail.lineTo(270,320);rail.lineTo(edge+70,310);rail.closePath()
  c.fillStyle=grad(c,edge-128,-42,edge,-6,'#303a42','#090d12','#171c23','#303439','#0e1219')
  c.fill(rail);c.strokeStyle='#747e80';c.lineWidth=3.6;c.stroke(rail)
  for(let j=0;j<4;j++){
   c.beginPath();c.moveTo(edge+54+j*11,-192);c.bezierCurveTo(edge-32+j*16,-12,edge-137+j*11,67,299,151+j*13)
   c.strokeStyle=['#0b1016','#747d84','#06090c','#3d444c'][j];c.lineWidth=[11,2.2,7,4][j];c.stroke()
  }
  const shape=[0,33,173,24,278,34,429,89,454,140,reach+50,209,reach+50,277,0,277]
  poly(c,shape,grad(c,120,0,134,198,'#394453','#171b20','#080d13','#11151a'),'#3a4044',2)
  poly(c,[136,36,185,10,279,21,437,84,467,114,435,130,258,82,179,82],grad(c,307,23,288,90,'#555e66','#333a42','#22252a','#090c10','#1f252b'),'#141619',1.8)
  stroke(c,[186,13,279,23,436,86,459,109],'#98a1a6',1.65)
  stroke(c,[181,22,275,30,431,91,449,108],'#151a21',3)
  poly(c,[185,37,296,48,406,91,431,115,386,111,289,72,170,62],'#0d1116','#384149')
  for(let i=0;i<11;i++){
   let x=268+i*11.3,y=48+Math.max(0,i-1)*4.25
   stroke(c,[x,y,x+13,y+19],'#343f47',3.5)
   stroke(c,[x+2,y,x+15,y+19],'#050608',1.5)
  }
  poly(c,[178,29,224,35,250,67,236,76,178,69],'#15191d','#090a0b',2)
  bolt(c,205,43);bolt(c,233,65)
  for(let i=0;i<6;i++)bolt(c,279+i*28,33+i*11,2.8)
  c.save();c.translate(433,132);c.rotate(.289)
  rect(c,-37,-9,162,85,'#242a30','#08090c',4)
  for(let i=0;i<5;i++){
   const x=i*26-28
   rect(c,x,1,22,10,'#07080b','#424746')
   rect(c,x+3,4,16,4,i===3?'#ce943d':'#558f70')
   ring(c,x+11,35,10,'#08090b',3,0,tau,'#373d42')
   stroke(c,[x+9,34,x+12,28],'#b3bcc1',2)
  }
  c.restore()
  c.restore()
 }
 // Main instrument shroud with a recessed projector, central annunciators and upper keyboard.
 poly(c,[-302,258,-306,111,-242,66,-178,5,177,5,249,68,311,115,302,266],grad(c,0,3,0,152,'#242c35','#080c0f','#21272c','#080b0e'),'#15191a',2)
 poly(c,[-266,68,-188,-4,-151,-9,151,-9,188,-4,266,68,210,79,-210,79],grad(c,0,-8,0,61,'#515860','#20272e','#14171c','#272b2f','#090c10'),'#090b0e',2.2)
 stroke(c,[-263,68,-187,-2,-151,-7,151,-7,187,-2,262,68],'#909698',1.6)
 poly(c,[-156,-7,-135,-19,135,-19,156,-7,190,25,-190,25],grad(c,0,-19,0,22,'#545c61','#1e252d','#1b2026','#0a0c0f'),'#171b20',1.7)
 poly(c,[-133,-14,133,-14,156,12,-156,12],grad(c,0,-14,0,12,'#121618','#061010','#243c36','#13181a'),'#717976')
 stroke(c,[-134,-13,134,-13],'#93a7a5',1.2)
 for(let s of [-1,1]){
  c.save();c.scale(s,1)
  poly(c,[146,-8,160,-37,176,-38,199,-9,235,30,221,66,190,65],grad(c,158,0,211,-18,'#111920','#474d52','#20262e','#4c565a'),'#151717',2)
  bolt(c,170,-23);bolt(c,204,22)
  stroke(c,[158,-33,175,-34,226,26],'#92989c',1.5)
  c.restore()
 }
 rect(c,-204,27,408,68,grad(c,0,27,0,90,'#3b4148','#121619','#23282f'),'#060608',6)
 rect(c,-110,32,220,58,'#080d11','#5c6369',3)
 for(let i=0;i<8;i++)for(let j=0;j<2;j++){
  key(c,-104+i*26.5,37+j*26,22,20,[['1','2','3','4','5','6','7','8'],['9','0','RTN','ENT','IFF','TCN','ILS','CLR']][j][i])
 }
 for(let s of [-1,1]){
  const x=s*158
  rect(c,x-38,32,76,56,'#0a0c10','#575b5e',5)
  rect(c,x-32,38,64,20,'#0a1414','#3e4546',1)
  label(c,s<0?'UHF  251.0':'VHF  128.5',x,49,9,'#ace3bb')
  for(let j=0;j<3;j++)key(c,x-31+22*j,64,17,17,['−','M','+'][j],j===1)
  bolt(c,s*200,36,3);bolt(c,s*200,81,3)
 }
 instrument(c,-99,131,198,182,2)
 instrument(c,-344,135,178,172,3)
 instrument(c,166,135,178,172,1)
 for(const s of [-1,1]){
  const x=s*403
  ring(c,x,184,21,'#020405',3,0,tau,grad(c,x-18,171,x+17,190,'#404952','#171c21','#323b43'))
  ring(c,x,184,15,'#131518',1.5)
  stroke(c,[x,183,x+9,172],'#b2b8bb',2.5)
  label(c,s===1?'BRT':'VOL',x,216,9,'#9aa3a6')
 }
 c.restore()
}
// Canvas at screen resolution. Fixed components are painted only on viewport changes.
export function shell(canvas,w,h,dpr){
 canvas.width=w*dpr;canvas.height=h*dpr
 const c=canvas.getContext('2d')
 c.scale(dpr,dpr)
 const glass=Math.min(w*.46,h*.433),x=w*.5,top=h*.093
 const v=c.createRadialGradient(x,h*.395,h*.22,x,h*.41,Math.hypot(w*.54,h*.52))
 v.addColorStop(0,'#020d1b00');v.addColorStop(.61,'#0a1a2b0d');v.addColorStop(1,'#02112179')
 rect(c,0,0,w,h,v)
 c.save();c.translate(x,0)
 const shape=[-glass*.78,top,glass*.78,top,glass*.96,top+.083*h,glass,h*.536,glass*.71,h*.67,-glass*.71,h*.67,-glass,h*.536,-glass*.96,top+.083*h]
 poly(c,shape,grad(c,0,top,0,h*.64,'#102f3530','#0e3b3333','#081f2d44','#1b463f55'),'#e3fff75f',2)
 c.clip()
 stroke(c,shape.concat(shape.slice(0,2)),'#1c3d40ad',2)
 poly(c,[-glass,top,glass*.6,top,-glass*.66,h*.64,-glass,h*.6],grad(c,-glass,top,0,h*.41,'#d1ebdf17','#defff201'))
 stroke(c,[-glass*.98,h*.5,-glass*.935,top+h*.09,-glass*.77,top+3,glass*.77,top+3,glass*.934,top+h*.09,glass*.966,h*.5],'#deecdf7a',1.1)
 c.restore()
 dashboard(c,w,h)
 const area=Math.floor(canvas.height*.584),part=c.getImageData(0,area,canvas.width,canvas.height-area),data=part.data
 let n=3
 for(let i=0;i<data.length;i+=4){
  if(data[i+3]<245)continue
  n=Math.imul(n,1664525)+1013904223|0
  const d=(n>>28)*.61
  data[i]+=d;data[i+1]+=d;data[i+2]+=d
 }
 c.putImageData(part,0,area)
}
function avionics(c,g,cam,time){
 const {w,h}=cam,sc=Math.min(w/1220,h/625),sy=h/650,sx=Math.max(sc,w/1780,Math.min(h/850,w/550)),p=g.p
 c.save();c.translate(w*.5,h*.644);c.scale(sx,sy)
 const cyan='#70f1ec',mint='#88f2a3',dim='#45776c',ice='#c3edfd'
 c.save();rect(c,-97,132,194,179);c.clip()
 c.translate(0,225)
 for(const k of [20,42,64,85])ring(c,0,0,k,dim,.72)
 for(let i=0;i<12;i++){
  const a=i*PI/6
  stroke(c,[0,0,Math.cos(a)*85,Math.sin(a)*85],'#305454',.7)
 }
 for(let i=-9;i<=9;i++){
  const a=i*(PI/18)
  stroke(c,[Math.sin(a)*80,-Math.cos(a)*80,Math.sin(a)*85,-Math.cos(a)*85],mint)
 }
 const ang=Math.sin(time*1.86)
 const fan=c.createLinearGradient(Math.sin(ang)*81,-Math.cos(ang)*81,0,0)
 fan.addColorStop(0,'#46dfa22b');fan.addColorStop(1,'#46dfa203')
 c.beginPath();c.moveTo(0,0);c.arc(0,0,84,ang-PI/2-.65,ang-PI/2);c.fillStyle=fan;c.fill()
 stroke(c,[0,0,Math.sin(ang)*84,-Math.cos(ang)*84],'#6cedad',1.5)
 for(const e of g.enemies){
  const angle=Math.atan2(e.x-p.x,e.z-p.z)-p.yaw,r=clamp(e.range*80/3800,11,81),x=r*Math.sin(angle),y=-r*Math.cos(angle)
  poly(c,[x-4,y+2,x,y-4,x+4,y+2,x,y+1],'#ff876a')
  if(e===g.target)ring(c,x,y,7,'#ffbc7b')
 }
 poly(c,[-5,1,0,-6,5,1,0,0],ice)
 label(c,'RDR',-80,-82,10,mint);label(c,'4 KM',77,-82,10,mint)
 c.restore()
 label(c,'ENG',-325,146,10,cyan);label(c,'FCS',-185,146,10,cyan)
 for(let j=0;j<2;j++){
  const x=-294+78*j
  ring(c,x,190,26,'#426467',3,-PI*1.15,.15*PI)
  ring(c,x,190,26,mint,3,-PI*1.15,(-1.15+1.3*g.throttle)*PI)
  label(c,Math.round(g.throttle*100)+'%',x,187,14,ice)
  label(c,'RPM '+(j+1),x,210,9,cyan)
 }
 label(c,'STORES',198,148,10,cyan);label(c,'A/A',321,148,10,mint)
 label(c,'MSL   '+String(g.rockets).padStart(2,'0'),176,171,13,ice,'left')
 label(c,'GUN  '+String(g.ammo).padStart(3,'0'),176,192,13,ice,'left')
 label(c,'FLR   '+String(g.flares).padStart(2,'0'),176,213,13,ice,'left')
 poly(c,[301,157,309,176,335,198,335,204,310,198,311,211,323,220,317,222,302,218,285,222,280,220,292,211,292,198,268,204,268,198,293,176],null,mint)
 c.restore()
}
function targetCue(c,cam,g,e,scale,preview){
 const sel=e===g.target,{w,h,fl,cx,cy}=cam,pos=cam.project(e),frame=clamp(17*scale+fl*10/e.range,16,55*scale)
 const r=frame,visible=pos.d>0&&pos.y>Math.max(36,.09*h)&&pos.y<h*.64&&pos.x>r+4&&pos.x<w-r-4
 const color=sel?(g.lock===1?'#ff6e51':'#ffbd68'):'#ff9574'
 c.shadowColor='rgba(22,18,12,.95)';c.shadowBlur=2.1;c.shadowOffsetY=.5
 if(!visible){
  if(!sel)return
  const delta=sub(e,cam.a),u=dot(cam.r,delta),v=-dot(cam.u,delta)
  const a=Math.abs(u)+Math.abs(v)<.5?0:Math.atan2(v,u)
  const l=Math.min((w<h?.288:.383)*w/Math.abs(Math.cos(a)),.209*h/Math.abs(Math.sin(a)))
  const x=cx+Math.cos(a)*l,y=cy+Math.sin(a)*l
  c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale)
  poly(c,[13,0,-4,-8,0,0,-4,8],color,'#4f2b1d',1)
  c.restore()
  label(c,'TGT',x-19*Math.cos(a)*scale,y-18*Math.sin(a)*scale,10*scale,color,'center',700)
  return
 }
 const x=pos.x,y=pos.y
 if(!sel){
  stroke(c,[x-7*scale,y-r*.84,x,y-r*.84+4*scale,x+7*scale,y-r*.84],color,2*scale)
  return
 }
 if(!preview&&e.visible&&e.range<1900){
  const aim=cam.project(e.lead)
  if(aim.d>10&&aim.y<h*.64&&Math.hypot(aim.x-x,aim.y-y)>13*scale){
   stroke(c,[x,y,aim.x,aim.y],'#bafad9a6',1)
   ring(c,aim.x,aim.y,6*scale,'#e3ffbf',1.25*scale)
   ring(c,aim.x,aim.y,1.25*scale,null,1,0,tau,'#e3ffbf')
  }
 }
 const q=r*.76
 for(const i of [-1,1])for(const j of [-1,1]){
  stroke(c,[x+i*r*.62,y+j*q,x+i*r,y+j*q,x+i*r,y+j*q*.5],color,1.8*scale)
 }
 if(g.lock>0)ring(c,x,y,r*1.16,color,1.65*scale,-PI/2,-PI/2+tau*g.lock)
 const num=e.range>1000?(e.range/1000).toFixed(1)+' KM':Math.round(e.range)+' M'
 label(c,num,x,y+(g.lock>0?r*1.18:q)+10*scale,11*scale,color,'center',700)
 const status=!e.visible?'MASK':e.inFlight?'TRACK':g.lock===1?'LOCK':e.range>=4900?'RANGE':'TGT '+String(e.id+1).padStart(2,'0')
 label(c,status,x,y-(g.lock>0?r*1.18:q)-10*scale,10.5*scale,color,'center',700)
}
export function instruments(c,cam,g,time,preview){
 const {cx,cy,w,h,fl,a}=cam
 avionics(c,g,cam,time)
 const s=clamp(Math.min(w/880,h/490),.88,1.7),glass=Math.min(w*.46,h*.433)
 const mint='#a2ffb4',green='#94ffc8',faint='#b1ffc5cb',px=clamp(s*11,10,18),lw=clamp(s*1.2,1.03,2)
 c.save();c.lineCap='round';c.lineJoin='round';c.shadowBlur=2;c.shadowColor='#002720';c.shadowOffsetY=.6
 const hdg=(a.yaw/D+360)%360,bar=h*.158,gap=glass*.193
 for(let i=Math.floor(hdg/5)-3;i<=Math.ceil(hdg/5)+3;i++){
  const x=cx+(i-hdg/5)*gap
  if(Math.abs(x-cx)>glass*.655)continue
  stroke(c,[x,bar,x,bar-(i%2===0?7:3.8)*s],mint,lw)
  if(i%2===0){
   const deg=(i*5+360)%360
   label(c,({0:'N',90:'E',180:'S',270:'W'})[deg]||String(deg).padStart(3,'0'),x,bar-15*s,px*.91,mint)
  }
 }
 poly(c,[cx,bar+1,cx-4*s,bar+7*s,cx+4*s,bar+7*s],mint)
 label(c,String(Math.round(hdg)%360).padStart(3,'0'),cx,bar+17*s,px,mint,'center',600)
 // Pitch ladder is stabilised to the earth, independent of the HUD glass.
 c.save();rect(c,cx-glass*.61,h*.214,glass*1.22,h*.33);c.clip()
 c.translate(cx,cy);c.rotate(-a.roll)
 const full=glass*.54,inner=glass*.24
 for(let i=Math.round(a.pitch/D/5)-4;i<=Math.round(a.pitch/D/5)+4;i++){
  const y=Math.tan(a.pitch-i*D*5)*fl
  if(Math.abs(y)>h*.22)continue
  if(i===0){
   for(const k of [-1,1])stroke(c,[k*inner*.55,y,k*full*1.35,y],faint,lw)
  }else{
   for(const k of [-1,1]){
    if(i<0)c.setLineDash([5*s,3*s])
    stroke(c,[k*inner,y,k*full*.83,y,k*full*.83,y+Math.sign(i)*5*s],faint,lw)
    c.setLineDash([])
    label(c,''+i*5,k*full,y,px*.84,faint)
   }
  }
 }
 c.restore()
 for(const left of [-1,1]){
  const x=cx+left*glass*.78,y=cy-h*.012,bw=left===1?50*s:41*s
  const value=left===1?a.y*3.28084:a.speed*1.94384,step=left===1?100:10
  const tickX=x-left*bw*.48
  for(let i=Math.floor(value/step)-4;i<=Math.ceil(value/step)+4;i++){
   const k=y+(value/step-i)*h*.036
   if(Math.abs(k-y)<11*s||Math.abs(k-y)>h*.146)continue
   stroke(c,[tickX,k,tickX+left*(i%2===0?9:5)*s,k],faint,lw)
   if(i%2===0&&h>440&&i>=0)label(c,String(i*step),tickX+left*12*s,k,px*.8,faint,left===1?'left':'right')
  }
  label(c,left===1?'ALT FT':'SPD KT',x,y-h*.17,px*.88,mint)
  poly(c,[x+left*bw/2,y-9*s,x-left*bw/2,y-9*s,tickX-left*6*s,y,x-left*bw/2,y+9*s,x+left*bw/2,y+9*s],'#0b292b55',mint,lw)
  label(c,Math.round(value).toString(),x,y+.4,px*1.2,mint,'center',600)
  label(c,left===1?'R '+Math.round(g.clearance*3.28):'M '+(a.speed/335).toFixed(2),x,y+h*.16,px*.9,mint)
 }
 const r=clamp(13*s,11,23)
 ring(c,cx,cy,r,green,lw)
 for(let i=0;i<4;i++){
  const k=i*PI/2
  stroke(c,[cx+Math.cos(k)*r*.74,cy+Math.sin(k)*r*.74,cx+Math.cos(k)*r*1.35,cy+Math.sin(k)*r*1.35],green,lw)
 }
 ring(c,cx,cy,1.45*s,null,1,0,tau,'#d2ffaf')
 if(g.burst>0)for(const x of [-1,1])for(const y of [-1,1])stroke(c,[cx+x*r,cy+y*r,cx+x*r*1.6,cy+y*r*1.6],'#ffe1a8',2.6)
 for(const e of g.enemies)targetCue(c,cam,g,e,s,preview)
 c.restore()
 if(g.damage>0){
  const v=c.createRadialGradient(cx,cy,w*.1,cx,cy,Math.max(w,h)*.62)
  v.addColorStop(0,'rgba(255,47,20,0)');v.addColorStop(1,'rgba(255,66,28,'+g.damage+')')
  rect(c,0,0,w,h,v)
 }
}
