'use strict'
// The sheet timestamps are local wall times encoded as spreadsheet days.
const atmosphere=(()=>{
 const root=document.documentElement
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const layer=document.createElement('div')
 layer.id='atmosphere'
 layer.setAttribute('aria-hidden','true')
 layer.innerHTML='<div class="haze"></div><div class="glints"></div><div class="ridge"></div><canvas></canvas>'
 document.body.prepend(layer)
 const canvas=layer.querySelector('canvas'),ctx=canvas.getContext('2d')
 const palettes={
  dawn: ['#344d83','#df8799','#ffd89c','#383e71','#222e54','#563e6b','#352f52','#18233f','#ffd19f'],
  day:  ['#176cbb','#6dcaff','#ffe6b3','#c3e8ff','#ebf6fd','#72a3c8','#417b9e','#23597c','#fff5c1'],
  dusk: ['#263666','#b66498','#ffaf69','#453b74','#172648','#574570','#343565','#162548','#ffd180'],
  night:['#081632','#184589','#6ab1cd','#0b1c3b','#102943','#263f74','#162e57','#091d37','#fff5cd']
 }
 const colors=['sky-top','sky-mid','sky-edge','air-top','air-bottom','peak','hills','city','orb']
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
 const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')
 function local(ms=Date.now()){
  const t=weather(),d=new Date(ms+9*3600000),hour=d.getUTCHours(),m=hour+d.getUTCMinutes()/60
  const rows=t?.rows||{},hours=(t?.nums||[]).filter(n=>n>=57&&n<=80&&rows[n].O?.num>30000).map(n=>rows[n])
  const target=Math.floor(d.getTime()/3600000)+25569*24
  const r=hours.find(row=>Math.round(row.O.num*24)===target)
  const code=r?.P?.num,wind=r?.U?.num||0
  const lookup=(t?.nums||[]).find(n=>rows[n].K?.num===code&&code!==undefined)
  const description=V(rows[lookup],'L')
  const city=(t?.name||'').replace(/\s*날씨.*$/,'')
  const time=d.toISOString().slice(11,16)
  const temp=r?.Q?.num
  const dayOfYear=(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,0))/86400000
  const lat=clamp(rows[54]?.A?.num??0,-65,65)*Math.PI/180,lon=rows[54]?.B?.num??135
  const angle=2*Math.PI*(dayOfYear-81)/365
  const noon=12-(lon-135)/15-(9.87*Math.sin(2*angle)-7.53*Math.cos(angle)-1.5*Math.sin(angle))/60
  const dec=.409*Math.sin(angle)
  const halfDay=12/Math.PI*Math.acos(clamp((Math.sin(-.01454)-Math.sin(lat)*Math.sin(dec))/(Math.cos(lat)*Math.cos(dec)),-1,1))
  const rise=noon-halfDay,setTime=noon+halfDay
  const phase=m<rise-1?'night':m<rise+.85?'dawn':m<setTime-1.15?'day':m<setTime+1.55?'dusk':'night'
  const dark=phase!=='day'
  const moon=m<rise||m>=setTime
  const travel=moon?((m-setTime+24)%24)/(24-2*halfDay):(m-rise)/(2*halfDay)
  const mode=code==null?'time':code>=95?'storm':code>=71&&code<=77||code===85||code===86?'snow':code>=51?'rain':code>=45?'fog':code===3?'overcast':code===2?'cloudy':'clear'
  const haze=({overcast:.76,storm:.92,rain:.84,snow:.57,fog:.81,cloudy:.32,clear:code===1?.12:0})[mode]||0
  const grey=dark?['#142640','#425476','#7694ad','#233853','#192d45','#465977','#2b405c','#17283c','#daeaf4']:['#566f8d','#a8c1d4','#ecf7ff','#c0d1e0','#e2edf5','#91afc5','#6989a3','#39546e','#eef7ff']
  let base=palettes[phase]
  if(phase==='dusk')base=base.map((c,i)=>mix(c,palettes.night[i],clamp((m-setTime)/1.55)*.8))
  if(phase==='dawn')base=base.map((c,i)=>mix(c,palettes.night[i],clamp(rise-m)*.8))
  return {row:r,phase,mode,wind,haze,code,time,city,description,temp,moon,travel,dark,colors:base.map((c,i)=>mix(c,grey[i],haze)),source:r?'hourly':'clock'}
 }
 function random(seed){return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
 const rand=random(45),dots=Array.from({length:200},()=>[rand(),rand(),rand(),rand()])
 const stars=dots.slice(0,135).map(([x,y,z,w])=>'<i style="left:'+x*100+'%;top:'+y*100+'%;width:'+(z*1.7+.6)+'px;animation-delay:-'+w*6+'s"></i>').join('')
 layer.querySelector('.glints').innerHTML=stars
 // Two independent curtains of light and a snow-lit valley behind the cards.
 function polarLight(id){
  const rnd=random(447)
  let veil=''
  for(let i=0;i<154;i++){
   const x=4*i-20,base=107+32*Math.sin(x/77)+17*Math.sin(x/42+.5)
   const height=37+43*rnd()+14*Math.cos(x/45)
   veil+='<path d="M'+x+' '+base+'l'+(13+x/23)+' -'+height+'" stroke="url(#'+id+'ray)" stroke-width="'+(1+rnd()*5)+'" opacity="'+(.06+rnd()*.29)+'"/>'
  }
  return '<svg class="polar" viewBox="0 0 540 200" preserveAspectRatio="none" aria-hidden="true"><defs>'+
  '<linearGradient id="'+id+'ray" x1="0" x2=".22" y1="1" y2="0"><stop stop-color="#7effd3"/><stop offset=".57" stop-color="#8ed0ff" stop-opacity=".5"/><stop offset="1" stop-color="#d28dff" stop-opacity="0"/></linearGradient>'+
  '<linearGradient id="'+id+'ribbon"><stop stop-color="#68ffe7"/><stop offset=".28" stop-color="#2cebc6"/><stop offset=".57" stop-color="#54cbff"/><stop offset=".78" stop-color="#b69eff"/><stop offset="1" stop-color="#ff9fd6"/></linearGradient>'+
  '<linearGradient id="'+id+'fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a88dff" stop-opacity="0"/><stop offset=".5" stop-color="#71b5ff" stop-opacity=".19"/><stop offset="1" stop-color="#42efca" stop-opacity=".64"/></linearGradient>'+
  '<filter id="'+id+'blur" x="-40%" width="180%" y="-90%" height="280%"><feGaussianBlur stdDeviation="9"/></filter></defs>'+
  '<g filter="url(#'+id+'blur)"><path d="M-60-40H620V149C490 129 457 56 390 78S305 142 232 91 104 207-60 96Z" fill="url(#'+id+'fade)"/>'+
  '<path d="M-40 97C132 201 151 75 260 99S360 66 426 75 502 161 609 116" stroke="url(#'+id+'ribbon)" stroke-width="18" opacity=".83"/>'+
  '<path d="M-34 68Q80 130 210 61T598 86" stroke="url(#'+id+'ribbon)" stroke-width="12" opacity=".49"/></g>'+
  '<g>'+veil+'</g><path d="M-20 104C80 181 145 92 242 108S357 63 425 80 501 160 578 124" stroke="url(#'+id+'ribbon)" stroke-width="2" opacity=".31"/></svg>'
 }
 function winterValley(){
  const rng=random(558),points=[]
  for(let x=0;x<=540;x+=6){
   const y=140+48*Math.sin((x-78)/102)+16*Math.sin(x/19)+rng()*10
   points.push([x,Math.round(y)])
  }
  const profile=points.map(p=>p.join(' ')).join(' L')
  const snow=points.slice().reverse().map(([x,y])=>x+' '+(y+Math.round(rng()*32+3))).join(' L')
  let windows='',trees='',town='',glints=''
  for(let i=0;i<320;i++){
   const x=rng()*540,y=222+34*Math.sin((x-64)/148)+rng()*39
   const tint=['#ffcb8b','#ff9d65','#ffe3b5','#a8edff'][i%4]
   windows+='<circle cx="'+x+'" cy="'+y+'" r="'+(.45+rng()*1.13)+'" fill="'+tint+'"/>'
   if(i%10===0)glints+='<ellipse cx="'+x+'" cy="'+y+'" rx="9" ry="5" fill="'+tint+'" opacity=".6"/>'
  }
  for(let x=-15;x<550;){
   const w=8+Math.floor(rng()*18),h=12+Math.floor(rng()*52),y=333-h
   town+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+(rng()>.45?'#152947':'#10213a')+'"/><path d="M'+x+' '+y+'h'+w+'" stroke="#75abd5" stroke-width="1.3"/>'
   for(let a=3;a<w-2;a+=5)for(let b=y+4;b<330;b+=7)if(rng()>.49)town+='<rect x="'+(x+a)+'" y="'+b+'" width="2.4" height="3.7" fill="'+(rng()>.36?'#ffd080':'#89c7f9')+'"/>'
   x+=w+1
  }
  for(let x=-12;x<=552;x+=10+Math.floor(rng()*13)){
   const k=.18+rng()*.45+Math.pow(Math.abs(x-270)/270,5)*1.06
   const y=345+Math.floor(rng()*22)
   trees+='<g transform="translate('+x+' '+y+') scale('+k+')"><path d="M0 -92L15 -58H9L20 -36H13L27 -10H4V0H-4V-10H-27L-13 -36H-20L-10 -58H-15Z" fill="#081b36"/><path d="M0-92l12 29-9-6-4 3-5-4-8 8ZM-9-56l-9 18 10-8 9 3 4-6 12 9-9-16-8 4ZM-13-34l-10 19 10-8 9 5-3-10Z" fill="#9dcae6" opacity=".82"/></g>'
  }
  return '<svg class="valley" viewBox="0 0 540 450" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="far-peak" x1="0" x2=".25" y1="0" y2="1"><stop stop-color="#4e75af"/><stop offset="1" stop-color="#0e2747"/></linearGradient><filter id="bokeh"><feGaussianBlur stdDeviation="6"/></filter></defs>'+
  '<path fill="url(#far-peak)" d="M'+profile+'V450H0Z"/><path d="M'+profile+'L'+snow+'Z" fill="#a4d7ff" opacity=".64"/>'+
  '<path fill="#1b3960" d="M0 126L41 151 74 143 180 213 231 193 278 211 391 177 430 182 540 118V450H0Z"/>'+
  '<path fill="#0e2850" d="M0 181Q146 226 229 236T540 163V450H0Z"/>'+
  '<g filter="url(#bokeh)">'+glints+'</g><g class="town-dots">'+windows+'</g>'+
  '<path d="M0 242Q98 267 142 285T315 270T540 241V450H0Z" fill="#0e203b"/>'+town+
  '<path fill="#54749a" d="M0 319Q201 337 316 327T540 311V450H0Z"/>'+trees+
  '<path d="M0 338Q107 368 245 347T540 346V450H0Z" fill="#122b4e"/></svg>'
 }
 const vista=document.createElement('div')
 vista.className='vista'
 vista.innerHTML=polarLight('north')+winterValley()
 layer.insertBefore(vista,canvas)
 function cityscape(){
  const rng=random(731)
  let houses='',trees='',stars=''
  for(let i=0;i<63;i++){
   const x=rng()*520,y=rng()*125,size=rng()*1+.32
   stars+='<circle cx="'+x+'" cy="'+y+'" r="'+size+'"/>'
  }
  for(let x=-5;x<520;){
   const width=9+Math.floor(rng()*18),h=12+Math.floor(rng()*35),y=195-h
   houses+='<path d="M'+x+' 196V'+y+'h'+width+'V196Z" fill="var(--city)"/><path d="M'+x+' '+y+'h'+width+'" stroke="#e6f5ff" stroke-width="1.5" opacity=".72"/>'
   if(rng()>.56)houses+='<path d="M'+(x+4)+' '+y+'v-6h5v6" fill="var(--city)"/>'
   for(let a=3;a<width-2;a+=5)for(let b=y+4;b<191;b+=7)if(rng()>.35)houses+='<rect class="lit" x="'+(x+a)+'" y="'+b+'" width="2.6" height="3.6" fill="'+(rng()>.36?'#ffd795':'#ffac60')+'" opacity="'+(.45+rng()*.55)+'"/>'
   x+=width+1
  }
  for(const [x,y,k] of [[9,215,1.12],[30,205,.78],[63,206,.47],[316,199,.44],[337,207,.7],[471,205,.55],[496,209,1.01],[518,222,1.37]]){
   trees+='<g transform="translate('+x+' '+y+') scale('+k+')"><path d="M-2 0v-18h4V0M0-72L14-43H8L20-23H13L25-5H-25L-13-23H-20L-8-43H-14Z" fill="var(--city)"/><path fill="#e8f5ff" d="M0-74l12 26-9-6-2 3-7-4-6 7zM-8-43l-9 17 9-7 7 3 5-6 9 4-17-8ZM-13-22l-8 13 9-6 11 2-6-7Z"/></g>'
  }
  return '<svg class="panorama" viewBox="0 0 520 220" preserveAspectRatio="none" aria-hidden="true">'+
  '<g class="hero-stars" fill="#fff">'+stars+'</g>'+
  '<path fill="var(--peak)" d="M0 143L55 101 105 139 174 88 225 125 254 110 308 136 358 93 383 116 404 103 426 125 472 94 520 130V220H0Z"/>'+
  '<path fill="#f0f7ff" opacity=".77" d="M12 134L55 101 92 131 58 116 49 125 40 118ZM128 121L174 88 223 124 186 108 191 118 166 103 150 119 154 111ZM312 133L358 93 382 116 404 103 425 125 405 114 394 124 374 119 360 108 362 120 351 111ZM431 123L472 94 520 130 477 109 480 118 464 110Z"/>'+
  '<path fill="var(--hills)" d="M0 139Q60 119 146 153T268 150Q326 118 371 135T460 140L520 125V220H0Z"/>'+
  '<path fill="var(--city)" opacity=".45" d="M0 152Q109 132 214 161T398 153T520 147V220H0Z"/>'+houses+
  '<g transform="translate(396 0)"><g fill="none" stroke="var(--tower)" stroke-width="4.6"><path d="M-40 199Q-6 151 -4 62H4Q6 151 40 199M0 63V18"/><path d="M-6 48H6M-9 59H9M-34 190H34M-27 166H27M-19 144H19M-14 124H14M-11 103H11" stroke-width="2.4"/><path stroke-width="2" d="M-32 187L24 165 -18 144 14 124 -10 103 7 79 -5 61M32 187L-24 165 18 144 -14 124 10 103 -7 79 5 61"/></g>'+
  '<path d="M-22 75H22L18 92H-18Z" fill="var(--tower)"/><rect x="-22" width="44" y="78" height="7" fill="#ffdd8c"/><path stroke="#fff2b9" stroke-width="2" d="M-20 77H20M-8 49H8M-5 31H5"/><circle class="beacon" cy="18" r="2.7" fill="#ff7256"/>'+
  '<rect x="-26" y="108" width="52" height="21" rx="2" fill="#1f2941" stroke="var(--tower)" stroke-width="2"/><text class="tower-time" y="123" text-anchor="middle" fill="#ffd977" font-size="14" font-weight="700" font-family="monospace"></text></g>'+
  '<path d="M0 196Q124 182 240 194T412 195T520 185V220H0Z" fill="var(--peak)"/>'+trees+
  '<path d="M0 202Q115 187 245 206T520 201V220H0Z" fill="#f1f8ff" opacity=".94"/></svg>'
 }
 const drawing=polarLight('banner')+cityscape()
 const badgeIcons={
  snow:'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-1-1-4M18 18l-1-4 4-1M6 18l1-4-4-1M21 11l-4-1 1-4',
  rain:'M6 15a5 5 0 0 1 0-10 7 7 0 0 1 13 4 3 3 0 0 1 0 6M9 14l-2 5m7-5l-3 7m7-7l-2 5',
  fog:'M4 6h16M2 10h13m3 0h4M4 14h16M2 18h9m3 0h6',
  storm:'M5 16a5 5 0 0 1 0-10 7 7 0 0 1 13 3 4 4 0 0 1 1 7M13 10l-5 6h5l-1 6 5-8h-5z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z'
 }
 let state,raf=0,last=0,W=0,H=0,clock=0,lastPaint=''
 function setSize(){
  if(!ctx)return
  const ratio=Math.min(2,window.devicePixelRatio||1)
  W=layer.clientWidth;H=layer.clientHeight
  canvas.width=W*ratio;canvas.height=H*ratio
  ctx.setTransform(ratio,0,0,ratio,0,0)
  if(state)particles()
 }
 function paint(){
  if(!ctx||!W||!H)return
  ctx.clearRect(0,0,W,H)
  const snow=state.mode==='snow',heavy=[65,75,82,86,95,96,99].includes(state.code)
  const count=Math.min(200,Math.floor((W*H/330000)*(heavy?154:83)))
  for(let i=0;i<count;i++){
   const [a,b,z,f]=dots[i],speed=snow?17+z*41:235+z*245
   const x=((a*(W+60)+clock*(snow?4:34)*(1+state.wind*.23)+(snow?Math.sin(clock*.78+f*11)*13:0))%(W+60))-30
   const y=((b*(H+64)+clock*speed)%(H+64))-32
   ctx.beginPath()
   if(snow){
    ctx.fillStyle='rgba(255,255,255,'+(.42+z*.56)+')'
    ctx.arc(x,y,.7+z*2.2,0,Math.PI*2);ctx.fill()
   }else{
    ctx.strokeStyle=state.dark?'rgba(198,231,255,.40)':'rgba(62,118,167,.34)'
    ctx.lineWidth=.6+z;ctx.moveTo(x,y);ctx.lineTo(x+1.8+state.wind*.4,y+9+z*14);ctx.stroke()
   }
  }
 }
 function frame(t){
  if(t-last>=40){clock+=Math.min(.1,(t-last)/1000);last=t;paint()}
  raf=requestAnimationFrame(frame)
 }
 function particles(){
  cancelAnimationFrame(raf)
  if(!ctx)return
  ctx.clearRect(0,0,W,H)
  if(!state||!['rain','storm','snow'].includes(state.mode))return
  paint()
  if(!motion.matches&&get('still')!=='1'&&!document.hidden){last=performance.now();raf=requestAnimationFrame(frame)}
 }
 function refresh(){
  const s=local()
  const stationary=motion.matches||get('still')==='1'
  root.classList.toggle('still',stationary)
  const signature=[s.phase,s.mode,s.time,s.temp,s.code,s.wind,s.city,s.description,failed,stationary].join('|')
  if(signature!==lastPaint){
   lastPaint=signature
   state=s
   root.dataset.phase=s.phase;root.dataset.weather=s.mode;root.dataset.light=s.dark?'dark':'bright'
   colors.forEach((name,i)=>root.style.setProperty('--'+name,s.colors[i]))
   root.style.setProperty('--curtain',String(.94-s.haze*.48))
   root.style.setProperty('--clouds',String(.09+s.haze*.78))
   root.style.setProperty('--stars',String(s.moon?(.94-s.haze)*.92:0))
   root.style.setProperty('--body-light',String(Math.max(.06,1-s.haze*1.15)))
   root.style.setProperty('--orb-y',(15+25*(1-Math.sin(s.travel*Math.PI)))+'%')
   root.style.setProperty('--orb-x',(58+31*s.travel)+'%')
   root.dataset.orb=s.moon?'moon':'sun'
   document.querySelector('meta[name="theme-color"]').content=getComputedStyle(root).getPropertyValue('--chrome').trim()||s.colors[3]
   particles()
  }
  const hero=main.querySelector('.hero')
  if(hero&&!hero.querySelector('.panorama')){
   hero.insertAdjacentHTML('afterbegin','<span class="celestial" aria-hidden="true"></span><span class="meteor" aria-hidden="true"></span><span class="sky-cloud" aria-hidden="true"></span>'+drawing)
   if(tabs.length)hero.insertAdjacentHTML('beforeend','<button class="sky-status" data-a="page:sky"></button>')
  }
  const tower=hero?.querySelector('.tower-time')
  if(tower)tower.textContent=s.time
  const badge=hero?.querySelector('.sky-status')
  if(badge){
   const label=s.row?[s.description,Number.isFinite(s.temp)?s.temp+'°':''].filter(Boolean).join('  '):'날씨 보기'
   const glyph=badgeIcons[s.mode==='clear'?(s.moon?'moon':'sun'):s.mode]
   badge.innerHTML=(glyph?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyph+'"/></svg>':icon('cloud'))+esc(label)+(failed?' · 저장본':'')+icon('arrow')
  }
  const mini=head.querySelector('.local-status')
  if(mini)mini.textContent=(hero?[s.city,'현지',s.time]:[s.city,s.time,s.description,Number.isFinite(s.temp)?s.temp+'°':'']).filter(Boolean).join(' ')
  const wx=main.querySelector('.wxhero')
  if(wx&&wx.dataset.clock!==s.time){
   wx.dataset.clock=s.time
   const r=s.row||weather()?.rows[57]
   wx.innerHTML=weatherHeader(s,r)
   main.querySelectorAll('.clocks>span').forEach((el,i)=>{
    const h=weather()?.rows[57+i]
    if(h?.O?.num)el.textContent=hourLabel(h,s.row)
   })
  }
 }
 motion.addEventListener?.('change',refresh)
 document.addEventListener('visibilitychange',()=>{layer.classList.toggle('paused',document.hidden);refresh();particles()})
 window.addEventListener('resize',setSize)
 window.addEventListener('pageshow',refresh)
 setSize()
 function tick(){
  if(!document.hidden)refresh()
  setTimeout(tick,60040-Date.now()%60000)
 }
 setTimeout(tick,60040-Date.now()%60000)
 return {refresh,local}
})()
