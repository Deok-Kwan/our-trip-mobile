'use strict'
// The date cards, city selector and the calendar share the same forecast records.
// The original workbook stays available in its own "전체 행" view.
function forecast(){
 return weatherAssist.daily()
}
function forecastNote(o){
 if(o.long)return '<span class="wx-flag range">장기 전망</span>'
 if(o.stale)return '<span class="wx-flag">저장 예보</span>'
 return ''
}
function stopWeather(r){
 const list=weatherAssist.forStop(r)
 return list.map(o=>{
  const action=o.missing?'wx-retry:'+o.id+':'+o.kind:'wx-detail:'+o.id+':'+o.serial
  const head='<span class="wx-trip-name"><b>'+esc(o.city)+'</b>'+forecastNote(o)+'</span>'
  const label=o.missing?esc(o.hint):esc(o.desc)
  const info=o.missing?'':('<span class="wx-trip-measures"><span>'+esc(o.rain)+'</span><span>'+esc(o.snow)+'</span></span>')
  const caption='<span class="wx-trip-info">'+head+'<span class="wx-trip-condition">'+label+'</span>'+info+'</span>'
  const right=o.missing?(o.waiting?'<span class="wx-again">'+icon('clock')+'</span>':o.pending?'<span class="wx-spin">'+icon('sync')+'</span>':'<span class="wx-again">'+icon('sync')+'</span>'):
   '<strong><span><small>최고</small><i>'+esc(o.hi)+'</i></span><span><small>최저</small>'+esc(o.lo)+'</span></strong>'+icon('arrow')
  const speech=[o.city,o.label,o.missing?o.hint+(o.pending||o.waiting?'':' · 다시 확인'):o.desc+' 최고 '+o.hi+' 최저 '+o.lo+' '+o.rain+' '+o.snow,
   o.long?'장기 전망':'',o.missing?'':'날짜별 상세 보기'].filter(Boolean).join(' ')
  return btn(action,wxSymbol(o.code)+caption+right,'weather wx-trip-row'+(o.missing?' wx-unavailable':''),speech)
 }).join('')
}
function dayWeather(o,i){
 const flag=o.long?'장기':o.flag
 const date='<span class="wxdate">'+esc(o.label)+(flag?' <em>'+esc(flag)+'</em>':'')+'</span>'
 const cls='wxday '+(o.flag==='오늘'?'today':o.flag?'travel':'')+(o.long?' extended':'')
 if(o.missing)return btn('wx-retry:'+o.id+':'+o.kind,date+wxSymbol()+'<span class="wx-empty-caption">'+(o.waiting?'자동 갱신':o.pending?'확인 중':'다시 보기')+'</span>',cls+' unavailable',o.label+' '+o.hint)
 const body='<span class="wxbody">'+wxSymbol(o.code)+'<b>'+esc(o.desc)+'</b></span>'+
  '<span class="degrees"><b><small>최고</small>'+esc(o.hi)+'</b><b><small>최저</small>'+esc(o.lo)+'</b></span>'+
  '<span class="raintext">'+esc(o.rain.replace(/강수\s*/,'').trim())+'</span><span class="rainbar"><i style="width:'+o.prob+'%"></i></span>'+
  '<span class="snowtext">'+esc(o.snow.replace(/강설\s*/,'').trim())+'</span>'
 return btn('forecast:'+i,date+body,cls,[o.city,o.label,o.long?'장기 전망':'',o.desc,'최고',o.hi,'최저',o.lo,o.rain,o.snow].join(' '))
}
function forecastDetail(o,fromPlan=false){
 if(!o||o.missing)return
 const cities=weatherAssist.selection()
 const action=fromPlan&&cities.some(c=>c.id===o.id)?btn('wx-open:'+o.id,icon('cloud')+esc(o.city)+' 날씨 전체 보기'+icon('arrow'),'wide wx-open'):''
 const label=o.long?'장기 전망':o.stale?'저장 예보':o.fromSheet?'시트 예보':'일별 예보'
 const description=o.long?'<p>여러 예측을 종합한 지역 전망입니다. 날씨는 가장 많이 나온 상태이며 수치에는 중앙값을 썼어요. 강수는 하루에 비나 눈이 0.1 mm 이상일 것으로 본 예측의 비율입니다. 일반 예보가 나오면 자동으로 바뀝니다.</p>':''
 const metrics=[o.rain,o.snow,'최저 체감 '+V(o.raw,'G')+'°','최대 풍속 '+V(o.raw,'H')+' m/s']
 const details='<div class="wxstats">'+metrics.map(v=>'<div>'+esc(v)+'</div>').join('')+'</div>'
 const source=anchor(o.long?'https://open-meteo.com/en/docs/ensemble-api':'https://open-meteo.com/','Open-Meteo')+(o.long?' · NOAA GFS '+o.count+'개 예측':'')+' · '+anchor('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')
 const stamp=new Date(o.stamp+9*3600000).toISOString().slice(5,16).replace('-','/').replace('T',' ')
 popup(o.city+' · '+o.label,'<div class="focuswx"><span class="wx-flag'+(o.long?' range':'')+'">'+label+'</span>'+wxSymbol(o.code)+'<h2>'+esc(o.desc)+'</h2><div class="degrees"><b>최고 '+esc(o.hi)+'</b><b>최저 '+esc(o.lo)+'</b></div></div>'+details+
  '<div class="wx-explain">'+description+'<small>'+stamp+' 확인<br>'+source+'</small></div>'+action)
}
function wxPending(id,kind,loading,message){
 return '<div class="wx-wait" role="status"><span>'+icon('cloud')+esc(message)+'</span>'+
  (message.includes('자동으로 다시')?'':loading?'<span class="wx-motion" aria-hidden="true"></span>':btn('wx-retry:'+id+':'+kind,icon('sync')+'다시 확인','text'))+'</div>'
}
function regionButtons(cities){
 return '<div class="wx-cities surface" role="group" aria-label="날씨 지역">'+cities.map(c=>{
  const chosen=c.id===weatherAssist.city
  return '<button type="button" data-a="wx-city:'+c.id+'" aria-pressed="'+chosen+'">'+(chosen?icon('pin'):'')+esc(c.name)+'</button>'
 }).join('')+'</div>'
}
function dailySection(){
 const period=weatherAssist.period
 const toggle=(text,selected,view)=>'<button type="button" aria-pressed="'+selected+'" data-a="wx-range:'+view+'">'+text+'</button>'
 const range=weatherAssist.hasDates?'<div class="wx-range" role="group" aria-label="예보 기간">'+toggle('14일 예보',!period,'daily')+toggle('여행 기간',period,'trip')+'</div>':'<h2>14일 예보</h2>'
 const heading='<div class="title wx-range-title">'+range+btn('overview','한눈에 보기','text')+'</div>'
 return heading+'<div class="wx-calendar">'+dailyCards()+'</div>'
}
function dailyCards(){
 const w=forecast(),period=weatherAssist.period,missing=w.find(o=>o.missing)
 if(!w.length||w.every(o=>o.missing))return wxPending(weatherAssist.city,missing?.kind||'regular',missing?.pending,missing?.hint||weatherAssist.label||'예보 갱신 대기 중')
 const extended=w.filter(o=>o.long),extra=extended.length?
  '<div class="wx-range-note"><span class="wx-flag range">장기 전망</span><span>'+esc(extended.map(o=>o.label.split(' ')[0]).join(', '))+' · 일반 예보가 나오면 자동으로 바뀌어요.</span></div>':''
 const grid='<div class="wxgrid'+(period?' wx-trip-grid':'')+'" style="--trip-days:'+Math.min(7,w.length)+'">'+w.map(dayWeather).join('')+'</div>'
 const hint='<div class="wxhint">'+btn('wxscroll:0',period?'‹ 처음':'‹ 첫 주')+'<small>날짜를 누르면 상세 예보가 열려요</small>'+btn('wxscroll:1',period?'마지막 ›':'둘째 주 ›')+'</div>'
 return grid+hint+extra
}
function hourlySection(){
 const t=weather(),r=t.rows,hours=t.nums.filter(n=>n>=57&&n<=80&&Number.isFinite(r[n].O?.num)&&Number.isFinite(r[n].Q?.num)).map(n=>r[n])
 const label=weatherAssist.label
 if(!hours.length)return title('시간별 예보')+wxPending(weatherAssist.city,'regular',label.includes('확인하고'),label||'예보를 기다리고 있어요')
 return '<div class="title"><h2>시간별 예보</h2><small>좌우로 넘겨 보세요 →</small></div><div class="chart"><div class="charttop">'+esc(V(r[28],'G'))+'</div>'+
  '<div class="spark-frame">'+spark(hours)+'</div>'+hourChart(hours)+'</div><div class="snowplan"><b>❄ 강설 예상 시각</b>'+['D','J','P'].map(k=>'<div>'+esc(V(r[37],k))+'</div>').join('')+'</div>'
}
function weatherCameras(t){
 const city=weatherAssist.selection().find(c=>c.id===weatherAssist.city)
 const cams=t.nums.filter(n=>n>=39&&n<53).flatMap(n=>Object.values(t.rows[n])).filter(c=>c.link&&/youtu\.be\/|youtube(?:-nocookie)?\.com\/|\.(mp4|webm|mov)(?:[?#]|$)/i.test(c.link))
 const local=cams.filter(c=>city&&c.v.includes(city.name))
 const extra=city?.id==='noboribetsu'&&local.length===0
 const content=local.map(c=>field(c)).join('')+(extra?mountainCamera.markup():'')
 if(!content)return ''
 const name=extra?'현지 카메라':'라이브 카메라'
 return '<section class="surface" id="live"><div class="title"><h2>'+name+'</h2>'+(local.length>1?btn('livegrid','모아 보기 '+icon('grid'),'text'):'')+'</div><div class="live">'+content+'</div></section>'
}
function sky(){
 const t=weatherTab()
 if(!t)return allTabs()
 const cities=weatherAssist.selection(),cams=weatherCameras(t)
 const hero=regionButtons(cities)+'<section class="wxhero" aria-live="polite" aria-atomic="true"></section>'
 const shortcuts='<div class="wxnav">'+btn('jump:daily','날짜별 예보')+btn('jump:hourly','시간별 그래프')+(cams?btn('jump:live','<i></i> '+(weatherAssist.city==='noboribetsu'?'카메라':'라이브')):'')+'</div>'
 const source='<p class="source">'+values(t.rows[26],'E')+'<br>'+anchor('https://open-meteo.com/','Open-Meteo')+' · '+anchor('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+
  '<br>현지 시각 기준 · 시간별 강설은 시트와 같은 구간으로 계산합니다. 장기 전망은 '+anchor('https://open-meteo.com/en/docs/ensemble-api','NOAA GFS 앙상블')+'을 종합한 값입니다.</p>'
 return hero+shortcuts+'<section class="surface" id="daily">'+dailySection()+'</section><section class="surface" id="hourly">'+hourlySection()+'</section>'+cams+source+rawButton(t)
}
function applyGridMode(){
 const grid=main.querySelector('.wxgrid'),mini=get('mini')!=='0'
 if(!grid)return
 grid.classList.toggle('mini',mini)
 const mode=main.querySelector('[data-a="overview"]')
 if(mode){mode.textContent=mini?'크게 보기':'한눈에 보기';mode.setAttribute('aria-pressed',String(!mini))}
}
function refreshWeatherDisplay(id){
 if(!tabs.length)return
 const focus=document.activeElement?.dataset.a
 if(page==='plan'){
  const area=main.querySelector('.wx-stops'),row=groups()[day]?.r
  if(area&&row){
   const content=document.createElement('template')
   content.innerHTML=stopWeather(row)
   const next=Array.from(content.content.children)
   if(area.children.length!==next.length)area.replaceChildren(...next)
   else next.forEach((el,i)=>{
    const prior=area.children[i]
    if(el.dataset.a!==prior.dataset.a||el.getAttribute('aria-label')!==prior.getAttribute('aria-label')||el.textContent!==prior.textContent)prior.replaceWith(el)
   })
  }
 }else if(page==='sky'&&weatherAssist.city===id){
  const hero=main.querySelector('.wxhero'),daily=main.querySelector('#daily'),hourly=main.querySelector('#hourly')
  if(!hero||!daily||!hourly)return
  const gx=daily.querySelector('.wxgrid')?.scrollLeft||0,hx=hourly.querySelector('.hourpan')?.scrollLeft||0
  delete hero.dataset.clock
  // Keep the controls mounted while weather arrives, including between touch down and release.
  daily.querySelector('.wx-calendar').innerHTML=dailyCards()
  hourly.innerHTML=hourlySection()
  applyGridMode()
  if(gx&&daily.querySelector('.wxgrid'))daily.querySelector('.wxgrid').scrollLeft=gx
  if(hx&&hourly.querySelector('.hourpan'))hourly.querySelector('.hourpan').scrollLeft=hx
 }
 atmosphere.refresh()
 if(focus&&focus.startsWith('wx-')&&document.activeElement===document.body)Array.from(main.querySelectorAll('[data-a]')).find(el=>el.dataset.a===focus)?.focus({preventScroll:true})
}
function weatherAction(a,v,keyboard){
 if(a==='wx-city'||a==='wx-open'){
  if(a==='wx-city'&&v===weatherAssist.city)return
  if(a==='wx-open')weatherAssist.changePeriod(true)
  if(!weatherAssist.pick(v))return
  modal.close()
  page='sky';render(true)
  if(keyboard)main.querySelector('.wx-cities [aria-pressed="true"]')?.focus({preventScroll:true})
 }else if(a==='wx-range'){
  if((v==='trip')===weatherAssist.period)return
  weatherAssist.changePeriod(v==='trip')
  main.querySelectorAll('.wx-range button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.a==='wx-range:'+v)))
  main.querySelector('#daily .wx-calendar').innerHTML=dailyCards()
  applyGridMode()
  if(keyboard)main.querySelector('.wx-range [aria-pressed="true"]')?.focus({preventScroll:true})
 }else if(a==='wx-detail'){
  const [id,d]=v.split(':')
  forecastDetail(weatherAssist.lookup(id,Number(d)),true)
 }else if(a==='wx-retry'){
  const [id,k]=v.split(':')
  weatherAssist.retry(id,k)
 }else if(a==='wx-camera')mountainCamera.retry()
}


// The public JMA camera publishes time-stamped stills. Read the newest filename
// only, never insert markup or execute anything supplied by the camera index.
const mountainCamera=(()=>{
 const base='https://www.data.jma.go.jp/vois/data/obs/'
 const url=base+'volcam/volcam.php?VC=11102'
 let observer,element,controller,visible=false,last=0,snapshot
 const markup=()=>'<figure class="jma-camera"><figcaption><b>지옥계곡</b><span class="wx-capture">최근 사진 확인 중</span></figcaption><div class="wx-still"></div></figure><small class="wx-camera-credit">출처 · '+anchor(url,'일본 기상청')+' 〈굿타라 지옥계곡〉 · 정지 사진</small>'
 function display(el,item){
  const box=el.querySelector('.wx-still')
  const img=new Image()
  img.alt='지옥계곡 현지 카메라 '+item.label;img.decoding='async';img.referrerPolicy='no-referrer'
  img.onload=()=>{
   if(element!==el)return
   box.replaceChildren(img)
   el.querySelector('.wx-capture').textContent=item.label+' 촬영'
   snapshot=item
  }
  img.onerror=()=>{if(element===el)fail(el)}
  img.src=item.src
 }
 function fail(el){
  if(el.querySelector('img'))return
  el.querySelector('.wx-capture').textContent='사진을 불러오지 못했어요'
  el.querySelector('.wx-still').innerHTML=btn('wx-camera',icon('sync')+'다시 확인','text')
 }
 async function load(){
  const el=element
  if(!el||!visible||document.hidden||controller||Date.now()-last<120000)return
  if(!navigator.onLine){fail(el);return}
  last=Date.now()
  const ctrl=controller=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),10000)
  try{
   const res=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal})
   if(!res.ok)throw Error('camera')
   const match=(await res.text()).match(/file_array\[0\]\s*=\s*["']\.\.\/camera\/111_82002CEC\/(\d{14})\.jpg["']/)
   if(!match)throw Error('camera')
   const s=match[1],src=base+'camera/111_82002CEC/'+s+'.jpg'
   if(element===el&&el.querySelector('img')?.src!==src)display(el,{src,label:s.slice(4,6)+'/'+s.slice(6,8)+' '+s.slice(8,10)+':'+s.slice(10,12)})
  }catch{if(element===el)fail(el)}
  finally{clearTimeout(timeout);if(controller===ctrl)controller=null}
 }
 function bind(){
  const el=main.querySelector('.jma-camera')
  if(el===element)return
  observer?.disconnect()
  controller?.abort();controller=null
  element=el;visible=false
  if(!el)return
  if(snapshot)display(el,snapshot)
  else last=0
  if('IntersectionObserver' in window){
   observer=new IntersectionObserver(entries=>{
    if(element!==el)return
    visible=entries[0].isIntersecting
    if(visible)load()
   },{rootMargin:'320px'})
   observer.observe(el)
  }else{visible=true;load()}
 }
 setInterval(load,60000)
 document.addEventListener('visibilitychange',load)
 window.addEventListener('online',load)
 return {markup,bind,retry(){last=0;load()}}
})()
