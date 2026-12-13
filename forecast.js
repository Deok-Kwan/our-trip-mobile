'use strict'
// The worksheet uses Open-Meteo's non-commercial endpoint. When its IMPORTDATA
// cells are empty, read the same city and units. No arbitrary formula URL is run.
// The presentation layer is independent of the original sheet and its raw cells.
const weatherAssist=(()=>{
 const api='https://api.open-meteo.com/v1/forecast'
 const dailyKeys=['weather_code','temperature_2m_max','temperature_2m_min','precipitation_probability_max','snowfall_sum','apparent_temperature_min','wind_speed_10m_max']
 const hourlyKeys=['weather_code','temperature_2m','apparent_temperature','precipitation_probability','snowfall','wind_speed_10m','is_day']
 const hour=3600000,day=24*hour,now=()=>Math.floor((Date.now()+9*hour)/hour)+25569*24
 const local=ms=>new Date(ms+9*hour).toISOString()
 const pad=n=>String(n).padStart(2,'0')
 const dateAt=slot=>new Date((slot-25569*24)*hour)
 const dateText=d=>(d.getUTCMonth()+1)+'/'+d.getUTCDate()
 const clock=slot=>dateText(dateAt(slot))+' '+pad(slot%24)+'시'
 let state
 function origin(t){
  const formula=t?.cells?.A53?.f||''
  const pair=formula.replace(/"\s*&\s*"/g,'').match(/https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=(-?\d{1,2}(?:\.\d{1,7})?)&longitude=(-?\d{1,3}(?:\.\d{1,7})?)(?:&|")/i)
  if(!pair||Math.abs(+pair[1])>90||Math.abs(+pair[2])>180)return ''
  return 'latitude='+Number(pair[1])+'&longitude='+Number(pair[2])
 }
 function numbers(a){return Array.isArray(a)&&a.length===8&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<1e7)}
 const complete=(list,n)=>Array.isArray(list)&&list.length>=n&&list.every(numbers)
 function cached(c){
  try{
   const data=JSON.parse(tripLink.get(c.storage))
   if(data?.city===c.city&&data.stamp<=Date.now()+300000&&Date.now()-data.stamp<day&&complete(data.days,14)&&complete(data.hours,24))return data
  }catch{}
 }
 function save(c,v){
  if(!v||!complete(v.days,14)||!complete(v.hours,24))return
  v.city=c.city
  c.last=v
  tripLink.set(c.storage,JSON.stringify(v))
 }
 function sourceValues(t){
  const extract=(cols,count)=>Array.from({length:count},(_,i)=>Array.from(cols,k=>t.rows[57+i]?.[k]?.num))
  const days=extract('ABCDEFGH',14),hours=extract('OPQRSTUV',24)
  if(complete(hours,24))for(const row of hours)row[0]=Math.round(row[0]*24)
  return {days,hours}
 }
 function decode(data,city){
  if(data?.utc_offset_seconds!==32400||!data.daily||!data.hourly)throw Error('zone')
  const extract=(section,keys,isDay)=>section.time.map((t,i)=>{
   const num=Date.parse(t+(isDay?'T00:00':'')+'Z')/(isDay?day:hour)+25569*(isDay?1:24)
   return [num,...keys.map(k=>section[k][i])]
  })
  const days=extract(data.daily,dailyKeys,true),series=extract(data.hourly,hourlyKeys,false)
  if(!complete(days,14)||!complete(series,25)||!series.every((a,i)=>a[0]===series[0][0]+i))throw Error('forecast')
  if(!days.every((a,i)=>a[0]===days[0][0]+i)||days[0][0]!==Math.floor(now()/24))throw Error('date')
  // The sheet labels an interval by its opening hour. Precipitation and snow
  // for that interval are reported at its end. Match the sheet's O53 formula.
  const hours=series.slice(0,-1).map(([slot,code,temp,feel,,,wind,sun],i)=>{
   const next=series[i+1]
   return [slot,code>=51||next[1]>=51?next[1]:code,temp,feel,next[4],next[5],wind,sun]
  })
  if(!hours.some(a=>a[0]===now()))throw Error('expired')
  return {city,stamp:Date.now(),days,hours,direct:true}
 }
 function snowSummary(hours,next){
  const wet=hours.filter(r=>r[5]>0),first=Math.floor(hours[0][0]/24),today=Math.floor(now()/24)
  const tag=n=>n===today?'오늘':n===today+1?'내일':dateText(dateAt(n*24))
  const ranges=[first,first+1].map(n=>{
   const rows=hours.filter(r=>Math.floor(r[0]/24)===n)
   const spans=[]
   for(const r of rows.filter(r=>r[5]>0)){
    const h=r[0]%24,last=spans.at(-1)
    if(last&&last[1]===h)last[1]++
    else spans.push([h,h+1])
   }
   if(!rows.length)return tag(n)+' 예보 범위 밖'
   const more=rows.at(-1)===hours.at(-1)&&rows.at(-1)[5]>0&&next?.[5]>0
   return tag(n)+' '+(spans.length?spans.map(([a,b])=>pad(a)+'~'+pad(b)+'시').join(', ')+(more?' (이후에도 눈)':''):n===today?'남은 시간 강설 없음':'강설 없음')
  })
  const peak=Math.max(0,...wet.map(a=>a[5]))
  if(!peak)return [...ranges,'24시간 강설 없음']
  const hits=wet.filter(a=>a[5]===peak).map(a=>a[0])
  const d=Math.floor(hits[0]/24)
  const suffix=hits.length===2&&d===Math.floor(hits[1]/24)?'·'+pad(hits[1]%24)+'시':hits.length>1?' 외 '+(hits.length-1)+'회':''
  return [...ranges,'최대 '+tag(d)+' '+pad(hits[0]%24)+'시'+suffix+' / '+peak.toFixed(2)+' cm']
 }
 function build(raw,data,needDays,needHours){
  const rows={...raw.rows}
  function put(n,k,v,num){
   if(rows[n]===raw.rows[n])rows[n]={...rows[n]}
   rows[n][k]={ref:k+n,n,col:k,v:String(v),...(Number.isFinite(num)?{num}:{})}
  }
  function putNumbers(n,cols,nums){
   Array.from(cols).forEach((k,i)=>put(n,k,nums[i],nums[i]))
  }
  const describe=code=>V(raw.rows[raw.nums.find(n=>raw.rows[n].K?.num===code)],'L')||'예보'
  const dates=new Set(groups().map(g=>md(V(g.r,'B'))))
  const today=Math.floor(now()/24)
  if(needDays)data.days.slice(0,14).forEach((values,i)=>{
   const [date,code,high,low,prob,snow]=values
   const d=dateAt(date*24),weekday='일월화수목금토'[d.getUTCDay()]
   const label=dateText(d),flag=date===today?'오늘':dates.has(label)?'여행':''
   const n=i<7?4:15,k='BEHKNQT'[i%7]
   putNumbers(57+i,'ABCDEFGH',values)
   put(57+i,'A',d.toISOString().slice(0,10),date)
   put(n,k,label+' '+weekday+(flag?'  ·  '+flag:''))
   put(n+4,k,describe(code))
   put(n+6,k,high.toFixed(1)+'°')
   put(n+6,String.fromCharCode(k.charCodeAt(0)+1),low.toFixed(1)+'°')
   put(n+7,k,'강수  '+Math.round(prob)+'%')
   put(n+9,k,'강설  '+(snow===0?'0':snow<.05?'<0.1':(Math.round(snow*10)/10).toFixed(1))+' cm')
  })
  if(needHours){
   const index=data.hours.findIndex(a=>a[0]===now())
   const offset=Math.min(Math.max(index,0),data.hours.length-24)
   const hours=data.hours.slice(offset,offset+24)
   hours.forEach((values,i)=>{
    const [slot,...rest]=values
    putNumbers(57+i,'OPQRSTUV',[slot/24,...rest])
    put(57+i,'O',dateAt(slot).toISOString().slice(0,16).replace('T',' '),slot/24)
   })
   put(28,'G',clock(hours[0][0])+' ~ '+clock(hours.at(-1)[0]+1)+' · 강설 '+hours.reduce((n,a)=>n+a[5],0).toFixed(2)+' cm')
   put(28,'P','기준 '+pad(hours[0][0]%24)+':00 / '+describe(hours[0][1])+' '+hours[0][2]+'°')
   snowSummary(hours,data.hours[offset+24]).forEach((s,i)=>put(37,'DJP'[i],s))
  }
  const coords=origin(raw).match(/-?[\d.]+/g)
  if(coords){put(54,'A',coords[0],+coords[0]);put(54,'B',coords[1],+coords[1])}
  put(27,'A','시트 갱신 대기 중 · 마지막으로 확인한 예보를 표시합니다. 먼 날짜의 예보는 달라질 수 있어요.')
  return {...raw,rows,nums:Object.keys(rows).map(Number)}
 }
 function repaint(){
  if((page==='sky'||page==='plan')&&tabs.length)render()
  else atmosphere.refresh()
 }
 async function fetchValues(c){
  if(c.running||!navigator.onLine||document.hidden||Date.now()-c.tried<5*60000)return
  c.tried=Date.now()
  const ctrl=c.running=new AbortController(),timer=setTimeout(()=>ctrl.abort(),13000)
  const url=api+'?'+c.city+'&daily='+dailyKeys.join(',')+'&hourly='+hourlyKeys.join(',')+'&timezone=Asia%2FTokyo&wind_speed_unit=ms&forecast_days=14&forecast_hours=49'
  try{
   const r=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal})
   if(!r.ok)throw Error('weather')
   const v=decode(await r.json(),c.city)
   if(state!==c||!c.need)return
   save(c,v);apply(c)
   repaint()
  }catch{
   if(state===c&&!c.last&&c.need){c.label='예보 제공처 응답 대기 중';repaint()}
  }finally{clearTimeout(timer);c.running=null}
 }
 function apply(c){
  const slot=c.slot=now(),t=c.raw,{days,hours}=sourceValues(t)
  const needDays=!complete(days,14)||days[0][0]!==Math.floor(slot/24)
  const needHours=!complete(hours,24)||!hours.some(h=>h[0]===slot)
  c.need=needDays||needHours
  c.view=t;c.label=''
  if(!c.need){
   save(c,{stamp:c.stamp,days,hours,direct:false})
   return
  }
  const data=c.last
  let current=false
  if(data&&Date.now()-data.stamp<day){
   c.view=build(t,data,needDays,needHours)
   const source=local(data.stamp)
   current=data.direct&&Math.floor((data.stamp+9*hour)/hour)+25569*24===slot
   c.label=(current&&navigator.onLine?'Open-Meteo':'저장 예보')+' · '+source.slice(5,10).replace('-','/')+' '+source.slice(11,16)+' 기준'
  }else{
   c.last=null
   c.label=navigator.onLine?'예보를 확인하고 있어요':'인터넷 연결 후 예보를 확인하세요'
  }
  if(!current)fetchValues(c)
 }
 function attach(book,t,stamp){
  const city=origin(t)
  if(!city||!book){detach();return}
  const storage='weather-display-v1-'+book
  if(state?.storage!==storage||state.city!==city){
   state?.running?.abort()
   state={city,storage,tried:0}
   state.last=cached(state)
  }
  state.raw=t;state.stamp=stamp
  apply(state)
 }
 function detach(erase=false){
  if(erase&&state)tripLink.set(state.storage,'')
  state?.running?.abort();state=null
 }
 function refresh(){
  const c=state
  if(!c||document.hidden)return
  if(c.slot!==now()){
   apply(c)
   repaint()
  }else if(c.need&&(!c.last?.direct||Date.now()-c.last.stamp>=hour))fetchValues(c)
 }
 window.addEventListener('offline',()=>{if(state?.need){apply(state);repaint()}})
 window.addEventListener('online',()=>{
  if(state?.need){state.tried=0;apply(state);repaint()}
  else refresh()
 })
 document.addEventListener('visibilitychange',refresh)
 setInterval(refresh,60000)
 return {attach,detach,refresh,view:t=>state?.raw===t&&state?state.view:t,get label(){return state?.label||''}}
})()
