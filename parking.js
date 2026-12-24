'use strict'
const airportParking=(()=>{
 const endpoint='https://gimhae-parking-lookup.foldedllama128.chatgpt.site/lots.json'
 const official='https://www.airport.co.kr/gimhae/cms/frCon/index.do?CONTENTS_NO=1&MENU_ID=190'
 const source='https://flightinfo.co.kr/ko/airports/pus/parking/'
 // Approach lanes, in longitude / latitude order. © OpenStreetMap contributors.
 const lots=[
  {id:'P1',side:'국내선',total:2005,x:128.9506230,y:35.1723331},
  {id:'P2',side:'국제선',total:2453,x:128.9498165,y:35.1737552},
  {id:'P3',side:'화물청사',total:878,x:128.9500546,y:35.1779765}
 ]
 const name=id=>'김해공항 '+id+(id==='P3'?' 여객(화물)주차장':' 여객주차장')
 // Operator-published destinations only. Off-airport availability is not in the airport feed.
 const nearby=[
  {place:'김해주차장',address:'공항앞길 106-3',hours:'05:00~21:30',phone:'051-973-2244',
   x:128.9508981,y:35.1771879,url:'https://gimhaeairparking.co.kr/gh/?c=6',
   note:'일행과 짐을 공항에 먼저 내려 주세요. 운전자는 주차 후 무료 셔틀을 이용해요.'},
  {place:'바로주차장',address:'대저2동 2523',hours:'04:30~23:30',phone:'010-3211-1501',
   x:128.9566986,y:35.1748414,url:'https://baro.airportpark.kr/main/',
   note:'공항까지 셔틀로 약 4분 걸려요. 공항 만차 시에는 별도 요금이 적용돼요.'},
  {place:'산들주차장',address:'대저2동 2001-6',hours:'05:00~22:30',phone:'051-989-1100',
   x:128.9573736,y:35.1784604,url:'https://sdpk.kr/sdpk/',
   note:'무료 셔틀을 운행해요. 영업시간 이후 출차는 미리 연락하세요.'}
 ]
 function tmap({id,place,x,y}){
  const label=encodeURIComponent(place||name(id)+' 입구')
  return 'tmap://route?'+(tripLink.apple
   ?'rGoName='+label+'&rGoX='+x+'&rGoY='+y
   :'goalname='+label+'&goalx='+x+'&goaly='+y)
 }
 const interval=60000, maximumAge=180000
 let data, panel, timer, request, next=0, failed=false
 const status='<span class="pk-time" data-pk-time></span>'
 const count=id=>'<strong data-pk-count="'+id+'">–</strong>'
 function card(){
  return '<button type="button" class="pk-card" data-pk-open aria-haspopup="dialog">'+
   '<span class="pk-top">'+icon('car')+'<b>김해공항 주차</b>'+status+
    '<span class="pk-more"><span data-pk-action>배치도 · 티맵</span>'+icon('arrow')+'</span></span>'+
   '<span class="pk-summary">'+lots.map(({id})=>'<span>'+id+' '+count(id)+'</span>').join('')+'</span></button>'
 }
 // Simplified terminal and access-road layout, oriented as in the KAC guide.
 const map=`<svg class="pk-plan" viewBox="0 0 356 220" aria-hidden="true">
  <g fill="#cfe2dc" stroke="none">
   <path d="M0 0H71L0 47ZM0 134Q1 191 72 188h101q44-6 85 32H0Z"/>
   <path d="M250 0h106v66l-52 9q-17 3-27-12Z"/>
  </g>
  <g stroke="#bacbd3" stroke-width="13">
   <path d="M287 226 252 169 233 86Q228 58 205 55L114 41Q87 37 69 56L23 109Q2 142 31 161Q42 169 70 167L197 158Q237 154 264 189"/>
   <path d="M127 44 137 162M236 96Q247 151 207 158M257 179l101-32M278 217l80-13"/>
  </g>
  <path stroke="#fff" stroke-width="1.6" stroke-dasharray="6 7" d="M286 223 252 169 233 86Q228 58 205 55L114 41Q87 37 69 56L23 109Q2 142 31 161Q42 169 70 167L197 158Q237 154 264 189M257 179l101-32"/>
  <g stroke="none" fill="#284861">
   <rect x="7" y="24" width="72" height="27" rx="7" transform="rotate(-35 43 38)"/>
   <rect x="142" y="10" width="93" height="29" rx="7" transform="rotate(7 189 25)"/>
   <rect x="265" y="105" width="86" height="28" rx="7" transform="rotate(-13 308 119)"/>
  </g>
  <g stroke="none" text-anchor="middle" fill="white" font-weight="700" font-size="15">
   <text x="43" y="43" transform="rotate(-35 43 38)">국내선</text>
   <text x="189" y="30" transform="rotate(7 189 25)">국제선</text>
   <text x="308" y="124" transform="rotate(-13 308 119)">화물청사</text>
   <text x="98" y="69" font-size="12" fill="#535184">공항역</text>
   <text x="39" y="206" fill="#3e5e70" font-size="13">입구</text>
   <text x="207" y="203" fill="#3e5e70" font-size="12">공항진입로</text>
  </g>
  <g stroke="#a45217" stroke-width="3.3"><path d="M14 210v-14m-5 5 5-5 5 5M61 173v-16m-5 5 5-5 5 5M163 166v-16m-5 5 5-5 5 5M258 177l15 7m-3-7 3 7-7 2"/></g>
 </svg>`
 function link(lot,marker){
  const {id,side}=lot
  return '<a data-pk-go="'+id+'" href="'+esc(tmap(lot))+'" class="'+(marker?'pk-marker':'pk-row')+'"><b>'+id+'</b>'+
   (marker?'':'<span>'+side+' 쪽</span>')+count(id)+(marker?'':'<span class="pk-nav">'+icon('route')+'티맵</span>')+'</a>'
 }
 function alternatives(){
  return '<details class="pk-near"><summary>'+icon('pin')+'<b>주변 주차장 '+nearby.length+'곳</b><span>전화 · 티맵</span>'+icon('arrow')+'</summary>'+
   '<p class="pk-guide">사설 주차장은 실시간 잔여 대수가 제공되지 않아요. 출발 전에 빈자리, 총요금, 국제선 셔틀 시간을 전화로 확인하세요.</p>'+
   nearby.map((lot,i)=>'<div class="pk-place">'+
    '<div class="pk-place-title">'+anchor(lot.url,lot.place+' '+icon('external'))+'<span>'+lot.hours+'</span></div>'+
    '<p>부산 강서구 '+lot.address+'</p><p>'+lot.note+'</p>'+
    '<div class="pk-actions"><a href="tel:'+lot.phone.replaceAll('-','')+'" aria-label="'+lot.place+' 전화 '+lot.phone+'">'+icon('phone')+lot.phone+'</a>'+
     '<a data-pk-site="'+i+'" href="'+esc(tmap(lot))+'" aria-label="'+lot.place+' 티맵 길찾기">'+icon('route')+'티맵</a></div></div>').join('')+
   '<div class="pk-reserve">'+anchor('https://gimhae.amanopark.co.kr/','공항 공식 주차대행 '+icon('external'))+'<span>사전 예약 전용</span></div></details>'
 }
 function open(){
  if(panel)return
  panel=document.createElement('dialog')
  panel.className='pk-panel'
  panel.setAttribute('aria-labelledby','pk-title')
  panel.innerHTML='<div class="pk-bar"><h2 id="pk-title">김해공항 주차</h2><button type="button" data-pk-close aria-label="닫기">'+icon('close')+'</button></div>'+
   '<div class="pk-body"><div class="pk-info"><div role="status">'+status+'</div><a class="pk-error" href="'+esc(official)+'" target="_blank" rel="noopener noreferrer" hidden>공항 현황 ↗</a><button type="button" data-pk-reload>'+icon('sync')+'새로고침</button></div>'+
   alternatives()+
   '<div class="pk-map" role="group" aria-label="주차장 배치도 · 국내선 앞 P1, 국제선 앞 P2, 화물청사 옆 P3">'+map+lots.map(l=>link(l,true)).join('')+'</div>'+
   '<p class="pk-tip">주차장을 누르면 티맵에서 입구까지 길을 안내해요.</p>'+
   '<div class="pk-list">'+lots.map(l=>link(l,false)).join('')+'</div>'+
   '<div class="pk-help" hidden><span role="status"></span><button type="button" data-pk-copy>'+icon('copy')+'목적지 복사</button></div>'+
   anchor('https://www.tmapmobility.com/story/pr/detail/244','P1·P2 실외 주차장에 들어서면 티맵에서 빈자리 위치를 볼 수 있어요. ↗','pk-hint')+
   '<p class="pk-note">한국 시간 기준 · 1분마다 조회 · 현장 전광판 우선</p>'+
   '<div class="pk-sources">'+anchor(official,'공항 공식 배치도 ↗')+anchor(source,'주차 자료 · FlightInfo ↗')+anchor('https://www.openstreetmap.org/copyright','좌표 © OpenStreetMap 기여자')+'</div></div>'
  document.body.append(panel)
  panel.addEventListener('close',()=>{
   panel.remove()
   panel=null
   document.querySelector('[data-pk-open]')?.focus({preventScroll:true})
   refreshView()
  },{once:true})
  panel.showModal()
  refreshView(failed||next-Date.now()<=interval-20000)
 }
 function paint(){
  const ok=data&&navigator.onLine&&Date.now()-data.time<maximumAge
  const full=!!ok&&lots.every(lot=>data.lots[lot.id]===0)
  const time=ok?new Date(data.time+32400000).toISOString().slice(11,16):''
  const state=!navigator.onLine?'오프라인':ok?time+' 기준':request?'조회 중':'조회 불가'
  for(const el of document.querySelectorAll('[data-pk-time]')){
   el.textContent=ok&&el.closest('.pk-panel')?(full?'모두 만차 · ':'잔여 대수 · ')+state:state
  }
  for(const el of document.querySelectorAll('[data-pk-action]')){
   el.textContent=full?'주변 주차장 보기':'배치도 · 티맵'
   el.closest('.pk-card').toggleAttribute('data-full',full)
  }
  for(const el of document.querySelectorAll('[data-pk-count]')){
   const id=el.dataset.pkCount,n=ok?data.lots[id]:null
   const value=n===null?'–':n===0?'만차':n.toLocaleString('ko-KR')+'대'
   el.textContent=value
   el.dataset.state=n===null?'unknown':n===0?'full':'open'
   const a=el.closest('a')
   if(a)a.setAttribute('aria-label',name(id)+' '+(n===null?'잔여 대수 미확인':n===0?'만차':value+' 가능')+' · 티맵으로 입구 길찾기')
  }
  if(panel){
   // Expand on a newly confirmed full report. Never collapse a list someone is using.
   if(full&&!panel.hasAttribute('data-full'))panel.querySelector('.pk-near').open=true
   panel.toggleAttribute('data-full',full)
   panel.querySelector('[data-pk-reload]').disabled=!!request||!navigator.onLine
   panel.querySelector('.pk-error').hidden=!!ok||!!request||!navigator.onLine
  }
 }
 function visible(){
  return !document.hidden&&(panel?.open||document.querySelector('[data-pk-open]'))
 }
 function refreshView(force=false){
  clearTimeout(timer)
  if(!visible())return
  if(!navigator.onLine){data=null;next=0;request?.abort();paint();return}
  if(!request&&(force||Date.now()>=next)){load();return}
  paint()
  if(!request)timer=setTimeout(refreshView,Math.max(1,next-Date.now()))
 }
 async function load(){
  const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),12500)
  request=ctrl
  paint()
  try{
   const r=await fetch(endpoint,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',signal:ctrl.signal})
   if(!r.ok)throw Error()
   const {lots:counts,checkedAt}=await r.json(),time=Date.parse(checkedAt)
   if(typeof checkedAt!=='string'||!Number.isFinite(time)||Date.now()-time>=maximumAge||time>Date.now()+30000||
    !lots.every(({id,total})=>Number.isInteger(counts?.[id])&&counts[id]>=0&&counts[id]<=total))throw Error()
   data={lots:counts,time}
   failed=false
  }catch{data=null;failed=true}
  finally{
   clearTimeout(timeout)
   request=null
   next=Math.min(Date.now()+interval,data?data.time+maximumAge:Infinity)
   refreshView()
  }
 }
 document.addEventListener('click',async e=>{
  if(e.target.closest('[data-pk-open]'))return open()
  if(!panel?.open)return
  if(e.target.closest('[data-pk-close]'))return panel.close()
  if(e.target.closest('[data-pk-reload]'))return refreshView(true)
  const go=e.target.closest('[data-pk-go],[data-pk-site]'),help=panel.querySelector('.pk-help')
  if(go){
   // Keep the original anchor click so the OS receives a direct user gesture.
   const site=nearby[go.dataset.pkSite]
   help.dataset.destination=site?'부산 강서구 '+site.address:name(go.dataset.pkGo)
   if(site)go.closest('.pk-place').append(help)
   else panel.querySelector('.pk-list').after(help)
   help.querySelector('span').textContent='티맵이 열리지 않으면 ‘'+help.dataset.destination+'’을 검색하세요.'
   help.hidden=false
  }
  if(e.target.closest('[data-pk-copy]')){
   try{await navigator.clipboard.writeText(help.dataset.destination);help.querySelector('span').textContent=help.dataset.destination+' 복사 완료'}
   catch{help.querySelector('span').textContent='길게 눌러 복사하세요 · '+help.dataset.destination}
  }
 })
 document.addEventListener('visibilitychange',()=>refreshView(!document.hidden))
 window.addEventListener('online',()=>refreshView(true))
 window.addEventListener('offline',()=>refreshView())
 window.addEventListener('pageshow',e=>{if(e.persisted)refreshView(true)})
 return {card,refreshView}
})()
