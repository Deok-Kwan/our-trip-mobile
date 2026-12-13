'use strict'
const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),head=$('header'),nav=$('nav')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths={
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
const key='ourtrip-v1-'+location.pathname.replace(/index\.html$/,'')+'-',get=k=>{try{return localStorage.getItem(key+k)}catch{}},set=(k,v)=>{try{localStorage.setItem(key+k,v)}catch{}}
const idFrom=x=>String(x||'').trim().match(/^(?:https:\/\/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/|#?sheet=)?([\w-]{28,90})(?:[/?#].*)?$/)?.[1]
let id=idFrom(location.hash)||idFrom(get('id')),tabs=[],stamp=0,busy=false,failed=false,saved=false,db,day=0,page='plan',section=0,sub=0,filter='',star=false,selected=0,epoch=0,toastTimer
const orig=()=> 'https://docs.google.com/spreadsheets/d/'+id+'/edit'
const V=(r,k)=>r?.[k]?.v||''
const tab=name=>tabs.find(t=>t.name===name)
const trip=()=>tab('여행 일정'),weather=()=>tabs.find(t=>t.name.includes('날씨'))
const pages=[['plan','calendar','일정'],['book','ticket','예약'],['car','car','렌터카'],['find','pin','둘러보기'],['sky','cloud','날씨']]
const menu=(labels,i,action)=>'<div class="segments">'+labels.map((l,j)=>btn(action+':'+j,esc(l),i===j?'chosen':'')).join('')+'</div>'
const title=(s,n='')=>'<div class="title"><h2>'+esc(s)+'</h2><small>'+esc(n)+'</small></div>'
const dateString=t=>new Date(t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
function toast(s){clearTimeout(toastTimer);$('#toast').textContent=s;toastTimer=setTimeout(()=>$('#toast').textContent='',3200)}
function popup(heading,html){
 modal.innerHTML='<div class="title"><h2>'+esc(heading)+'</h2>'+btn('close',icon('close'),'circle','닫기')+'</div>'+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function field(c,copy=false){
 if(!c)return ''
 let body=esc(c.v)
 if(c.checked!==undefined)body=(c.checked?'☑ ':'☐ ')+body
 if(c.link&&c.link.startsWith(orig())&&page!=='raw'&&c.link.includes('range=A72'))body=btn('delay',body,'text')
 else if(c.link)body=anchor(c.link,(body&&body!==esc(c.link)?body:'링크 열기')+' ↗')
 if(c.loc&&!c.link)body=btn('internal:'+c.loc,body||'시트 이동','text')
 if(c.img)body+=btn('image:'+c.img,'<img src="'+esc(c.img)+'" alt="안내 사진 '+c.n+'" loading="lazy">','photo')
 if(c.photo)body+=btn('remote:'+c.photo,'사진 보기 '+icon('arrow'),'text')
 if(c.note)body+='<small class="note">'+esc(c.note)+'</small>'
 if(copy&&c.v)body+=btn('copy:'+c.v,icon('copy'),'copy','복사')
 return body
}
function rawRow(t,n){
 return '<article class="raw"><small>'+esc(t.name)+' · '+n+'행</small>'+Object.values(t.rows[n]||{}).map(c=>'<div><b>'+c.ref+'</b><div>'+field(c)+(c.f?'<details><summary>수식</summary><code>'+esc(c.f)+'</code></details>':'')+'</div></div>').join('')+'</article>'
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
function plan(){
 const t=trip(),days=groups()
 if(!days.length)return t?full(t):allTabs()
 day=Math.min(day,days.length-1)
 const {r,events}=days[day],date=md(V(r,'B')),w=forecast().find(x=>md(x.date)===date)
 const nearby=[...places(0),...places(1)].filter(p=>date&&md(V(p,'A'))===date)
 return '<section class="hero"><div><b>'+esc(daysLeft())+'</b> '+esc(V(t.rows[1],'I'))+'</div><h1>'+esc(V(t.rows[1],'A'))+'</h1><p>'+esc(V(t.rows[1],'E'))+'</p></section>'+
 '<div class="days">'+days.map(({r},i)=>btn('day:'+i,esc(V(r,'A'))+'<strong>'+esc((md(V(r,'B'))||V(r,'B')).split('/').at(-1))+'</strong>'+esc(V(r,'B').match(/[월화수목금토일]/)?.[0]||''),i===day?'chosen':'')).join('')+'</div>'+
 '<div class="route"><h2>'+esc(V(r,'D'))+'</h2><div>'+icon('bed')+esc(V(r,'G'))+'</div></div>'+
 (w?btn('page:sky',icon('cloud')+esc(w.date.split('·')[0]+'  '+w.desc+'   '+w.lo+' / '+w.hi)+icon('arrow'),'weather'):'')+
 '<div class="timeline">'+events.map(row=>{
 const kind=V(row,'A'),ico=({항공:'plane',이동:'car',렌터카:'car',숙소:'bed',공항:'ticket'})[kind]||'pin'
 return '<div class="event"><div class="time">'+esc(V(row,'B'))+'<small>'+esc(V(row,'C'))+'</small></div><span class="dot '+ico+'">'+icon(ico)+'</span><article><small>'+esc(kind)+'</small><h3>'+esc(V(row,'D'))+'</h3><p>'+esc(V(row,'G'))+'</p>'+(V(row,'I')?'<aside>'+esc(V(row,'I'))+'</aside>':'')+(kind==='렌터카'?btn('page:car','수령 안내 보기 '+icon('arrow'),'text'):['항공','숙소'].includes(kind)?btn('page:book','예약 정보 '+icon('arrow'),'text'):'')+'</article></div>'
 }).join('')+'</div>'+(nearby.length?title('이날 가볼 곳',nearby.length+'곳')+nearby.map(placeCard).join(''):'')+
 rawButton(t)
}
function values(r,cols,copy=false){return cols.split('').map(k=>field(r?.[k],copy)).filter(Boolean).join('<br>')}
function bookings(){
 const t=tab('예약 정보')
 if(!t)return allTabs()
 let labels={},s=0,html=title(t.name)
 for(const n of t.nums){
 const r=t.rows[n]
 if(n===1){html+='<p>'+values(r,'AE')+'</p>';continue}
 if(r.A?.num&&r.B&&!r.D&&r.E){s++;html+=title(V(r,'B'))+'<p>'+field(r.E)+'</p>';labels={};continue}
 if(['구분','순번','완료'].includes(V(r,'A'))){labels=r;continue}
 const passenger=s===2&&n!==7
 const body=Object.values(r).map(c=>'<div class="pair"><small>'+esc(V(labels,c.col))+'</small><div>'+field(c,(n===7&&c.col==='C'||passenger&&c.col==='D'||s===3&&c.col==='G'))+'</div></div>').join('')
 html+=passenger||n===7?'<details class="card"><summary>'+esc(n===7?V(r,'A'):'탑승자 '+V(r,'A')+' · 항공권 보기')+'</summary>'+body+'</details>':'<article>'+body+(V(r,'A')==='렌터카'?btn('page:car','수령 · 반납 안내','text'):'')+'</article>'
 }
 return html+rawButton(t)
}
function car(){
 const t=tab('렌터카 수령')
 if(!t)return allTabs()
 const labels=['수령','반납','준비물','지연 대응']
 const phone=V(t.rows[3],'A').match(/\+\d[\d-]+/)?.[0]
 const html=title('렌터카 안내')+menu(labels,section,'section')+(phone&&[0,3].includes(section)?'<a class="wide" href="tel:'+phone.replace(/-/g,'')+'">영업소 전화 · '+phone+'</a>':'')
 const range=[[1,53],[1,23],[54,71],[72,100]][section]
 let out=''
 for(const n of t.nums.filter(n=>n>=range[0]&&n<=range[1])){
 const r=t.rows[n],items=Object.values(r).filter(c=>section===1?c.col>='G':section!==0||c.col<'G'&&(c.col!=='E'||n!==1))
 if(!items.length)continue
 const start=section===0?n===1||r.A?.img||r.C?.num:section===1?[1,4,8,12,18].includes(n):[54,60,67,72,75,80,88,93].includes(n)
 if(start||!out)out+=(out?'</article>':'')+'<article>'
 out+='<div class="'+(start?'lead':'line')+'">'+items.map(c=>field(c,!!(c.v&&(/[ぁ-んァ-ン]/.test(c.v)||n===81)))).join(' ')+'</div>'
 }
 return html+'<div class="rental">'+out+'</article></div>'+rawButton(t)
}
function places(i){
 const t=tab(i?'식당':'행사·가볼 곳')
 return (t?.nums||[]).filter(n=>n>4).map(n=>t.rows[n]).filter(r=>Object.values(r).some(c=>c.col!=='C'&&(c.v||c.img||c.photo)))
}
function placeCard(r){
 const t=tab('식당')?.rows[Object.values(r)[0]?.n]===r?tab('식당'):tab('행사·가볼 곳')
 return '<article class="place"><small>'+esc([V(r,'A'),V(r,'E'),V(r,'F'),r.C?.checked?'♥ 찜':''].filter(Boolean).join(' · '))+'</small><h3>'+field(r.G)+'</h3><p>'+field(r.B)+'</p>'+
 Object.values(r).filter(c=>c.col>='H'||c.col==='D').map(c=>'<div class="pair"><small>'+esc(V(t?.rows[4],c.col))+'</small><div>'+field(c)+'</div></div>').join('')+'</article>'
}
function explore(){
 const t=tab(sub?'식당':'행사·가볼 곳'),a=places(sub),areas=[...new Set(a.map(r=>V(r,'E')).filter(Boolean))]
 if(!t)return allTabs()
 const list=a.filter(r=>(!filter||V(r,'E')===filter)&&(!star||r.C?.checked))
 return title('둘러보기',list.length+'곳')+menu(['행사 · 가볼 곳','식당'],sub,'sub')+'<div class="chips">'+btn('star','♥ 찜',star?'chosen':'')+['',...areas].map(v=>btn('area:'+v,esc(v||'전체'),filter===v?'chosen':'')).join('')+'</div>'+
 (list.map(placeCard).join('')||'<article><h3>'+(a.length?'조건에 맞는 장소가 없어요':'아직 등록한 곳이 없어요')+'</h3><p>공유 시트의 '+esc(t.name)+' 탭에 추가하면 다음 동기화 때 표시됩니다.</p>'+anchor(orig(),'공유 시트 열기 ↗')+'</article>')+rawButton(t)
}
function forecast(){
 const rows=weather()?.rows,a=[]
 if(!rows)return a
 for(const n of [4,15])for(const k of 'BEHKNQT'){
  const v=i=>V(rows[n+i],k)
  if(v(0))a.push({date:v(0),desc:v(4),hi:v(6),lo:V(rows[n+6],String.fromCharCode(k.charCodeAt(0)+1)),rain:v(7),snow:v(9)})
 }
 return a
}
function sky(){
 const t=weather()
 if(!t)return allTabs()
 const r=t.rows,w=forecast(),hours=t.nums.filter(n=>n>=57&&r[n].O?.num).slice(0,24),codes=new Map(t.nums.filter(n=>r[n].K?.num!=null).map(n=>[V(r[n],'K'),V(r[n],'L')]))
 const live=[38,45,51].map(n=>values(r[n],'AL')).join('<br>')
 return title(t.name,'시트 기준')+'<p>'+values(r[28],'GP')+'</p><div class="hours">'+hours.map(n=>{
 const x=r[n];return '<article><small>'+esc(V(x,'O').slice(-5))+'</small><strong>'+esc(V(x,'Q'))+'°</strong>'+esc(codes.get(V(x,'P'))||'')+'<small>체감 '+esc(V(x,'R'))+'°<br>강수 '+esc(V(x,'S'))+'%<br>눈 '+esc(V(x,'T'))+' cm</small></article>'
 }).join('')+'</div><article>'+values(r[37],'DJP')+'</article>'+title('일별 예보','최저 / 최고')+'<article>'+w.map(o=>'<div class="daily"><div>'+esc(o.date)+'<small>'+esc(o.rain+' · '+o.snow)+'</small></div><div>'+esc(o.desc)+'</div><b>'+esc(o.lo)+' / '+esc(o.hi)+'</b></div>').join('')+'</article><p>'+values(r[26],'AE')+'<br>'+values(r[27],'A')+'</p>'+title('라이브 카메라')+'<article class="live">'+live+'</article>'+rawButton(t)
}
function allTabs(){return title('전체 시트')+tabs.map(t=>btn('raw:'+t.index,icon('grid')+esc(t.name)+' '+icon('arrow'),'wide')).join('')}
function connect(){
 return '<section class="hero"><div>FAMILY TRIP</div><h1>우리 여행</h1><p>가족의 일정을 한눈에</p></section><article><h2>'+(busy?'시트를 불러오고 있어요':failed?'시트를 불러오지 못했어요':'공유 시트 연결')+'</h2><p>로그인 없이 볼 수 있는 Google Sheets 링크를 붙여넣으세요. 데이터는 이 기기에 저장됩니다. 개인 기기에서만 이용하세요.</p><input type="url" id="url" placeholder="Google Sheets 링크" aria-label="공유 시트 주소" autocomplete="off">'+btn('connect','연결하기','primary')+(id?btn('sync','다시 시도','wide')+anchor(orig(),'원본에서 권한 확인 ↗'):'')+'</article>'+install()
}
function install(){
 return '<details class="card"><summary>홈 화면에 설치하기</summary>'+(id?btn('copy:'+orig(),'시트 연결 주소 복사','wide'):'')+'<p>HTTPS 주소를 휴대폰 기본 브라우저에서 여세요.</p><p>iPhone · Safari → 공유 → 홈 화면에 추가 → 웹 앱으로 열기 → 추가</p><p>Android · Chrome → ⋮ → 홈 화면에 추가 → 설치</p><p>설치한 앱이 처음에 비어 있으면 원본 시트 링크를 다시 붙여넣으세요. 연결 후 오프라인 저장 상태를 확인하세요.</p></details>'
}
function bar(){
 head.innerHTML='<div class="top"><div class="brand"><img src="icon192.png" alt="">우리 여행</div>'+(tabs.length?btn('sync',icon('sync')+(busy?'확인 중':failed?'저장본':new Date(stamp).toTimeString().slice(0,5)),busy?'sync spin':'sync','새로고침')+btn('search',icon('search'),'circle','전체 검색')+btn('menu',icon('menu'),'circle','전체 메뉴'):'')+'</div>'
 nav.innerHTML=tabs.length?pages.map(([k,i,l])=>btn('page:'+k,icon(i)+l,k===page?'active':'')).join(''):''
 nav.hidden=!tabs.length
}
function render(reset=false){
 bar()
 const pos=main.querySelector('.hours')?.scrollLeft||0
 main.innerHTML=(tabs.length&&(failed||!saved)?'<div class="warn">'+(failed?'동기화 실패 · '+dateString(stamp)+' 저장본을 보고 있어요.':'기기 저장을 사용할 수 없어요. 온라인에서 이용하세요.')+'</div>':'')+
 (!tabs.length?connect():({plan,book:bookings,car,find:explore,sky,all:allTabs,raw:()=>title(tabs[selected]?.name||'전체')+btn('page:all','모든 탭','text')+(tabs[selected]?full(tabs[selected]):allTabs())})[page]())
 if(main.querySelector('.hours'))main.querySelector('.hours').scrollLeft=pos
 if(reset)window.scrollTo(0,0)
}
function settings(){
 popup('우리 여행','<article><b>최근 동기화 · '+esc(dateString(stamp))+'</b><p>'+(saved?'이 기기에 시트와 삽입 사진 저장됨':'기기 저장 실패')+'<br>'+(navigator.serviceWorker?.controller?'오프라인 실행 준비 완료':'오프라인 실행 미확인')+'<br>앱을 보는 동안 5분마다 확인합니다. 변경은 원본에서 해주세요. 외부 링크와 웹 사진에는 인터넷이 필요합니다.</p>'+btn('sync','지금 동기화','primary')+anchor(orig(),'원본 시트에서 수정 ↗','wide')+'</article>'+install()+allTabs()+'<p>연결을 해제하면 이 앱에 저장한 여행 정보가 삭제됩니다. 원본 시트는 유지됩니다.</p>'+btn('forget','이 기기에서 연결 해제','wide'))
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
function show(data){
 const parsed=unpack(data.bytes)
 const next=JSON.stringify(parsed.map(t=>[t.name,t.cells]),(k,v)=>k==='img'?true:v)
 stamp=data.stamp
 if(next===signature){dispose(parsed);return false}
 const first=!tabs.length
 dispose(tabs);tabs=parsed;signature=next
 if(first){day=Math.max(0,groups().findIndex(d=>md(V(d.r,'B'))===md(localDate())))}
 return true
}
async function sync(manual=false){
 if(!id||busy)return
 const run=epoch
 busy=true;bar()
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000)
 let changed=false,prev=failed,wasSaved=saved
 try{
 const resp=await fetch(orig().replace('/edit','/export?format=xlsx'),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal})
 if(!resp.ok||Number(resp.headers.get('content-length'))>25000000)throw Error('HTTP')
 const data={id,bytes:await resp.arrayBuffer(),stamp:Date.now()}
 if(run!==epoch)return
 changed=show(data);failed=false;set('id',id)
 try{await storage('put',data);saved=true}catch{saved=false}
 if(manual)toast(changed?'새 내용을 불러왔어요':'최신 상태입니다')
 }catch{if(run===epoch){failed=true;if(manual)toast('인터넷과 시트 공유 권한을 확인하세요')}}
 finally{
 clearTimeout(timer)
 if(run===epoch){busy=false;if(changed||prev!==failed||wasSaved!==saved||!tabs.length)render();else bar()}
 }
}
modal.addEventListener('close',()=>{if(!modal.open)modal.replaceChildren()})
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-a]')
 if(!b)return
 const [a,...rest]=b.dataset.a.split(':'),v=rest.join(':')
 if(a==='close')return modal.close()
 if(a==='copy'){try{await navigator.clipboard.writeText(v);if(modal.open)b.textContent='복사 완료';else toast('복사했어요')}catch{popup('길게 눌러 복사','<p>'+esc(v)+'</p>')}return}
 if(a==='menu')return settings()
 if(a==='search'){popup('전체 검색','<input id="query" type="search" placeholder="장소, 항공편, 예약 정보" aria-label="검색어"><div id="results"></div>');$('#query').oninput=e=>search(e.target.value);$('#query').focus();return search('')}
 if(a==='remote'&&v.startsWith('https://'))return popup('장소 사진','<img class="zoom" referrerpolicy="no-referrer" src="'+esc(v)+'" alt="웹 사진을 불러오지 못하면 아래 링크로 확인하세요.">'+anchor(v,'사진 원본 열기 ↗','wide'))
 if(a==='image')return popup('안내 사진','<img class="zoom" src="'+esc(v)+'" alt="확대 사진">')
 if(a==='forget')return popup('연결을 해제할까요?',btn('clear','저장 정보 삭제','primary')+btn('close','취소','wide'))
 if(a==='internal'){const t=tabs.find(x=>v.includes(x.name));if(t){selected=t.index;page='raw'}else return window.open(orig()+'#'+v,'_blank','noopener')}
 if(a==='clear'){
  epoch++;busy=false
  try{await storage('delete')}catch{if(saved)return popup('삭제 실패','브라우저 설정에서 사이트 데이터를 삭제하세요.')}
  set('id','');id=null;dispose(tabs);tabs=[];signature='';failed=saved=false;page='plan';history.replaceState(null,'',location.href.split('#')[0])
 }
 if(a==='connect'){
 const next=idFrom($('#url').value)
 if(!next)return toast('Google Sheets 링크를 확인하세요')
 if(busy)return toast('연결 중입니다')
 id=next;sync(true);return render()
 }
 modal.close()
 if(a==='sync')return sync(true)
 if(a==='page'){page=v;if(page==='car')section=0}
 if(a==='delay'){page='car';section=3}
 if(a==='day')day=+v
 if(a==='sub'){sub=+v;filter='';star=false}
 if(a==='area')filter=v
 if(a==='star')star=!star
 if(a==='section')section=+v
 if(a==='raw'){page='raw';selected=+v}
 render(true)
})
async function init(){
 if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>toast('오프라인 앱 설치 실패'))
 try{db=await openDB();const cache=await storage('get');if(cache&&(!id||id===cache.id)){id=cache.id;show(cache);saved=true}}catch{}
 if(id)sync()
 render()
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-stamp>30000)sync()})
 window.addEventListener('online',()=>sync())
 window.addEventListener('offline',()=>{if(tabs.length){failed=true;render()}})
 setInterval(()=>{if(!document.hidden)sync()},300000)
}
init()
