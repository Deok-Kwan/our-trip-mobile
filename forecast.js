'use strict'
// Request public city forecasts in standard windows relative to the current date.
// No sheet link, itinerary, traveler's identity or device location is sent.
const weatherAssist=(()=>{
 const api='https://api.open-meteo.com/v1/forecast'
 const ensemble='https://ensemble-api.open-meteo.com/v1/ensemble'
 const dailyKeys=['weather_code','temperature_2m_max','temperature_2m_min','precipitation_probability_max','snowfall_sum','apparent_temperature_min','wind_speed_10m_max']
 const hourlyKeys=['weather_code','temperature_2m','apparent_temperature','precipitation_probability','snowfall','wind_speed_10m','is_day']
 const longKeys=dailyKeys.map(k=>k==='precipitation_probability_max'?'precipitation_sum':k)
 const hour=3600000,dayMs=24*hour,now=()=>Math.floor((Date.now()+9*hour)/hour)+25569*24
 const today=()=>Math.floor(now()/24)
 const local=ms=>new Date(ms+9*hour).toISOString()
 const pad=n=>String(n).padStart(2,'0')
 const dateAt=slot=>new Date((slot-25569*24)*hour)
 const dateText=d=>(d.getUTCMonth()+1)+'/'+d.getUTCDate()
 const clock=slot=>dateText(dateAt(slot))+' '+pad(slot%24)+'시'
 const shortTime=stamp=>local(stamp).slice(5,16).replace('-','/').replace('T',' ')
 const coords=(lat,lon)=>'latitude='+lat+'&longitude='+lon
 // Public city centres. The primary city and the order of the stops come from the workbook.
 const places=[
  ['otaru','오타루',43.18944,141.00221,'JP'],
  ['noboribetsu','노보리베츠',42.45215,141.17914,'JP'],
  ['busan','부산',35.10168,129.03004,'KR'],
  ['pohang','포항',36.02917,129.3648,'KR']
 ]
 let state
 function origin(t){
  const formula=t?.cells?.A53?.f||''
  const pair=formula.replace(/"\s*&\s*"/g,'').match(/https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=(-?\d{1,2}(?:\.\d{1,7})?)&longitude=(-?\d{1,3}(?:\.\d{1,7})?)(?:&|")/i)
  if(!pair||Math.abs(+pair[1])>90||Math.abs(+pair[2])>180)return ''
  return coords(Number(pair[1]),Number(pair[2]))
 }
 const numbers=a=>Array.isArray(a)&&a.length===8&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<1e7)
 const complete=(list,n)=>Array.isArray(list)&&list.length>=n&&list.every(numbers)
 const consecutive=rows=>rows.every((a,i)=>a[0]===rows[0][0]+i)
 const stampOK=d=>Number.isFinite(d?.stamp)&&d.stamp<=Date.now()+300000&&Date.now()-d.stamp<dayMs
 const inWindow=(d,hours=1)=>stampOK(d)&&Date.now()-d.stamp<hours*hour
 const accepts=(c,k,v)=>v?.city===c.coords&&stampOK(v)&&complete(v.days,1)&&
  (k==='long'?v.counts?.length===v.days.length&&v.counts.every(n=>Number.isInteger(n)&&n>=16&&n<=31):
   (c.country==='KR'||complete(v.hours,24)&&consecutive(v.hours)))
 function cacheKey(c,k){return c.storage+'-'+k}
 function readCache(c,k){
  try{
   const value=JSON.parse(tripLink.get(cacheKey(c,k)))
   if(accepts(c,k,value))return value
  }catch{}
 }
 function save(c,k,data){
  c[k]=data
  tripLink.set(cacheKey(c,k),JSON.stringify(data))
 }
 function makeCity(book,id,name,city,country){
  const c={id,name,coords:city,country,storage:'wx-view-v2-'+book+'-'+id,running:{},tried:{},error:{}}
  for(const k of ['regular','long'])c[k]=readCache(c,k)
  if(id==='home'&&!c.regular){
   try{
    const old=JSON.parse(tripLink.get('weather-display-v1-'+book))
    if(accepts(c,'regular',old))c.regular=old
   }catch{}
  }
  return c
 }
 function sourceValues(t){
  const extract=(cols,count)=>Array.from({length:count},(_,i)=>Array.from(cols,k=>t.rows[57+i]?.[k]?.num))
  const days=extract('ABCDEFGH',14),hours=extract('OPQRSTUV',24)
  if(complete(hours,24))for(const row of hours)row[0]=Math.round(row[0]*24)
  return {days:complete(days,14)&&consecutive(days)?days:[],hours:complete(hours,24)&&consecutive(hours)?hours:[]}
 }
 // A date, including the year, is the key. Handle itineraries that cross New Year.
 function datedStops(){
  const start=V(trip()?.rows[1],'E').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/)
  let year=+(start?.[1]||local(Date.now()).slice(0,4)),month=+(start?.[2]||0)
  return groups().map(({r})=>{
   const text=V(r,'B'),parts=md(text)?.split('/').map(Number)
   if(!parts)return {r,date:null}
   const [m,d]=parts,explicit=text.match(/\d{4}/)
   if(explicit)year=+explicit[0]
   else if(month-m>=6)year++
   month=m
   const ms=Date.UTC(year,m-1,d)
   return {r,date:new Date(ms).getUTCMonth()===m-1?ms/dayMs+25569:null}
  })
 }
 function daySerial(str){
  if(!/^\d{4}-\d\d-\d\d$/.test(str))return NaN
  return Date.parse(str+'T00:00Z')/dayMs+25569
 }
 function decode(data,c){
  if(data?.utc_offset_seconds!==32400||!Array.isArray(data.daily?.time))throw Error('zone')
  const days=data.daily.time.map((s,i)=>[daySerial(s),...dailyKeys.map(k=>data.daily[k]?.[i])])
  if(!days.some(a=>a[0]===today())||!consecutive(days))throw Error('date')
  const hours=[]
  if(c.country!=='KR'){
   const series=data.hourly?.time?.map((t,i)=>[Date.parse(t+'Z')/hour+25569*24,...hourlyKeys.map(k=>data.hourly[k]?.[i])])
   if(!complete(series,25)||!consecutive(series))throw Error('hours')
   // The visible hour names the start of the interval. The service reports
   // precipitation and snowfall at the end, as in the original O53 formula.
   for(let i=0;i<series.length-1;i++){
    const [slot,code,temp,feel,,,wind,sun]=series[i],next=series[i+1]
    hours.push([slot,code>=51||next[1]>=51?next[1]:code,temp,feel,next[4],next[5],wind,sun])
   }
   if(!hours.some(a=>a[0]===now()))throw Error('expired')
  }
  const valid=days.filter(numbers)
  if(!valid.length)throw Error('days')
  return {city:c.coords,stamp:Date.now(),days:valid,hours,direct:true}
 }
 function median(rows,index){
  const values=rows.map(a=>a[index]).sort((a,b)=>a-b)
  const mid=Math.floor(values.length/2)
  return values.length%2?values[mid]:(values[mid]+values[mid-1])/2
 }
 // Reduce the ensemble locally. A long-range outlook is never used as
 // an hourly prediction or as the current observation.
 function decodeLong(j,c){
  const d=j?.daily,days=[],counts=[]
  if(j?.utc_offset_seconds!==32400||!Array.isArray(d?.time))throw Error('zone')
  const members=Object.keys(d).filter(k=>/^weather_code(?:_member\d{2})?$/.test(k)).map(k=>k.slice('weather_code'.length))
  if(members.length>31)throw Error('members')
  d.time.forEach((t,i)=>{
   const date=daySerial(t)
   if(!Number.isFinite(date)||date<today()+16)return
   const rows=members.map(suffix=>[date,...longKeys.map(k=>d[k+suffix]?.[i])]).filter(numbers)
   if(rows.length<16)return
   const votes=new Map()
   for(const row of rows)votes.set(row[1],(votes.get(row[1])||0)+1)
   const code=Array.from(votes).sort((a,b)=>b[1]-a[1])[0][0]
   const wet=Math.round(100*rows.filter(row=>row[4]>=.1).length/rows.length)
   days.push([date,code,median(rows,2),median(rows,3),wet,median(rows,5),median(rows,6),median(rows,7)])
   counts.push(rows.length)
  })
  if(days.length<1)throw Error('outlook')
  return {city:c.coords,stamp:Date.now(),days,counts}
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

 function description(code){
  const t=state.raw
  return V(t.rows[t.nums.find(n=>t.rows[n].K?.num===code)],'L')||'예보'
 }
 function regular(c,date){
  const sheet=c.id==='home'&&state.source.days.find(a=>a[0]===date)
  if(sheet&&state.source.days[0][0]===today())return {row:sheet,sheet:true,stamp:state.stamp}
  const api=stampOK(c.regular)&&c.regular.days.find(a=>a[0]===date)
  if(api)return {row:api,stamp:c.regular.stamp}
  if(sheet&&Date.now()-state.stamp<dayMs)return {row:sheet,sheet:true,stamp:state.stamp}
 }
 const formatDay=d=>dateText(d)+' '+'일월화수목금토'[d.getUTCDay()]
 function status(c,k,date){
  if(date!=null&&date>today()+34)return dateText(dateAt((date-34)*24))+'부터 전망 제공'
  if(date!=null&&date<today()-7)return '지난 여행 날짜예요'
  if(!navigator.onLine)return '연결 후 다시 확인해 주세요'
  if(c.running[k])return k==='long'?'장기 전망 확인 중':'예보를 확인하고 있어요'
  if(limited(k))return shortTime(state.limits[k].end).slice(6)+'에 자동으로 다시 확인해요'
  if(c.error[k])return '예보를 불러오지 못했어요'
  return '예보 갱신 대기 중'
 }
 function record(c,date){
  const d=dateAt(date*24),label=formatDay(d)
  const flag=date===today()?'오늘':state.dates.includes(date)?'여행':''
  const base={city:c.name,id:c.id,serial:date,date:label+(flag?' · '+flag:''),label,flag}
  const normal=regular(c,date),ext=stampOK(c.long)?c.long.days.findIndex(a=>a[0]===date):-1
  // Wait for the ordinary forecast for nearby dates, even if the ensemble arrived first.
  const long=!normal&&ext>=0
  const info=normal?.row||(long&&c.long.days[ext])
  if(!info){
   const kind=date>today()+15?'long':'regular'
   return {...base,missing:true,kind,pending:!!c.running[kind],waiting:limited(kind),hint:status(c,kind,date)}
  }
  const [,code,high,low,prob,snow,feel,wind]=info
  const when=normal?.stamp||c.long.stamp
  const stale=!navigator.onLine||Date.now()-when>(long?6:1)*hour
  const snowText=snow===0?'0':snow<.05?'<0.1':(Math.round(snow*10)/10).toFixed(1)
  const cell=(v,digits)=>({num:v,v:String(Number(v.toFixed(digits)))})
  const o={...base,code,desc:description(code),hi:high.toFixed(1)+'°',lo:low.toFixed(1)+'°',prob,
   rain:'강수 '+Math.round(prob)+'%',snow:'강설 '+snowText+' cm',raw:{G:cell(feel,1),H:cell(wind,2)},
   fromSheet:!!normal?.sheet,stamp:when,stale,long,count:long?c.long.counts[ext]:0}
  // Keep the author's display text for normal daily tiles from the worksheet.
  if(normal?.sheet){
   const i=state.source.days.indexOf(info),n=i<7?4:15,k='BEHKNQT'[i%7],r=state.raw.rows
   const val=(offset,field=k)=>V(r[n+offset],field)
   if(md(val(0))===md(label)){
    o.desc=val(4)||o.desc
    o.hi=val(6)||o.hi
    o.lo=val(6,String.fromCharCode(k.charCodeAt(0)+1))||o.lo
    o.rain=val(7)||o.rain
    o.snow=val(9)||o.snow
   }
  }
  return o
 }
 function build(c,series){
  const raw=state.raw,rows={...raw.rows}
  function put(n,k,v,num){
   if(rows[n]===raw.rows[n])rows[n]={...rows[n]}
   rows[n][k]={ref:k+n,n,col:k,v:String(v),...(Number.isFinite(num)?{num}:{})}
  }
  function putNumbers(n,cols,nums){
   Array.from(cols).forEach((k,i)=>put(n,k,nums[i],nums[i]))
  }
  const points=c.coords.match(/-?[\d.]+/g)
  if(points){put(54,'A',points[0],+points[0]);put(54,'B',points[1],+points[1])}
  for(let i=0;i<14;i++){
   const values=regular(c,today()+i)?.row
   const line=57+i
   if(values){
    putNumbers(line,'ABCDEFGH',values)
    put(line,'A',dateAt(values[0]*24).toISOString().slice(0,10),values[0])
   }else for(const k of 'ABCDEFGH')put(line,k,'')
  }
  let index=series.findIndex(a=>a[0]===now())
  const offset=Math.max(0,Math.min(index,series.length-24))
  const hours=series.slice(offset,offset+24)
  for(let i=0;i<24;i++){
   if(!hours[i]){
    for(const k of 'OPQRSTUV')put(57+i,k,'')
    continue
   }
   const [slot,...rest]=hours[i]
   putNumbers(57+i,'OPQRSTUV',[slot/24,...rest])
   put(57+i,'O',dateAt(slot).toISOString().slice(0,16).replace('T',' '),slot/24)
  }
  if(hours.length){
   put(28,'G',clock(hours[0][0])+' ~ '+clock(hours.at(-1)[0]+1)+' · 강설 '+hours.reduce((n,a)=>n+a[5],0).toFixed(2)+' cm')
   put(28,'P','기준 '+pad(hours[0][0]%24)+':00 / '+description(hours[0][1])+' '+hours[0][2]+'°')
   snowSummary(hours,series[offset+24]).forEach((s,i)=>put(37,'DJP'[i],s))
  }else{
   put(28,'P','');put(28,'G','')
   for(const k of 'DJP')put(37,k,'')
  }
  put(27,'A','먼 날짜의 예보는 바뀔 수 있어요.')
  return {...raw,name:c.name+' 날씨',rows,nums:Object.keys(rows).map(Number).sort((a,b)=>a-b)}
 }
 function apply(c){
  if(c.country==='KR')return
  const home=c.id==='home',sheet=state.source,slot=now()
  const fromSheet=home&&sheet.hours.some(a=>a[0]===slot)
  const daysOK=home&&sheet.days[0]?.[0]===today()
  const cached=stampOK(c.regular)?c.regular:null
  const hours=fromSheet?sheet.hours:cached?.hours||(home&&Date.now()-state.stamp<dayMs?sheet.hours:[])
  c.fromSheet=fromSheet&&daysOK
  c.view=c.fromSheet?state.raw:build(c,hours)
  c.label=''
  if(!hours.length)c.label=status(c,'regular')
  else if(!c.fromSheet||!navigator.onLine){
   const when=fromSheet?state.stamp:cached?.stamp||state.stamp
   const fresh=navigator.onLine&&Date.now()-when<hour&&hours.some(a=>a[0]===slot)
   c.label=(fresh?'Open-Meteo':'저장 예보')+' · '+shortTime(when)+' 기준'
  }
 }
 function active(){return state?.cities.get(page==='sky'?state.chosen:'home')}
 function longDates(){return state.dates.filter(d=>d>today()+15&&d<=today()+34)}
 function fetchNeeded(c,k){
  if(k==='long')return !inWindow(c.long,6)||longDates().some(d=>!c.long.days.some(a=>a[0]===d))
  const v=c.regular
  return !inWindow(v)||!v.days.some(a=>a[0]===today()+15)||
   (c.country!=='KR'&&!v.hours.some(a=>a[0]===now()))
 }
 function requestURL(c,k){
  const shared=c.coords+'&timezone=Asia%2F'+(c.country==='KR'?'Seoul':'Tokyo')+'&wind_speed_unit=ms'
  if(k==='long'){
   // Only request the weeks beyond the standard forecast. All 31 members
   // use the same rolling window, regardless of the chosen city or date.
   const iso=offset=>dateAt((today()+offset)*24).toISOString().slice(0,10)
   const furthest=Math.max(16,...longDates().map(d=>d-today()))
   const end=furthest<=22?22:furthest<=29?29:34
   return ensemble+'?'+shared+'&models=gfs05&daily='+longKeys.join(',')+'&start_date='+iso(16)+'&end_date='+iso(end)
  }
  return api+'?'+shared+'&daily='+dailyKeys.join(',')+'&forecast_days=16'+
   (c.country==='KR'?'':'&hourly='+hourlyKeys.join(',')+'&forecast_hours=49')+
   (state.dates.some(d=>d<today()&&d>=today()-7)?'&past_days=7':'')
 }
 function notify(c,kind){
  if(!state||state.cities.get(c.id)!==c||!tabs.length)return
  if(c===active()||page==='plan')refreshWeatherDisplay(c.id,kind)
 }
 function limited(k){return !!state?.limits[k]&&state.limits[k].end>Date.now()}
 // One cooldown per endpoint. Switching cities must not repeat requests
 // while the provider asks us to wait. Only retry views still on screen.
 async function pauseRequests(current,k,response){
  const header=response.headers.get('retry-after')||''
  const reason=String((await response.json().catch(()=>null))?.reason||'')
  if(current!==state)return
  const fallback=/day|daily/i.test(reason)?dayMs:/hour/i.test(reason)?hour:65000
  const wait=/^\d+$/.test(header)?Number(header)*1000:Date.parse(header)-Date.now()
  const end=Date.now()+Math.max(1000,Number.isFinite(wait)?wait:fallback)
  if(current.limits[k]?.end>=end)return
  clearTimeout(current.limits[k]?.timer)
  const timer=setTimeout(()=>{
   if(current!==state)return
   delete current.limits[k]
   for(const city of current.cities.values())if(city.error[k])delete city.tried[k]
   if(!document.hidden&&navigator.onLine){refresh();notify(active())}
  },Math.min(2147483000,end-Date.now()+50))
  current.limits[k]={end,timer}
 }
 async function retrieve(c,k,force=false){
  const current=state
  if(!current||c.running[k]||!navigator.onLine||document.hidden||limited(k))return
  if(!force&&(!fetchNeeded(c,k)||Date.now()-(c.tried[k]||0)<5*60000))return
  if(force&&!c.error[k]&&Date.now()-(c.tried[k]||0)<2500)return
  c.tried[k]=Date.now();c.error[k]=false
  const ctrl=c.running[k]=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000)
  if(k==='regular')apply(c)
  try{
   const response=await fetch(requestURL(c,k),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal})
   if(response.status===429)await pauseRequests(current,k,response)
   if(!response.ok)throw Error('weather')
   const obj=await response.json()
   if(state!==current||c.running[k]!==ctrl)return
   const data=k==='regular'?decode(obj,c):decodeLong(obj,c)
   if(!accepts(c,k,data))throw Error('data')
   save(c,k,data)
  }catch{c.error[k]=true}
  finally{
   clearTimeout(timer)
   if(current===state&&c.running[k]===ctrl){
    delete c.running[k]
    if(k==='regular')apply(c)
    notify(c,k)
   }
  }
 }

 function ensure(c,dates,includeCurrent=false){
  if(!c)return
  const normal=dates.filter(d=>d>=today()-7&&d<=today()+15)
  if((includeCurrent&&!c.fromSheet)||normal.some(d=>!regular(c,d)?.sheet))retrieve(c,'regular')
  if(dates.some(d=>d>today()+15&&d<=today()+34))retrieve(c,'long')
 }
 function pick(id){
  const c=state?.cities.get(id)
  if(!c||c.country!=='JP')return false
  state.chosen=id
  apply(c)
  ensure(c,state.period?state.dates:[],true)
  return true
 }
 function selection(){return Array.from(state?.cities.values()||[]).filter(c=>c.country==='JP')}
 function daily(){
  if(!state)return []
  const c=active(),dates=state.period?state.dates:Array.from({length:14},(_,i)=>today()+i)
  ensure(c,dates,true)
  return dates.map(d=>record(c,d))
 }
 function citiesFor(r){
  const route=V(r,'D').replaceAll('베쓰','베츠')
  const found=Array.from(state.cities.values()).filter(c=>c.name&&route.includes(c.name))
   .sort((a,b)=>route.indexOf(a.name)-route.indexOf(b.name))
  if(!found.length)return [state.cities.get('home')]
  const first=found[0],last=found.at(-1)
  // Keep arrival day focused on the Japanese destination. For transfers
  // within Japan and for the return journey show both ends in route order.
  if(found.length>1&&(first.country===last.country||last.country==='KR'))return [first,last]
  return [last]
 }
 function forStop(r){
  if(!state)return []
  const date=state.stops.find(s=>s.r===r)?.date
  if(!date)return []
  return citiesFor(r).map(c=>{
   ensure(c,[date])
   return record(c,date)
  })
 }
 function attach(book,t,stamp){
  const city=origin(t)
  if(!city||!book){detach();return}
  const name=t.name.replace(/\s*날씨.*$/,'').trim()
  if(state?.book!==book||state.origin!==city||state.cities.get('home').name!==name){
   detach()
   const home=makeCity(book,'home',name,city,'JP')
   const cities=new Map([['home',home]])
   for(const [id,label,lat,lon,country] of places)cities.set(id,makeCity(book,id,label,coords(lat,lon),country))
   state={book,origin:city,cities,chosen:'home',period:false,limits:{}}
  }
  state.raw=t;state.stamp=stamp;state.slot=now()
  state.source=sourceValues(t)
  state.stops=datedStops()
  state.dates=Array.from(new Set(state.stops.map(s=>s.date).filter(Number.isFinite)))
  const home=state.cities.get('home')
  for(const c of state.cities.values())if(c.id==='home'||c.view)apply(c)
  // Retain a healthy sheet snapshot if IMPORTDATA is empty on the next export.
  if(home.fromSheet&&!stampOK(home.regular)&&Date.now()-stamp<dayMs)
   save(home,'regular',{city,stamp,days:state.source.days,hours:state.source.hours,direct:false})
  ensure(home,[],true)
  if(state.chosen!=='home')pick(state.chosen)
 }
 function detach(erase=false){
  if(!state)return
  for(const item of Object.values(state.limits))clearTimeout(item.timer)
  if(erase)tripLink.set('weather-display-v1-'+state.book,'')
  for(const c of state.cities.values()){
   for(const k of ['regular','long']){
    c.running[k]?.abort()
    if(erase)tripLink.set(cacheKey(c,k),'')
   }
  }
  state=null
 }
 function refresh(reconnect=false){
  if(!state||document.hidden)return
  const moved=state.slot!==now()
  state.slot=now()
  for(const c of state.cities.values()){
   if(reconnect||moved)c.tried={}
   if(c.view&&(reconnect||moved))apply(c)
  }
  ensure(state.cities.get('home'),[],true)
  if(page==='sky')ensure(active(),state.period?state.dates:[],true)
  if(page==='plan'&&state.stops[day])forStop(state.stops[day].r)
  if(moved||reconnect)notify(active())
 }
 function retry(id,k){
  const c=state?.cities.get(id)
  if(!c||!['long','regular'].includes(k))return
  if(limited(k))return toast(status(c,k))
  retrieve(c,k,true);notify(c,k)
 }
 window.addEventListener('offline',()=>refresh(true))
 window.addEventListener('online',()=>refresh(true))
 document.addEventListener('visibilitychange',()=>refresh(true))
 setInterval(()=>refresh(),60000)
 return {attach,detach,refresh,selection,pick,daily,forStop,retry,
  get city(){return active()?.id||'home'},
  get loading(){return !!active()?.running.regular},
  get label(){return active()?.label||''},
  get period(){return !!state?.period},
  get hasDates(){return !!state?.dates.length},
  changePeriod(flag){if(state)state.period=!!flag},
  lookup(id,date){const c=state?.cities.get(id);return c&&Number.isInteger(date)?record(c,date):null},
  view(t){return state&&state.raw===t?active()?.view||t:t}
 }
})()
