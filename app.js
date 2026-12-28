'use strict'
const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),head=$('header'),nav=$('nav')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths={
 external:'M6 18 18 6M7 6h11v11',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 plus:'M5 12h14m-7-7v14',
 check:'M4 12l5 5L20 6',
 heart:'M20.6 5.7a5.4 5.4 0 0 0-7.7 0L12 6.6l-.9-.9a5.4 5.4 0 0 0-7.7 7.6L12 21l8.6-7.7a5.4 5.4 0 0 0 0-7.6Z',
 person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2',
 edit:'M15 5l4 4M4 20l4-1L21 6l-4-4L4 15z',
 route:'M4 12L21 3l-9 18-1-8-7-1z',
 camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 rest:'M5 12h14v2a7 7 0 0 1-14 0zM8 9q-2-1 0-3t0-3m4 6q-2-1 0-3t0-3m4 6q-2-1 0-3t0-3',
 phone:'M7 3l3 5-2 3q2 4 5 5l3-2 5 3-1 4C11 22 2 13 3 4z',
 chat:'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M7 9h10m-10 4h6',
 headset:'M3 14v-3a9 9 0 0 1 18 0v5q0 5-6 5h-3M3 11h4v7H5a2 2 0 0 1-2-2zM21 11h-4v7h2a2 2 0 0 0 2-2z',
 calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 4h2',
 ticket:'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2',
 car:'M3 16v-5l3-7h12l3 7v6H3zM3 11h18M6 14h2m8 0h2M5 17v3m14-3v3',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 cloud:'M6 19a5 5 0 1 1 1-10 7 7 0 0 1 13 3 4 4 0 0 1-2 7zM4 3l1 1M2 7h1m5-5v1',
 menu:'M3 5h18M3 12h18M3 19h18',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 sync:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
 close:'M5 5l14 14M19 5L5 19',arrow:'M9 5l7 7-7 7',copy:'M8 8h12v13H8zM4 16V3h12',
 plane:'M2 14l8-5V4a2 2 0 0 1 4 0v5l8 5v2l-8-2v4l2 2v1l-4-1-4 1v-1l2-2v-4l-8 2z',
 bed:'M3 20V5m0 12h18v3m0-3v-6H10v6M8 11a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 grid:'M3 4h18v16H3zM3 9h18M3 15h18M10 4v16'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const btn=(act,label,cls='',aria='')=>'<button type="button" data-a="'+esc(act)+'" class="'+cls+'" '+(aria?'aria-label="'+esc(aria)+'"':'')+'>'+label+'</button>'
const anchor=(url,label,cls='')=>/^https?:\/\//i.test(url)?'<a href="'+esc(url)+'" class="'+cls+'" target="_blank" rel="noopener noreferrer">'+label+'</a>':label
const {key,get,set,parse:idFrom}=tripLink
let id=tripLink.standalone?tripLink.installedId():tripLink.current||idFrom(get('id'))||tripLink.pending(),tabs=[],stamp=0,busy=false,failed=false,saved=false,db,day=0,page='plan',section=0,sub=0,filter='',star=false,selected=0,epoch=0,toastTimer
tripLink.take(id)
let requestedReturn=new URLSearchParams(location.search).get('wallet')==='return'
const orig=()=> 'https://docs.google.com/spreadsheets/d/'+id+'/edit'
const V=(r,k)=>r?.[k]?.v||''
const tab=name=>tabs.find(t=>t.name===name)
const trip=()=>tab('여행 일정'),weatherTab=()=>tabs.find(t=>t.name.includes('날씨')),weather=()=>weatherAssist.view(weatherTab())
// Keep the itinerary usable if a browser still has the previous page shell.
const parking=typeof airportParking==='undefined'?{card:()=>'',refreshView:()=>{}}:airportParking
const pages=[['plan','calendar','일정'],['book','ticket','예약'],['car','car','렌터카'],['find','pin','둘러보기'],['sky','cloud','날씨']]
const menu=(labels,i,action)=>'<div class="segments">'+labels.map((l,j)=>'<button type="button" aria-pressed="'+(i===j)+'" data-a="'+action+':'+j+'" class="'+(i===j?'chosen':'')+'">'+esc(l)+'</button>').join('')+'</div>'
const title=(s,n='')=>'<div class="title"><h2>'+esc(s)+'</h2><small>'+esc(n)+'</small></div>'
const dateString=t=>new Date(t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
function toast(s){clearTimeout(toastTimer);$('#toast').textContent=s;toastTimer=setTimeout(()=>$('#toast').textContent='',3200)}
function popup(heading,html){
 modal.innerHTML='<div class="title"><h2>'+esc(heading)+'</h2>'+btn('close',icon('close'),'circle','닫기')+'</div>'+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
// Replace only the unavailable asset. A new photo in the sheet takes precedence.
const tourPoster='https://officialsite.cds-jp.online/prod/board/106/86/29915/c9422f5e11594c0684a0efbc876352b1.webp'
function photoSource(c){
 if(!c?.photo?.endsWith('/e56a4d39e8b253432f12651d7753ef2b.jpg'))return c?.photo
 const row=tabs.find(t=>t.cells[c.ref]===c)?.rows[c.n]
 return /&team.*mark\s+on\s+you/i.test(V(row,'G'))?tourPoster:c.photo
}
// Secondary image URLs are kept only while the corresponding sheet cell is alive.
const recoveredPhotos=new WeakMap()
const venueImage='https://takimotokan.co.jp/wp-content/uploads/2024/09/大金棒-2560×1477-1024x591.jpg'
const venueUrl=new URL(venueImage).href
const venueCaption='어린이 행사 장소 · 료칸 공식 시설 사진'
function venueAlternative(c,t){
 // Match only the unavailable catalog image and its official event page.
 if(!c?.photo?.includes('/1716372068/')||!c.photo.endsWith('-52.JPEG'))return ''
 return t?.rows[c.n]?.M?.link==='https://takimotokan.co.jp/ja/news/eventschedule/'?venueUrl:''
}
const displayPhoto=c=>recoveredPhotos.get(c)||photoSource(c)||c?.img||c?.link
function media(c,photoAlt=''){
 const url=photoSource(c)||c.link
 if(!/^https:\/\//i.test(url))return ''
 let u
 try{u=new URL(url)}catch{return ''}
 const host=u.hostname.replace(/^(www\.|m\.)/,'')
 const parts=u.pathname.split('/').filter(Boolean)
 const video=host==='youtu.be'?parts[0]:['youtube.com','youtube-nocookie.com'].includes(host)?u.searchParams.get('v')||(['shorts','live','embed'].includes(parts[0])?parts[1]:''):''
 const label=esc(c.v&&!c.v.startsWith('http')?c.v.replace(/[↗›〉]/g,'').trim():'')
 if(/^[\w-]{11}$/.test(video||'')){
  const raw=u.searchParams.get('start')||u.searchParams.get('t')||'0'
  const start=Number.parseInt(raw,10)||0
  return '<figure class="clip">'+(label?'<figcaption>'+label+'</figcaption>':'')+'<iframe loading="lazy" title="'+(label||'YouTube 영상')+'" src="https://www.youtube-nocookie.com/embed/'+video+'?playsinline=1&amp;start='+start+'" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></figure>'
 }
 if(/\.(mp4|webm|m4v|mov)$/i.test(u.pathname))return '<video controls playsinline preload="metadata" src="'+esc(url)+'"></video>'
 if(c.photo||/\.(jpe?g|png|gif|webp|avif)$/i.test(u.pathname)){
  const src=displayPhoto(c)
  const caption=src===venueUrl?venueCaption:url===tourPoster?'공식 투어 포스터':label.replace(/크게 보기/g,'').trim()
  return '<figure class="inline-photo" data-tab="'+esc(c.photo?tabs.find(t=>t.cells[c.ref]===c)?.name:'')+'" data-ref="'+esc(c.ref)+'">'+(caption?'<figcaption>'+caption+'</figcaption>':'')+btn('image:'+src,'<img loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="'+(esc(photoAlt)||caption||'장소 사진')+'" src="'+esc(src)+'">','photo')+'<small hidden>'+icon('pin')+' 원본 사진을 표시할 수 없어요.</small></figure>'
 }
 return ''
}
const sheetImages=new Map()
async function renderedPhotos(name){
 const root=orig().replace('/edit','/htmlview')
 const read=async url=>{
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),20000)
  try{
   const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal})
   if(!r.ok)throw Error('sheet image')
   return await r.text()
  }finally{clearTimeout(timer)}
 }
 const list=await read(root)
 const match=Array.from(list.matchAll(/items\.push\(\{name:\s*"([^"]+)",\s*pageUrl:[^}]+?gid:\s*"(\d+)"/g)).find(x=>x[1]===name)
 if(!match)return {}
 const source=await read(root+'/sheet?headers=true&gid='+match[2])
 const template=document.createElement('template')
 template.innerHTML=source
 const map={}
 for(const row of template.content.querySelectorAll('tr')){
  const n=Number(row.querySelector('th')?.textContent)
  if(!n)continue
  let col=0
  for(const td of row.querySelectorAll('td:not(.freezebar-cell)')){
   const src=td.querySelector('img')?.getAttribute('src')
   if(src&&/^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//i.test(src))map[String.fromCharCode(65+col)+n]=src
   col+=td.colSpan||1
  }
 }
 return map
}
document.addEventListener('load',e=>{
 const image=e.target
 if(!image.dataset?.fallback&&!image.dataset?.venue)return
 const f=image.closest?.('.inline-photo')
 if(!f)return
 f.classList.remove('recovering')
 if(f.matches('figure'))f.querySelector('.photo').disabled=false
 const cell=tab(f.dataset.tab)?.cells[f.dataset.ref]
 if(image.src===venueUrl&&cell&&venueAlternative(cell,tab(f.dataset.tab))){
  recoveredPhotos.set(cell,venueUrl)
  if(f.matches('figure')){
   const cap=f.querySelector('figcaption')||document.createElement('figcaption')
   cap.textContent=venueCaption;f.prepend(cap);image.alt=venueCaption
  }
 }else if(cell&&/^https:\/\/[a-z0-9.-]+\.googleusercontent\.com\//i.test(image.src))recoveredPhotos.set(cell,image.src)
},true)
document.addEventListener('error',async e=>{
 const f=e.target.closest?.('.inline-photo')
 if(!f)return
 const image=e.target,button=f.querySelector('.photo')||f
 const name=f.dataset.tab,cell=tab(name)?.cells[f.dataset.ref]
 if(cell&&cell.photo&&!image.dataset.fallback){
  f.classList.add('recovering')
  if(button!==f)button.disabled=true
  const alternative=venueAlternative(cell,tab(name))
  if(alternative&&alternative!==image.src&&!image.dataset.venue){
   image.dataset.venue='true';image.loading='eager'
   if(button!==f)button.dataset.a='image:'+alternative
   image.src=alternative
   return
  }
  image.dataset.fallback='true'
  if(recoveredPhotos.get(cell)===image.src){
   recoveredPhotos.delete(cell);sheetImages.delete(name)
  }
  if(!sheetImages.has(name)){
   const request=renderedPhotos(name).catch(()=>{
    if(sheetImages.get(name)===request)sheetImages.delete(name)
    return {}
   })
   sheetImages.set(name,request)
  }
  const src=(await sheetImages.get(name))[f.dataset.ref]
  if(!f.isConnected||tab(name)?.cells[f.dataset.ref]!==cell)return
  if(src&&src!==image.src){
   image.loading='eager'
   if(button!==f)button.dataset.a='image:'+src
   image.src=src
   return
  }
 }
 f.classList.remove('recovering')
 if(button===f){image.hidden=true;f.classList.add('no-picture');return}
 button.hidden=true;f.querySelector('small').hidden=false
},true)
function field(c,copy=false,raw=false){
 if(!c)return ''
 const embedded=media(c)
 if(photoSource(c)===tourPoster)return embedded+'<small class="note">'+anchor('https://www.andteam-official.jp/news/d6fe308a947f','출처 · &amp;TEAM 공식 공연 공지 ↗')+'</small>'+(raw&&c.note?'<small>원본 메모 · '+esc(c.note)+'</small>':'')
 // A picture's cell note can belong to the previous item after the sheet is reordered.
 // Keep the original note searchable in the full view without presenting it as a caption.
 if(c.photo&&embedded)return embedded+(raw&&c.note?'<small class="note">원본 메모 · '+esc(c.note)+'</small>':'')
 if(embedded)return embedded+(c.note?'<small class="note">'+esc(c.note)+'</small>':'')
 let body=readable(c.v)
 if(c.checked!==undefined)body=(c.checked?'☑ ':'☐ ')+body
 if(c.link&&c.link.startsWith(orig())&&page!=='raw'&&c.link.includes('range=A72'))body=btn('delay','<span>'+readable(c.v.split(' · ')[0].split('+81')[0].trim()+' · 지연 대응 보기')+'</span>'+icon('arrow'),'text')
 else if(c.link)body=anchor(c.link,(body&&c.v!==c.link?body:'링크 열기')+' ↗')
 if(c.loc&&!c.link)body=btn('internal:'+c.loc,body||'시트 이동','text')
 if(c.img)body+=btn('image:'+c.img,'<img src="'+esc(c.img)+'" alt="안내 사진 '+c.n+'" loading="lazy">','photo')
 if(c.note)body+='<small class="note">'+esc(c.note)+'</small>'
 if(copy&&c.v)body+=btn('copy:'+c.v,icon('copy'),'copy','복사')
 return body
}
function rawRow(t,n){
 return '<article class="raw"><small>'+esc(t.name)+' · '+n+'행</small>'+Object.values(t.rows[n]||{}).map(c=>'<div><b>'+c.ref+'</b><div>'+field(c,false,true)+(c.f?'<details><summary>수식</summary><code>'+esc(c.f)+'</code></details>':'')+'</div></div>').join('')+'</article>'
}
function rawButton(t){return t?btn('raw:'+t.index,icon('grid')+' '+esc(t.name)+' 전체 행 보기','wide'):''}
function full(t){return '<div class="sheet">'+t.nums.map(n=>rawRow(t,n)).join('')+'</div>'}
function groups(){
 const t=trip(),a=[]
 for(const n of t?.nums||[]){
  const r=t.rows[n]
  if(/\d+\s*일차/.test(V(r,'A')))a.push({r,events:[]})
  else if(a.length)a.at(-1).events.push(r)
 }
 return a
}
const md=x=>x.match(/(?:\d{4}\s*[.\/-]\s*)?(\d{1,2})\s*[.\/-]\s*(\d{1,2})/)?.slice(1).map(Number).join('/')
const localDate=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
function daysLeft(){
 const start=V(trip()?.rows[1],'E').match(/(\d{4})\D+(\d+)\D+(\d+)/)
 if(!start)return ''
 const diff=(Date.UTC(+start[1],start[2]-1,+start[3])-Date.parse(localDate()))/86400000
 return diff>0?'D−'+diff:diff===0?'D-DAY':-diff<groups().length?'여행 중':'여행 기록'
}
function boarding(r){
 const end=c=>{
 const val=V(r,c),time=val.match(/\d{1,2}:\d{2}/)?.[0]||''
 return '<div><b>'+esc(val.replace(time,'').trim())+'</b><strong>'+esc(time)+'</strong></div>'
 }
 return '<article class="boarding '+(V(r,'A')==='귀국'?'inbound':'')+'"><div class="passhead">'+icon('plane')+'<b>'+esc(V(r,'A'))+' · '+esc(V(r,'D'))+'</b><span>'+esc(V(r,'B'))+'</span></div><div class="airports">'+end('E')+'<div class="airpath"><i></i>'+icon('plane')+'<i></i></div>'+end('G')+'</div><div class="passfoot">'+icon('ticket')+'<b>탑승 · 수속</b><span>'+readable(V(r,'I'))+'</span></div></article>'
}
function lodging(r){
 const car=V(r,'A')==='렌터카'
 return '<article class="stay"><div class="stayhead">'+icon(car?'car':'bed')+'<b>'+esc(V(r,'A'))+'</b><span>'+esc(V(r,'B'))+'</span></div><h3>'+esc(V(r,'D'))+'</h3><div class="idline"><small>예약번호</small><b>'+field(r.G)+'</b>'+(V(r,'G')&&!V(r,'G').includes('없음')?btn('copy:'+V(r,'G'),icon('copy'),'copy','예약번호 복사'):'')+'</div><p>'+field(r.I)+'</p>'+(car?btn('page:car','수령 · 반납 안내 '+icon('arrow'),'text'):'')+'</article>'
}
function gallery(rows){
 const photos=rows.filter(r=>r.H?.photo||r.H?.img)
 if(!photos.length)return ''
 return '<div class="gallery">'+photos.map(r=>'<button type="button" data-a="jump:spot'+r.H.n+'" class="inline-photo" data-tab="'+esc(tab('행사·가볼 곳')?.name)+'" data-ref="'+r.H.ref+'"><img loading="lazy" referrerpolicy="no-referrer" alt="" src="'+esc(displayPhoto(r.H))+'"><span><b>'+readable(V(r,'G'))+'</b></span></button>').join('')+'</div>'
}
function spark(hours){
 if(!hours.length)return ''
 const t=hours.map(r=>r.Q?.num??0),lo=Math.min(...t),hi=Math.max(...t)
 const points=t.map((v,i)=>[8+i*304/(hours.length-1||1),17+(hi-v)*43/(hi-lo||1)])
 const line='M'+points.map(x=>x.join(' ')).join(' L')
 const ticks=[...new Set([0,6,12,18,hours.length-1])].filter(i=>points[i])
 const labels=ticks.map(i=>'<text font-size="10" fill="#567687" x="'+points[i][0]+'" y="82" text-anchor="middle">'+String(Math.round(hours[i].O.num*24)%24).padStart(2,'0')+'</text>').join('')
 const dots=[...new Set([t.indexOf(lo),t.indexOf(hi)])].map(i=>'<circle cx="'+points[i][0]+'" cy="'+points[i][1]+'" r="3.5" fill="white" stroke="#008780" stroke-width="2"/><text font-size="11" font-weight="700" fill="#006b67" x="'+Math.max(16,Math.min(303,points[i][0]))+'" y="'+(points[i][1]-7)+'" text-anchor="middle">'+t[i]+'°</text>').join('')
 return '<svg class="spark" viewBox="0 0 320 88" role="img" aria-label="하루 기온 추이"><defs><linearGradient id="sparkfill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#58cebc" stop-opacity=".46"/><stop offset="1" stop-color="#58cebc" stop-opacity=".06"/></linearGradient></defs><path d="'+line+' L312 69 H8 Z" fill="url(#sparkfill)"/><path d="'+line+'" stroke="#008780" stroke-width="2.5"/>'+dots+labels+'</svg>'
}
function textParts(value){
 // Preserve source text including punctuation. Only insert optional wrap points.
 return esc(value)
  .replace(/([”’])(?=[가-힣])/gu,'$1<wbr>')
  .replace(/([가-힣]+)([~～])(?=[가-힣])/gu,'<span class="unit">$1$2</span><wbr>')
  .replace(/([~～])(?=[가-힣0-9])/gu,'$1<wbr>')
  .replace(/(\d{4}-\d{2}-\d{2}|\d{2}-\d{2}(?=[,\s~]|$)|\d{3,4}-\d{3,4})(?![-\d])/gu,'<span class="numeric-part">$1</span>')
}
function tripDates(value){
 const [first,...rest]=String(value||'').split(/(?=\s+~\s+)/)
 return '<span class="unit">'+esc(first)+'</span>'+(rest.length?' <span class="unit">'+esc(rest.join('').trim())+'</span>':'')
}
// Keep dates, phone numbers, short parentheticals and their punctuation together.
// Only the presentation changes. Text content and the original clipboard value stay intact.
function readable(value){
 const text=String(value??'')
 const tokens=/[（(][^()（）\r\n]{1,20}[）)][.,!?]?|[^\s(（]+(?:[ \t]+[·|→~/〉](?=\s|$))?/gu
 let html='',offset=0
 for(const m of text.matchAll(tokens)){
  const token=m[0]
  if(!/\d[-:]\d|^[（(]|[·→|]|\s[~/〉]$|^[A-Z]{2}\d{3,4}/.test(token))continue
  const content=textParts(token).replace(/·(?=[가-힣])/g,'·<wbr>')
  const phone=/\d{3,4}-\d{4}/.test(token)
  html+=textParts(text.slice(offset,m.index))+'<span class="unit'+(phone?' phone-unit':'')+'">'+content+'</span>'
  offset=m.index+token.length
 }
 return html+textParts(text.slice(offset))
}
let itineraryView='detail'
function routeText(text){
 return text.split('→').map((part,i)=>i?'<span class="route-leg"><i aria-hidden="true">→</i> '+readable(part.trim())+'</span>':readable(part.trim())).join(' ')
}
// Optional itinerary columns K–M hold a photo, a Google Maps link and a related link.
const googleMap=cell=>/^https:\/\/www\.google\.com\/maps\//i.test(cell?.link||'')
const mappedStop=row=>googleMap(row.L)
function stopDirections(row){
 // At checkout the car is heading to the parking location, not back to the lodging.
 const checkout=V(row,'D').includes('체크아웃')&&googleMap(row.M)
 const walking=V(row,'G').startsWith('도보')
 if(!checkout&&!walking&&!V(row,'G').startsWith('렌터카'))return ''
 const target=new URL(checkout?row.M.link:row.L.link).searchParams
 const destination=target.get('query')
 if(!destination)return ''
 const params=new URLSearchParams({api:'1',destination,travelmode:walking?'walking':'driving'})
 if(target.has('query_place_id'))params.set('destination_place_id',target.get('query_place_id'))
 return anchor('https://www.google.com/maps/dir/?'+params,(checkout?'주차장':walking?'도보':'차량')+' 길찾기','stop-directions')
}
function stopLinks(row,heading){
 const map=anchor(row.L.link,icon('pin')+'구글맵','stop-map')
 const extra=row.M?.link?anchor(row.M.link,esc(row.M.v||'상세 안내')):''
 return (row.K?.photo?media(row.K,heading+' 사진 확대'):'')+
  '<div class="stop-links" role="group" aria-label="'+esc(heading)+'">'+map+stopDirections(row)+extra+'</div>'
}
function itineraryStop(row,index){
 const kind=V(row,'A'),start=V(row,'B'),end=V(row,'C'),place=V(row,'G'),note=V(row,'I')
 const iconName=({항공:'plane',이동:'route',렌터카:'car',숙소:'bed',공항:'ticket',휴식:'rest',관광:'camera',방문:'pin',식사:'rest',카페:'rest',체험:'camera'})[kind]||'pin'
 const original=V(row,'D'),suffix=kind==='렌터카'&&original.match(/\s*[〉›]\s*(사진\s*·\s*영상)\s*$/)
 const heading=suffix?original.slice(0,suffix.index):original
 const go=(action,label)=>btn(action,esc(label)+icon('arrow'),'event-link',heading+' '+label)
 let link=''
 if(kind==='렌터카')link=go('page:car',suffix?suffix[1]:'수령 안내')
 else if(/렌터카\s*반납/.test(note))link=go('dropoff','반납 안내')
 else if(kind==='항공'||kind==='숙소')link=go('page:book','예약 정보')
 const mapped=mappedStop(row)
 const stopTitle=mapped?anchor(row.L.link,readable(heading)+icon('external'),'stop-title'):readable(heading)
 const hours=mapped&&!start&&!end?'<div class="time"><small>'+ (index+1) +'번째</small></div>':
  '<div class="time"><strong>'+esc(start||'—')+'</strong>'+(end?'<small><span>~</span>'+esc(end)+'</small>':'')+'</div>'
 const marker='<div class="track" aria-hidden="true"><span class="dot">'+icon(iconName)+'</span></div>'
 const pen=row.D?.n?btn('edit-event:'+row.D.n,icon('edit'),'stop-edit',heading+' 일정 수정'):''
 const category='<div class="stop-kind"><span>'+esc(kind)+'</span>'+link+pen+'</div>'
 const info=(place?'<p class="stop-place">'+routeText(place)+'</p>':'')+(note?'<p class="stop-note">'+readable(note)+'</p>':'')
 return '<li data-row="'+esc(row.D?.n)+'" class="event ev-'+iconName+'">'+hours+marker+'<div class="stop">'+category+'<h3>'+stopTitle+'</h3>'+info+(mapped?stopLinks(row,heading):'')+'</div></li>'
}
function itineraryCard(r,events){
 const choice=(v,label)=>'<button type="button" data-a="itinerary:'+v+'" aria-pressed="'+(itineraryView===v)+'" aria-controls="day-stops">'+label+'</button>'
 const date=V(r,'B').replace(/\.\s*(?=\d)/g,'.')
 const header='<div class="timeline-head"><div><h2 id="timeline-title">'+esc(V(r,'A'))+' 일정</h2><small>'+esc(date)+' · 총 '+events.length+'개</small></div>'+
  '<div class="timeline-view" role="group" aria-label="일정 표시 방식">'+choice('brief','요약')+choice('detail','상세')+'</div>'+btn('new-event',icon('plus')+'추가','add-item','일정 추가')+'</div>'
 return '<article class="timeline surface" data-view="'+itineraryView+'" aria-labelledby="timeline-title">'+header+familyEditor.planCards()+
  '<ol id="day-stops" role="list">'+events.map(itineraryStop).join('')+'</ol>'+(!events.length?'<p>이날 등록된 일정이 없습니다.</p>':'')+'</article>'
}
function plan(){
 const t=trip(),days=groups()
 if(!days.length)return t?full(t):allTabs()
 day=Math.min(day,days.length-1)
 const {r,events}=days[day],date=md(V(r,'B'))
 const nearby=[...places(0),...places(1)].filter(p=>date&&md(V(p,'A'))===date)
 const suggestions=nearby.length?title('이날 가볼 곳',nearby.length+'곳')+gallery(nearby)+nearby.map(placeCard).join(''):''
 const fold=suggestions&&events.some(mappedStop)
 return '<section class="hero"><div><b>'+esc(daysLeft())+'</b> '+esc(V(t.rows[1],'I'))+'</div><h1>'+esc(V(t.rows[1],'A'))+'</h1><p>'+tripDates(V(t.rows[1],'E'))+'</p></section>'+
 wallet.shortcuts()+(day===0?parking.card():'')+'<section class="day-overview surface"><div class="days">'+days.map(({r},i)=>btn('day:'+i,'<span class="day-index">'+esc(V(r,'A'))+'</span><strong>'+esc((md(V(r,'B'))||V(r,'B')).split('/').at(-1))+'</strong><span class="weekday">'+esc(V(r,'B').match(/[월화수목금토일]/)?.[0]||'')+'</span>',i===day?'chosen':'')).join('')+'</div>'+
 '<div class="route"><h2>'+routeText(V(r,'D'))+'</h2><div>'+icon('bed')+'<span>'+readable(V(r,'G'))+'</span></div></div>'+
 '<div class="wx-stops" role="group" aria-label="'+esc(date+' 날씨')+'">'+stopWeather(r)+'</div>'+
 '</section>'+itineraryCard(r,events)+
 (fold?'<details class="card"><summary>주변 가볼 곳 더 보기 · '+nearby.length+'곳</summary>'+suggestions+'</details>':suggestions)+
 rawButton(t)
}
function values(r,cols,copy=false){return cols.split('').map(k=>field(r?.[k],copy)).filter(Boolean).join('<br>')}
function bookingSection(r){
 return r.A?.num&&r.B&&!r.D&&r.E
}
function passengerCard(t,start){
 const section=[]
 for(const n of t.nums){
  if(n<=start)continue
  if(bookingSection(t.rows[n]))break
  section.push(t.rows[n])
 }
 const summary=t.rows[start],pnr=section.find(r=>r.C),heading=section.find(r=>V(r,'A')==='순번')
 const people=section.filter(r=>r!==pnr&&r!==heading&&(r.B||r.D))
 const copyNumber=(value,label)=>value?btn('copy:'+value,icon('copy'),'number-copy',label+' 복사'):''
 const code=V(pnr,'C')
 const lines=people.map((r,i)=>{
  const name=V(r,'B'),num=V(r,'D'),note=V(r,'G')
  return '<tr><th scope="row"><div class="traveller"><span class="seat-index">'+esc(V(r,'A')||i+1)+'</span><div>'+esc(name||'이름 미정')+(note?'<small>'+esc(note)+'</small>':'')+'</div></div></th><td class="eticket">'+esc(num||'미등록')+'</td><td>'+copyNumber(num,name+' 전자항공권 번호')+'</td></tr>'
 }).join('')
 return '<article class="passengers" aria-labelledby="bk2"><div class="pnr"><div><small>'+esc(V(pnr,'A')||'항공 예약번호')+'</small><div class="pnr-code"><strong>'+esc(code||'미등록')+'</strong>'+copyNumber(code,'항공 예약번호')+'</div></div>'+icon('ticket')+'</div><div class="party">'+field(summary.E)+'</div><table><caption class="large-caption">탑승자별 전자항공권 번호</caption><thead><tr><th scope="col">'+esc(V(heading,'B')||'탑승자')+'</th><th scope="col">'+esc(V(heading,'D')||'전자항공권 번호')+'</th><th scope="col" aria-label="번호 복사"></th></tr></thead><tbody>'+lines+'</tbody></table>'+(pnr?.E?'<footer><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 15v2"/></svg><span>'+field(pnr.E)+'</span></footer>':'')+'</article>'
}
function bookings(){
 const t=tab('예약 정보')
 if(!t)return allTabs()
 let labels={},s=0,html=wallet.shortcuts()+parking.card()+'<section class="book-controls surface">'+title(t.name)+'<div class="booknav">'+['항공','탑승자','숙박 · 차','체크리스트'].map((l,i)=>btn('jump:bk'+(i+1),icon(['plane','ticket','bed','calendar'][i])+l)).join('')+'</div></section>'
 for(const n of t.nums){
 const r=t.rows[n]
 if(n===1)continue
 if(bookingSection(r)){
  s++
  html+='<section id="bk'+s+'" class="booking-group surface"><div class="bkheader"><em>'+s+'</em><h2>'+esc(V(r,'B'))+'</h2></div>'+(s===2?'':'<p>'+field(r.E)+'</p>')+'</section>'
  if(s===2)html+=passengerCard(t,n)
  labels={};continue
 }
 if(s===2)continue
 if(['구분','순번','완료'].includes(V(r,'A'))){labels=r;continue}
 if(s===1&&r.E&&r.G){html+=boarding(r);continue}
 if(s===3){html+=lodging(r);continue}
 if(s===4&&r.A?.checked!==undefined){
  const mark='<span class="todo-check" role="img" aria-label="'+(r.A.checked?'확인 완료':'미확인')+'">'+(r.A.checked?'✓':'')+'</span>'
  html+='<article class="todo">'+mark+'<div><small>'+field(r.B)+'</small><b>'+field(r.D)+'</b>'+(r.I?'<p>'+field(r.I)+'</p>':'')+'</div></article>'
  continue
 }
 html+='<article>'+Object.values(r).map(c=>'<div class="pair"><small>'+esc(V(labels,c.col))+'</small><div>'+field(c)+'</div></div>').join('')+'</article>'
 }
 return html+rawButton(t)
}
function contactInfo(t){
 const r=t.rows
 const support='https://kr.trip.com/pages/support'
 const korean=V(r[90],'C').match(/\+82-2-6917-8777/)?.[0]||'+82-2-6917-8777'
 const branch=V(r[3],'A').match(/\+81(?:-\d+){2,4}/)?.[0]
 const hours=V(r[90],'A').match(/\d{2}:\d{2}\s*[~–-]\s*\d{2}:\d{2}/)?.[0]||'08:00~24:00'
 return {hours,korean,support,branch}
}
function rentalHelp(t){
 const {hours,korean,support,branch}=contactInfo(t)
 const call=(number,label)=>'<a class="hotline" href="tel:'+number.replace(/-/g,'')+'">'+icon('phone')+'<b>'+label+'</b><span>'+number+'</span></a>'
 return '<article class="assist"><div class="assist-head">'+icon('headset')+'<h3>트립닷컴 한국어 상담</h3><small>한국·일본 '+esc(hours)+'</small></div>'+
 '<div class="assist-actions">'+anchor(support,icon('chat')+'고객센터 · 채팅 ↗','chatgo')+btn('helptext',icon('copy')+'지연 시 도움','saygo')+'</div>'+
 '<p>'+readable('앱 무료 통화 · 고객센터 → 전화 문의 → 인터넷 전화')+'</p>'+
 call(korean,'한국어 상담')+(branch?call(branch,'영업소 · 일본어'):'')+
 '<small class="cost">일반 전화는 국제전화·로밍 요금이 발생할 수 있어요.</small></article>'
}
function assistanceText(){
 const rows=tab('렌터카 수령')?.rows
 if(!rows)return
 const ko=V(rows[81],'A'),jp=V(rows[94],'A')
 const open='https://kr.trip.com/pages/support'
 popup('렌터카 수령이 늦어질 때','<div class="help-body"><article><h3>트립닷컴 채팅에 보내기</h3><p>예약 계정으로 로그인한 뒤 채팅에서 렌터카 예약을 선택하세요. 자동 응답이 나오면 “한국어 상담원과 연결해 주세요”라고 입력하세요.</p>'+
 (ko?'<div class="scriptbox">'+readable(ko)+'</div>'+btn('copy:'+ko,icon('copy')+'한국어 문구 복사','primary'):'')+
 anchor(open,'트립닷컴 고객센터 열기 ↗','wide')+'<p>'+field(rows[87]?.A)+'</p></article>'+
 (jp?'<article><h3>공항 직원에게 보여주기</h3><div lang="ja" class="scriptbox">'+readable(jp)+'</div><p>'+field(rows[98]?.A)+'</p>'+btn('copy:'+jp,icon('copy')+'일본어 문구 복사','wide')+'</article>':'')+
 '<article><h3>앱에서 한국어 상담 연결</h3><p>'+field(rows[76]?.C)+'</p><p>'+field(rows[77]?.C)+'</p><p>'+field(rows[89]?.C)+'</p><p>'+field(rows[91]?.C)+'</p><small>인터넷 통화에는 Wi-Fi 또는 모바일 데이터가 필요합니다.</small></article></div>')
}
function car(){
 const t=tab('렌터카 수령')
 if(!t)return allTabs()
 const labels=['수령','반납','준비물','지연 대응']
 const date=V(t.rows[1],section===1?'G':'A').split('|')[0].trim()
 const html='<section class="ride-tools surface"><div class="drivehead">'+icon('car')+'<h2>렌터카 안내</h2><span>'+esc(date)+'</span></div>'+menu(labels,section,'section')+wallet.rental()+(section?compactContact(t):'')+'</section>'
 if(section)return html+'<div class="ride-panel">'+[null,rideReturn,ridePacking,rideDelay][section](t)+'</div>'+rawButton(t)
 let out=''
 for(const n of t.nums.filter(n=>n>=1&&n<=53)){
  const r=t.rows[n],items=Object.values(r).filter(c=>c.col<'G'&&(c.col!=='E'||n!==1))
  if(!items.length)continue
  if(n>4&&items.length===1&&/\.(jpg|jpeg|png)$/i.test(items[0].link||''))continue
  const start=n===1||r.A?.img||r.C?.num
  if(start||!out)out+=(out?'</article>':'')+'<article>'
  out+='<div class="'+(start?'lead':'line')+'">'+items.map(c=>c.col==='C'&&c.num?'<em class="step">'+esc(c.v)+'</em>':field(c,!!(c.v&&/[ぁ-んァ-ン]/.test(c.v)))).join(' ')+'</div>'
 }
 return html+rentalHelp(t)+'<div class="rental">'+out+'</article></div>'+rawButton(t)
}
function places(i){
 const t=tab(i?'식당':'행사·가볼 곳')
 return (t?.nums||[]).filter(n=>n>4).map(n=>t.rows[n]).filter(r=>Object.values(r).some(c=>c.col!=='C'&&(c.v||c.img||c.photo)))
}
function placeHours(c,label){
 const value=String(c?.v||'').trim()
 if(!value)return ''
 // Split on separators only outside parentheses so qualifiers stay with their hours.
 const lines=[]
 let start=0,depth=0
 for(let i=0;i<value.length;i++){
  const ch=value[i]
  if(ch==='('||ch==='（')depth++
  else if(ch===')'||ch==='）')depth=Math.max(0,depth-1)
  else if(!depth&&(ch===','||ch==='，'||ch===';'||ch==='；'||ch==='\n')){
   const part=value.slice(start,i).trim()
   if(part)lines.push(part)
   start=i+1
  }
 }
 const last=value.slice(start).trim()
 if(last)lines.push(last)
 const parts=lines.map(line=>line.replace(/(\d{1,2}:\d{2})\s*[~～–—-]\s*(\d{1,2}:\d{2})/g,'$1~$2'))
 if(!parts.length)return ''
 return '<div class="place-hours"><span class="place-hours-label">'+esc(label)+'</span><div class="place-hours-list">'+parts.map(part=>'<div>'+readable(part)+'</div>').join('')+'</div></div>'
}
function placeHoursSource(c,label){
 const note=String(c?.note||'').trim()
 if(!note&&!c?.link&&!c?.loc)return ''
 const match=note.match(/^([^\r\n]*?)\s*(https:\/\/[^\s]+)$/)
 const body=match?anchor(match[2],esc(match[1].replace(/[:：·]\s*$/,'').trim()||label+' 공식 안내')+' ↗'):
  (note?readable(note):'')
 const extra=c?.link&&(!match||c.link!==match[2])?anchor(c.link,esc(label)+' 링크 ↗'):(!c?.link&&c?.loc?btn('internal:'+c.loc,'시트에서 '+esc(label)+' 보기','text'):'')
 return '<aside class="place-hours-source">'+[body,extra].filter(Boolean).join('<br>')+'</aside>'
}
function placeCard(r){
 const t=tab('식당')?.rows[Object.values(r)[0]?.n]===r?tab('식당'):tab('행사·가볼 곳')
 const k=favorites.keyFor(t,r)
 const food=t.name==='식당'
 const simple=!Object.values(r).some(c=>c.img||c.photo||c.col>='H'&&media(c))
 const mark=simple?'<span class="place-mark'+(food?' food':'')+'" aria-hidden="true">'+icon(food?'rest':'pin')+'</span>':''
 const meta=[V(r,'A'),V(r,'E'),V(r,'F')].map(v=>String(v).trim()).filter(Boolean)
 const hoursLabel=food?'영업시간':'운영시간'
 const titleText='<h3>'+readable(V(r,'G')||'이름 미등록')+'</h3>'+
  (meta.length?'<div class="place-meta">'+meta.map(v=>'<span>'+readable(v)+'</span>').join('')+'</div>':'')
 return '<article id="spot'+Object.values(r)[0]?.n+'" class="place place-detail"><div class="place-top">'+mark+'<div>'+titleText+'</div>'+favorites.heart(k,r)+'</div>'+favorites.badges(k,r)+placeHours(r.B,hoursLabel)+
 Object.values(r).filter(c=>c.col>='H'&&media(c)).map(c=>field(c)).join('')+placeHoursSource(r.B,hoursLabel)+
 Object.values(r).filter(c=>(c.col>='H'||c.col==='D')&&!media(c)).map(c=>'<div class="pair"><small>'+esc(V(t?.rows[4],c.col))+'</small><div>'+field(c)+'</div></div>').join('')+'</article>'
}
// Default to two columns; keep an explicit choice on this device.
const exploreDefault=2,storedColumns=Number(get('explore-columns'))
let preferredColumns=[1,2,3].includes(storedColumns)?storedColumns:exploreDefault
let exploreColumns=Math.min(preferredColumns,reading.maxColumns)
window.refreshGridSize=()=>{
 const n=Math.min(preferredColumns,reading.maxColumns)
 if(page==='find'&&tabs.length){
  if(exploreColumns!==n){exploreColumns=n;render(false)}
  else for(const b of main.querySelectorAll('.layouts [data-a]'))b.disabled=Number(b.dataset.a.split(':')[1])>reading.maxColumns
 }else exploreColumns=n
}
function exploreHeading(count){
 const choices=[1,2,3].map(n=>'<button type="button" data-a="columns:'+n+'" aria-pressed="'+(exploreColumns===n)+'" aria-label="'+n+'열 보기" '+(n>reading.maxColumns?'disabled':'')+'><span aria-hidden="true" class="layout-icon">'+'<i></i>'.repeat(n*n)+'</span>'+n+'열</button>').join('')
 return '<div class="title explore-heading"><h2>둘러보기</h2><small aria-live="polite">'+count+'곳</small><div class="layouts" role="group" aria-label="카드 배열">'+choices+'</div></div>'
}
function gridPlace(t,r){
 const cells=Object.values(r),n=cells[0].n
 const photo=cells.find(c=>c.photo||c.img||/\.(?:jpe?g|webp|png|avif|gif)(?:[?#]|$)/i.test(c.link))
 const url=photo&&displayPhoto(photo)
 const name=V(r,'G')||'이름 미등록',region=V(r,'E'),category=V(r,'F'),k=favorites.keyFor(t,r)
 const dayLabel=md(V(r,'A'))||V(r,'A')
 const video=cells.some(c=>/youtu\.be\/|youtube(?:-nocookie)?\.com\/|\.(?:mp4|m4v|webm|mov)(?:[?#]|$)/i.test(c.link))
 const tags=[region,category].filter(Boolean).join(' · ')
 const thumb='<span class="tile-cover'+(!url&&t.name==='식당'?' food':'')+'">'+icon(t.name==='식당'?'rest':'pin')+(url?'<img loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(url)+'" alt="">':'')+
 (dayLabel?'<span class="tile-date">'+esc(dayLabel)+'</span>':'')+
 (video?'<span class="tile-video" aria-hidden="true">▶</span>':'')+'</span>'
 return '<div class="tile-item"><button type="button" class="tile inline-photo" data-tab="'+esc(t.name)+'" data-ref="'+esc(photo?.ref)+'" data-a="spot:'+n+'" aria-haspopup="dialog" aria-label="'+esc([name,dayLabel,tags,video?'영상 있음':'','상세 보기'].filter(Boolean).join(', '))+'">'+thumb+
 '<span class="tile-label"><small>'+readable(tags)+'</small><strong>'+readable(name)+'</strong>'+favorites.badges(k,r)+'</span></button>'+favorites.heart(k,r)+'</div>'
}
function placeList(t,list){
 if(!list.length)return ''
 const grid=exploreColumns>1
 const body=list.map(r=>r.job?familyEditor.additions.card(r.job,grid):grid?gridPlace(t,r):placeCard(r)).join('')
 return grid?'<div class="place-grid cols-'+exploreColumns+'">'+body+'</div>':body
}
// Group only the event filter; keep the sheet and the visible place labels unchanged.
const eventAreas=['삿포로','오타루','노보리베츠','부산','이외']
function eventArea(value){
 const area=String(value??'').normalize('NFKC').trim()
 if(/^(?:신?삿포로|札幌|新札幌|Sapporo)/i.test(area))return '삿포로'
 if(/^(?:오타루|小樽|Otaru)/i.test(area))return '오타루'
 if(/^(?:노보리베츠|登別|Noboribetsu)/i.test(area))return '노보리베츠'
 if(/^(?:부산|釜山|Busan)/i.test(area))return '부산'
 return '이외'
}
function explore(){
 const t=tab(sub?'식당':'행사·가볼 곳'),a=familyEditor.additions.list(sub,places(sub))
 if(!t)return allTabs()
 const areaFor=r=>sub?V(r,'E'):eventArea(V(r,'E'))
 const areas=sub?[...new Set(a.map(areaFor).filter(Boolean))]:eventAreas
 const picked=a.filter(r=>!r.job&&favorites.selected(t,r))
 const list=(star?picked:a).filter(r=>!filter||areaFor(r)===filter)
 const empty=star?'<article class="no-picks">'+icon('heart')+'<h3>'+(filter?'이 지역에는 아직 찜이 없어요':'아직 찜한 곳이 없어요')+'</h3><p>장소의 하트를 누르면 가족이 찜한 곳을 모아 볼 수 있어요.</p>'+btn('show-places','전체 보기','wide')+'</article>':''
 const count=list.filter(r=>r.job?.state!=='error').length
 return '<section class="explore-controls surface">'+exploreHeading(count)+'<div class="explore-type">'+menu(['행사 · 가볼 곳','식당'],sub,'sub')+'</div><div class="chips">'+'<button type="button" class="pick-filter '+(star?'chosen':'')+'" data-a="star" aria-pressed="'+star+'">'+icon('heart')+'찜 <span class="pick-count">'+picked.length+'</span></button>'+['',...areas].map(v=>btn('area:'+v,esc(v||'전체'),filter===v?'chosen':'')).join('')+'</div>'+favorites.profile()+'</section>'+
 (placeList(t,list)||empty||'<article><h3>'+(a.length?'조건에 맞는 장소가 없어요':'아직 등록한 곳이 없어요')+'</h3><p>‘＋ 추가’로 가족이 찾은 '+(sub?'식당을':'장소를')+' 함께 모아 보세요.</p></article>')+rawButton(t)+
 btn('new-place',icon('plus')+'<span>추가</span>','add-item place-float',sub?'식당 추가':'장소 추가')
}
function wxSymbol(code,night=false){
 if(!Number.isFinite(code))return '<span class="symbol waiting-symbol" aria-hidden="true">'+icon('cloud')+'</span>'
 const t=weather(),row=t?.nums.find(n=>t.rows[n].K?.num===code)
 const url=V(t?.rows[row],'M')
 const fallback=code===0?(night?'🌙':'☀️'):code<3?(night?'🌙':'🌤️'):code===3?'☁️':code<=48?'🌫️':code>=95?'⛈️':(code>=71&&code<=77||code===85||code===86)?'🌨️':'🌧️'
 return '<span class="symbol"><span>'+fallback+'</span>'+(!night||code>2?/^https:\/\//.test(url)?'<img src="'+esc(url)+'" alt="" decoding="async">':'':'')+'</span>'
}
document.addEventListener('load',e=>{
 if(e.target.matches?.('.symbol img'))e.target.parentNode.classList.add('loaded')
},true)
document.addEventListener('error',e=>{if(e.target.matches?.('.symbol img'))e.target.remove()},true)
const bounded=x=>Math.min(100,Math.max(0,Number(x)||0))
function hourLabel(row,current){
 if(row===current)return '지금'
 const hour=Math.round(row.O.num*24)%24
 return String(hour).padStart(2,'0')+'시'
}
function hourChart(hours){
 const nowRow=atmosphere.local().row
 const temps=hours.map(r=>r.Q?.num).filter(Number.isFinite)
 if(!temps.length)return '<p>시간별 예보 갱신 대기 중</p>'
 const min=Math.min(...temps),max=Math.max(...temps),w=hours.length*50,peak=Math.max(0.1,...hours.map(r=>r.T?.num||0))
 const pts=hours.map((r,i)=>[25+i*50,17+59*(max-(r.Q?.num??min))/(max-min||1)])
 const path='M0 '+pts[0][1]+' L'+pts.map(p=>p.join(' ')).join(' L')+' H'+w
 const line='<svg class="curve" viewBox="0 0 '+w+' 96" role="img" aria-label="24시간 기온 변화"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#4bd6c0" stop-opacity=".5"/><stop offset="1" stop-color="#e2f9f5" stop-opacity=".15"/></linearGradient></defs><path fill="url(#fill)" d="'+path+' V96 H0Z"/><path fill="none" stroke="#00847f" stroke-width="3" d="'+path+'"/>'+pts.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="#fff" stroke="#00847f" stroke-width="2"/>'+(i===temps.indexOf(min)||i===temps.indexOf(max)?'<text x="'+x+'" y="'+(y>50?y+16:y-7)+'" text-anchor="middle" font-size="12" fill="#00675e" font-weight="700">'+temps[i]+'°</text>':'')).join('')+'</svg>'
 const row=(label,cls,fn)=>'<div class="wxrow '+cls+'"><b>'+label+'</b>'+hours.map((r,i)=>'<span>'+fn(r,i)+'</span>').join('')+'</div>'
 return '<div class="hourpan" tabindex="0" aria-label="좌우로 넘기는 시간별 날씨">'+
 row('현지 시각','clocks',r=>hourLabel(r,nowRow))+
 row('날씨','houricons',r=>wxSymbol(r.P?.num,r.V?.num===0))+
 '<div class="wxrow plot"><b><span>최고<br>'+max+'°</span><span>최저<br>'+min+'°</span></b>'+line+'</div>'+
 row('기온 °C','temprow',r=>esc(V(r,'Q')))+row('체감 °C','feelrow',r=>esc(V(r,'R')))+
 row('강수 %','wetrow',r=>'<i style="height:'+bounded(r.S?.num)+'%"></i>'+esc(V(r,'S')))+
 row('강설 cm','snowrow',r=>'<i style="height:'+bounded((r.T?.num||0)/peak*100)+'%"></i>'+esc(V(r,'T')))+
 '</div>'
}
function weatherHeader(s,current){
 if(!Number.isFinite(current?.Q?.num))return '<div class="wxtop"><b>'+esc(weather()?.name||'날씨')+'</b></div><div class="wx-pending">'+icon('cloud')+esc(weatherAssist.label||'예보를 기다리고 있어요')+'</div>'
 const origin=weatherAssist.label||(stamp?'공유 시트 · '+dateString(stamp)+' 확인':'')
 const name=weather()?.name||'날씨',fallback=V(weather()?.rows[28],'P').split('/')
 const desc=s.row?s.description:(fallback[1]||'').trim().replace(/-?\d+(\.\d+)?°$/,'').trim()
 const label=s.row?s.time+' · 현지 예보':'저장 예보 · '+V(current,'O').slice(5)
 return '<div class="wxtop"><b>'+esc(name)+'</b><small>'+esc(label)+'</small></div><div class="now">'+wxSymbol(current?.P?.num,current?.V?.num===0)+'<strong>'+esc(V(current,'Q')||'–')+'°</strong><div><b>'+esc(desc)+'</b><small>체감 '+esc(V(current,'R'))+'°</small></div></div><div class="wxfooter"><span>강수 <b>'+esc(V(current,'S'))+'%</b></span><span>강설 <b>'+esc(V(current,'T'))+' cm</b></span><span>바람 <b>'+esc(V(current,'U'))+' m/s</b></span></div>'+(origin?'<div class="wx-origin">'+icon('sync')+'<span>'+esc(origin)+'</span></div>':'')
}
function allTabs(){return title('전체 시트')+tabs.map(t=>btn('raw:'+t.index,icon('grid')+esc(t.name)+' '+icon('arrow'),'wide')).join('')}
function connect(){
 const hero='<section class="hero"><div>FAMILY TRIP</div><h1>삿포로 여행</h1><p>가족의 일정을 한눈에</p></section>'+(tripVault.state?.info?wallet.shortcuts():'')
 if(busy)return hero+'<article role="status"><h2>여행 일정을 불러오고 있어요</h2><p>처음 연결할 때는 잠시 걸릴 수 있어요.</p></article>'
 if(requestedReturn&&!id)return hero+'<article><h2>귀국편 탑승권</h2><p>새 브라우저에서는 가족 설치 링크가 필요해요.</p><p>'+esc(wallet.linkHelp)+'</p><input id="url" type="url" placeholder="가족 설치 링크" aria-label="가족 설치 링크" autocomplete="off" autocapitalize="off" spellcheck="false">'+btn('connect','연결하고 귀국편 열기','primary')+'</article>'
 return hero+parking.card()+'<article><h2>'+(failed?'시트를 불러오지 못했어요':'가족 일정 연결')+'</h2><p>탑승권을 열려면 가족 설치 링크를 붙여넣으세요. 시트 주소만으로는 탑승권을 열 수 없어요.</p><input type="url" id="url" placeholder="설치 링크 또는 시트 주소" aria-label="가족 설치 링크 또는 공유 시트 주소" autocomplete="off" spellcheck="false">'+btn('connect','연결하기','primary')+(id?btn('sync','다시 시도','wide')+anchor(orig(),'원본에서 권한 확인 ↗'):'')+'</article>'+install()
}
function install(){
 const url=tripLink.link(id,true)
 const setup=tripLink.standalone?'':'<a href="'+esc(url)+'" class="wide">'+icon('phone')+' 휴대폰 설치 안내 열기 '+icon('arrow')+'</a>'
 return setup+(id?'<details class="card"><summary>가족에게 설치 링크 보내기</summary><p>예약과 찜을 볼 수 있어요. '+(familyEditor.enabled?'탑승권·바우처를 열고 일정과 장소를 편집할 수 있어요. ':'')+' 가족끼리만 공유하세요.</p>'+
 (navigator.share?btn('share-trip','설치 링크 공유','primary'):'')+btn('copy:'+url,'가족 설치 링크 복사','wide')+btn('copy:'+orig(),'시트 연결 주소 복사','wide')+
 '<p>설치한 앱에 연결 화면이 뜨면 가족이 보낸 설치 링크를 그대로 붙여넣으세요.</p></details>':'')
}
function bar(){
 head.innerHTML='<div class="top"><div class="brand"><img src="icon192.png" alt=""><span class="brand-name">삿포로 여행</span>'+(tabs.length?'<small class="local-status"></small>':'')+'</div>'+btn('reading','<span>가</span><sup>+</sup>','circle type-button','글자 크기와 굵기')+(tabs.length?btn('sync',icon('sync')+'<span>'+(busy?'확인 중':failed?'저장본':'')+'</span>',busy?'sync spin':'sync','새로고침 · 최근 동기화 '+dateString(stamp))+btn('search',icon('search'),'circle','전체 검색')+btn('menu',icon('menu'),'circle','전체 메뉴'):'')+'</div>'
 nav.innerHTML=tabs.length?pages.map(([k,i,l])=>btn('page:'+k,icon(i)+l,k===page?'active':'')).join(''):''
 nav.hidden=!tabs.length
 familyEditor.additions.notifyErrors()
 atmosphere.refresh()
}
function render(reset=false){
 bar()
 const pos=['.hourpan','.wxgrid','.chips','.days','.gallery'].map(sel=>[sel,main.querySelector(sel)?.scrollLeft||0])
 main.innerHTML=(tabs.length&&(failed||!saved)?'<div class="warn">'+(failed?'동기화 실패 · '+dateString(stamp)+' 저장본을 보고 있어요.':'기기 저장을 사용할 수 없어요. 온라인에서 이용하세요.')+'</div>':'')+
 (!tabs.length?connect():({plan,book:bookings,car,find:explore,sky,all:allTabs,raw:()=>title(tabs[selected]?.name||'전체')+btn('page:all','모든 탭','text')+(tabs[selected]?full(tabs[selected]):allTabs())})[page]())
 parking.refreshView()
 if(!reset)for(const [sel,x] of pos)if(main.querySelector(sel))main.querySelector(sel).scrollLeft=x
 applyGridMode()
 cityMotion.bind()
 document.body.classList.toggle('has-place-add',!!main.querySelector('.place-float'))
 atmosphere.refresh()
 if(page==='find'){favorites.status();familyEditor.additions.notifyErrors()}
 if(reset)window.scrollTo(0,0)
 if(tabs.length||!id||failed)document.getElementById('arrival')?.dispatchEvent(new CustomEvent('trip-ready',{detail:{failed}}))
 if(requestedReturn&&tripVault.state){
  requestedReturn=false
  wallet.openReturn()
 }
}
function settings(){
 popup('삿포로 여행',btn('reading','글자 크기와 굵기 <strong class="size-value">'+reading.size+'%</strong>'+icon('arrow'),'wide read-option')+'<article><b>최근 동기화 · '+esc(dateString(stamp))+'</b><p>'+(saved?'이 기기에 시트와 삽입 사진 저장됨':'기기 저장 실패')+'<br>'+(navigator.serviceWorker?.controller?'오프라인 실행 준비 완료':'오프라인 실행 미확인')+'<br>웹 사진, 지도, YouTube 영상은 인터넷이 필요합니다.</p><div class="wa-setting" data-wa-status>'+wallet.status()+'</div>'+familyEditor.settings()+btn('sync','지금 동기화','primary')+anchor(orig(),'원본 시트에서 수정 ↗','wide')+'</article>'+btn('motion',get('still')==='1'?'배경 움직임 켜기':'배경 움직임 끄기','wide')+install()+allTabs()+'<p>연결을 해제하면 이 기기의 여행 정보와 편집 연결, 찜 정보, 저장한 서류와 입국 QR이 삭제됩니다. 원본 시트와 가족에게 공유한 찜은 유지돼요. 지울 찜은 먼저 해제하세요.</p>'+btn('forget','이 기기에서 연결 해제','wide'))
}
function search(q){
 const out=$('#results'),key=q.trim().toLowerCase()
 out.innerHTML=key?tabs.map(t=>t.nums.filter(n=>Object.values(t.rows[n]).some(c=>[c.v,c.note,c.link].join(' ').toLowerCase().includes(key))).map(n=>rawRow(t,n)).join('')).join('')||'<p>검색 결과가 없어요.</p>':'<p>일정, 예약, 메모 등 전체 탭을 검색합니다.</p>'
}
function openDB(){
 return new Promise((ok,no)=>{
 const req=indexedDB.open(key+'data',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('trip')
 req.onsuccess=()=>ok(req.result);req.onerror=no;req.onblocked=no
 })
}
function storage(op,value){
 return new Promise((ok,no)=>{
 const tx=db.transaction('trip',op==='get'?'readonly':'readwrite'),s=tx.objectStore('trip')
 const req=op==='put'?s.put(value,'current'):s[op]('current')
 tx.oncomplete=()=>ok(req.result);tx.onabort=no;tx.onerror=no
 })
}
function dispose(a){for(const t of a)for(const c of Object.values(t.cells))if(c.img)URL.revokeObjectURL(c.img)}
let signature=''
const fingerprints=new WeakMap()
// Keep unchanged tabs and their object URLs alive. A background restaurant save
// must not recreate an unrelated camera, dialog, booking or rental checklist.
function needsRender(before){
 if(!before.length||before.length!==tabs.length)return true
 const changed=t=>!t||t!==before[t.index]
 if(page==='sky')return changed(weatherTab())||changed(trip())
 if(page==='book')return changed(tab('예약 정보'))
 if(page==='car')return changed(tab('렌터카 수령'))
 if(page==='find')return changed(tab(sub?'식당':'행사·가볼 곳'))
 if(page==='plan'&&!changed(trip())&&!changed(weatherTab())){
  const date=md(V(groups()[day]?.r,'B'))
  const nearby=a=>JSON.stringify(a.filter(t=>['식당','행사·가볼 곳'].includes(t.name))
   .flatMap(t=>t.nums.filter(n=>n>4&&date&&md(V(t.rows[n],'A'))===date).map(n=>t.rows[n])))
  return nearby(before)!==nearby(tabs)
 }
 return true
}
function show(data){
 const parsed=unpack(data.bytes)
 const next=parsed.map(t=>{
  const sig=JSON.stringify([t.name,t.cells],(k,v)=>k==='img'?true:v)
  fingerprints.set(t,sig)
  return sig
 }).join('\n')
 stamp=data.stamp
 if(next===signature){dispose(parsed);weatherAssist.refresh();return false}
 const first=!tabs.length
 for(const t of parsed){
  const prev=tabs[t.index]
  if(prev&&fingerprints.get(t)===fingerprints.get(prev)){dispose([t]);parsed[t.index]=prev}
 }
 sheetImages.clear();dispose(tabs.filter(t=>parsed[t.index]!==t));tabs=parsed;signature=next
 wallet.refresh()
 weatherAssist.attach(data.id,weatherTab(),data.stamp)
 favorites.attach(data.id)
 familyEditor.attach(data.id)
 if(first){
  const dates=groups().map(d=>md(V(d.r,'B')))
  const requested=md(new URLSearchParams(location.search).get('day')||'')
  day=Math.max(0,dates.indexOf(requested&&dates.includes(requested)?requested:md(localDate())))
 }
 return true
}
let inFlight
function sync(manual=false,bypass=false){
 if(!id||busy)return inFlight
 return inFlight=loadTrip(manual,bypass)
}
async function loadTrip(manual,bypass){
 const run=epoch
 busy=true;bar()
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000)
 let changed=false,prev=failed,wasSaved=saved,restored=false,planRestored=false
 const before=tabs
 try{
 const resp=await fetch(orig().replace('/edit','/export?format=xlsx')+(bypass?'&fresh='+Date.now():''),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal})
 if(!resp.ok||Number(resp.headers.get('content-length'))>25000000)throw Error('HTTP')
 const data={id,bytes:await resp.arrayBuffer(),stamp:Date.now()}
 if(run!==epoch)return
 changed=show(data);failed=false;set('id',id);set('pending','')
 try{await storage('put',data);saved=true}catch{saved=false}
 if(run!==epoch)return
 restored=familyEditor.additions.reconcile()
 planRestored=familyEditor.reconcilePlan()
 if(manual)toast(changed?'새 내용을 불러왔어요':'최신 상태입니다')
 }catch{if(run===epoch){failed=true;if(manual)toast('인터넷과 시트 공유 권한을 확인하세요')}}
 finally{
 clearTimeout(timer)
 if(run===epoch){
  busy=false
  if((changed&&needsRender(before))||(restored&&page==='find')||(planRestored&&page==='plan')||prev!==failed||wasSaved!==saved||!tabs.length)render()
  else bar()
 }
 }
}
modal.addEventListener('close',()=>{if(!modal.open)modal.replaceChildren()})
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-a]')
 if(!b)return
 const [a,...rest]=b.dataset.a.split(':'),v=rest.join(':')
 if(['new-place','new-event','edit-event','join-editor'].includes(a))return familyEditor.open(a,v)
 if(a.startsWith('plan-'))return familyEditor.planAction(a,v)
 if(a.startsWith('place-'))return familyEditor.additions.action(a,v)
 if(a==='reading')return reading.open()
 if(a==='heart')return favorites.toggle(b,v)
 if(a==='nickname')return favorites.edit()
 if(a==='pick-sync')return favorites.sync()
 if(a==='show-places'){star=false;filter='';render(true);return}
 if(a==='itinerary'&&(v==='brief'||v==='detail')){
  const card=b.closest('.timeline')
  if(!card)return
  itineraryView=v
  card.dataset.view=v
  for(const option of card.querySelectorAll('.timeline-view button'))option.setAttribute('aria-pressed',String(option===b))
  return
 }
 if(a==='columns'&&[1,2,3].includes(+v)){
  if(+v>reading.maxColumns)return
  preferredColumns=+v
  set('explore-columns',String(v))
  if(exploreColumns===+v)return
  exploreColumns=+v
  render(false)
  if(!e.detail)main.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true})
  return
 }
 if(a==='spot'){
  const r=tab(sub?'식당':'행사·가볼 곳')?.rows[+v]
  if(r)return popup(sub?'식당 상세':'장소 상세',placeCard(r))
  return
 }
 if(a==='image'&&modal.querySelector('.place')){
  const zoom=document.createElement('dialog')
  zoom.innerHTML='<div class="title"><h2>사진 확대</h2><button class="circle" aria-label="확대 닫기">'+icon('close')+'</button></div><img class="zoom" alt="확대 사진" src="'+esc(v)+'">'
  document.body.append(zoom)
  zoom.querySelector('button').onclick=()=>zoom.close()
  zoom.onclose=()=>zoom.remove()
  zoom.showModal()
  return
 }
 if(a==='hotlines')return popup('연락처',rentalHelp(tab('렌터카 수령')))
 if(a==='phrase')return staffPhrase(v)
 if(a==='delay-guide')return delayGuide(+v)
 if(a==='helptext')return assistanceText()
 if(a.startsWith('wx-'))return weatherAction(a,v,!e.detail)
 if(a==='forecast')return forecastDetail(forecast()[+v])
 if(a==='jump')return document.getElementById(v)?.scrollIntoView({behavior:'smooth',block:'start'})
 if(a==='overview'){set('mini',get('mini')!=='0'?'0':'1');applyGridMode();return}
 if(a==='livegrid'){b.textContent=$('.live').classList.toggle('compact')?'크게 보기':'모아 보기';return}
 if(a==='wxscroll')return $('.wxgrid').scrollTo({left:+v?$('.wxgrid').scrollWidth:0,behavior:'smooth'})
 if(a==='close')return modal.close()
 if(a==='share-trip'){
  try{await navigator.share({title:'삿포로 여행 설치하기',url:tripLink.link(id,true)})}
  catch(e){if(e.name!=='AbortError')popup('가족 설치 링크 복사',btn('copy:'+tripLink.link(id,true),'링크 복사','wide'))}
  return
 }
 if(a==='copy'){try{await navigator.clipboard.writeText(v);if(modal.open)b.textContent='복사 완료';else toast('복사했어요')}catch{popup('길게 눌러 복사','<p>'+esc(v)+'</p>')}return}
 if(a==='menu')return settings()
 if(a==='motion'){
  const still=get('still')!=='1'
  set('still',still?'1':'0')
  b.textContent=still?'배경 움직임 켜기':'배경 움직임 끄기'
  atmosphere.refresh()
  return
 }
 if(a==='search'){popup('전체 검색','<input id="query" type="search" placeholder="장소, 항공편, 예약 정보" aria-label="검색어"><div id="results"></div>');$('#query').oninput=e=>search(e.target.value);$('#query').focus();return search('')}
 if(a==='image')return popup(v===tourPoster?'공식 투어 포스터':'안내 사진','<img class="zoom" src="'+esc(v)+'" alt="확대 사진">')
 if(a==='forget')return popup('연결을 해제할까요?','<p>이 기기에 저장한 귀국 탑승권과 입국 QR도 삭제돼요. 필요한 원본은 따로 보관하세요.</p>'+btn('clear','저장 정보 삭제','primary')+btn('close','취소','wide'))
 if(a==='internal'){const t=tabs.find(x=>v.includes(x.name));if(t){selected=t.index;page='raw'}else return window.open(orig()+'#'+v,'_blank','noopener')}
 if(a==='clear'){
  wallet.reset()
  try{await tripVault.clear()}catch{tripVault.attach();return popup('서류 삭제 실패','기기 저장 공간과 브라우저 설정을 확인하세요.')}
  epoch++;busy=false;inFlight=null;favorites.detach();familyEditor.detach();weatherAssist.detach(true);tripLink.forget(id);set('id','');set('pending','')
  try{await storage('delete')}catch{if(saved)return popup('삭제 실패','브라우저 설정에서 사이트 데이터를 삭제하세요.')}
  set('id','');set('rental-marks','');id=null;sheetImages.clear();dispose(tabs);tabs=[];signature='';failed=saved=false;set('explore-columns','');preferredColumns=exploreDefault;exploreColumns=Math.min(exploreDefault,reading.maxColumns);itineraryView='detail';page='plan';history.replaceState(null,'',location.href.split('#')[0])
 }
 if(a==='connect'){
 const invitation=tripLink.split($('#url').value),next=invitation.id
 if(requestedReturn&&!invitation.token)return toast('탑승권이 열리는 기기에서 복사한 가족 설치 링크를 붙여넣으세요.')
 if(!next)return toast('가족 설치 링크나 시트 주소를 확인하세요')
 if(busy)return toast('연결 중입니다')
 tripLink.keep(next,invitation.token)
 id=next;tripVault.attach();sync(true);return render()
 }
 modal.close()
 if(a==='sync'){favorites.sync();familyEditor.watch();return sync(true)}
 if(a==='page'){if(v==='sky'&&page!=='sky'){weatherAssist.changePeriod(false);weatherAssist.pick('home')}page=v;if(page==='car')section=0;if(page==='find')favorites.sync()}
 if(a==='delay'){page='car';section=3}
 if(a==='dropoff'){page='car';section=1}
 if(a==='day')day=+v
 if(a==='sub'){sub=+v;filter='';star=false}
 if(a==='area')filter=v
 if(a==='star')star=!star
 if(a==='section')section=+v
 if(a==='raw'){page='raw';selected=+v}
 render(true)
})
async function init(){
 if('serviceWorker' in navigator&&location.protocol!=='file:'){
  if(navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener('controllerchange',()=>{
   if(familyEditor.editing||document.querySelector('dialog[open]')){toast('다음에 앱을 열면 업데이트돼요.');return}
   location.reload()
  },{once:true})
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>toast('오프라인 앱 설치 실패'))
 }
 try{db=await openDB();const cache=await storage('get');if(cache&&(!id||id===cache.id)){id=cache.id;show(cache);saved=true}}catch{}
 if(id){tripVault.attach();sync()}
 render()
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-stamp>30000)sync()})
 window.addEventListener('online',()=>sync())
 window.addEventListener('offline',()=>{if(tabs.length){failed=true;render()}})
 setInterval(()=>{if(!document.hidden)sync()},300000)
}
init()
