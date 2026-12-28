'use strict'
const wallet=(()=>{
 const tools=[['pass','ticket','탑승권'],['entry','qr','입국 QR'],['voucher','folder','바우처']]
 const symbols={
  qr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM6.5 6.5h.1m10.9 0h.1m-11.1 11h.1M14 14h3v3h-3zM21 14v3m-7 4h3m4-1v1',
  folder:'M3 7V5a2 2 0 0 1 2-2h5l3 4h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zm0 1h18M7 13h9m-9 4h6',
  back:'M15 5l-7 7 7 7',down:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  lock:'M4 10h16v11H4zM7 10V7a5 5 0 1 1 10 0v3m-5 5v2',
  fit:'M9 9H4M9 9V4m6 5h5m-5 0V4M9 15H4m5 0v5m6-5h5m-5 0v5',
  expand:'M4 9V4h5M15 4h5v5m0 6v5h-5M4 15v5h5',
  file:'M5 3h9l5 5v13H5zM13 3v6h6m-11 4h8m-8 4h6',
  home:'M2 11l10-8 10 8m-17-2v12h14V9M10 21v-7h4v7'
 }
 const mark=k=>symbols[k]?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[k]+'"/></svg>':icon(k)
 const control=(action,body,cls='',label='')=>'<button type="button" data-wallet="'+action+'" class="'+cls+'"'+(label?' aria-label="'+esc(label)+'"':'')+'>'+body+'</button>'
 const official=()=>'<div class="wa-official"><div><h3 lang="en">Visit Japan Web</h3><p>입국심사 · 세관신고</p></div>'+anchor('https://www.vjw.digital.go.jp/','공식 사이트 '+mark('external'),'wa-open')+'</div>'
 const guide=()=>anchor('https://services.digital.go.jp/ko/visit-japan-web','일본 디지털청 한국어 안내 '+mark('external'),'wa-guide')
 const linkHelp='탑승권이 열리는 기기에서 ☰ 전체 메뉴 → 가족에게 설치 링크 보내기 → 가족 설치 링크 복사를 선택하세요. 이 기기에서만 붙여넣고 링크를 공개하지 마세요.'
 let panel,section,screen,who=0,reader,draft,instance,trigger,notice='',group='',origin=0,working=false
 let leg='inbound'
 let urls=[]
 function url(bytes,type){
  const s=URL.createObjectURL(bytes instanceof Blob?bytes:new Blob([bytes],{type}))
  urls.push(s)
  return s
 }
 function release(){
  for(const src of urls)URL.revokeObjectURL(src)
  urls=[]
 }
 function shortcuts(){
  return '<div class="wa-short" role="group" aria-label="여행 서류">'+tools.map(([k,m,label])=>
   control(k,'<span>'+mark(m)+'</span>'+label,'wa-'+k)).join('')+'</div>'
 }
 function rental(){
  return control('car',mark('ticket')+'렌터카 바우처'+mark('arrow'),'wa-rent')
 }
 function status(c){
  if(!c?.token)return mark('lock')+'가족 링크로 연결'
  if(c.errors.index==='unsupported')return '이 브라우저에서는 서류를 열 수 없어요'
  if(c.errors.index==='locked')return mark('lock')+'가족 링크 확인 필요'
  if(Object.keys(c.errors).length)return '일부 서류를 가져오지 못했어요'
  if(!c.info||c.fetching.size)return mark('sync')+'서류 저장 중'
  if(c.saved.size!==c.info.groups.length+(c.sharedTag?2:1))return '기기 저장 공간을 확인하세요'
  return mark('check')+'서류 저장 완료'
 }
 function refresh(){
  const c=tripVault.state
  document.querySelectorAll('[data-wa-status]').forEach(el=>{el.innerHTML=status(c)})
  // A slow first spreadsheet export must not hold up a boarding pass.
  if(c?.info&&!tabs.length&&main.querySelector('.hero')&&!main.querySelector('.wa-short')){
   main.querySelector('.hero').insertAdjacentHTML('afterend',shortcuts())
   document.getElementById('arrival')?.dispatchEvent(new CustomEvent('trip-ready',{detail:{}}))
  }
  if(!panel?.open||working)return
  if(instance!==c){close();return}
  if(c?.info&&panel.querySelector('[data-wa-booking]')&&returnPass.ready(c)){draw(true);return}
  const pending=panel.querySelector('[data-wa-pending]')
  if(pending&&(!pending.dataset.waPending||!c?.fetching.has(pending.dataset.waPending)))draw(true)
  const retry=panel.querySelector('.wa-try')
  if(retry)retry.innerHTML=Object.keys(c.errors).length&&!c.errors.index?control('retry','다시 시도'):''
 }
 function open(next,el){
  tripVault.attach()
  const c=tripVault.state
  if(!c)return
  if(instance!==c){who=0;leg='inbound'}
  instance=c
  trigger=el
  section=next==='car'?'voucher':next
  group=next==='car'?'car':''
  screen='list';draft=null;reader=null;notice='';origin=0
  panel=document.createElement('dialog')
  panel.className='wa'
  panel.setAttribute('aria-labelledby','wa-title')
  panel.addEventListener('cancel',e=>{e.preventDefault();back()})
  panel.addEventListener('close',cleanup,{once:true})
  panel.addEventListener('keydown',e=>{
   if(e.target.closest('input,select,textarea')||working)return
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    const step=e.key==='ArrowRight'?1:-1
    if(screen==='reader'&&!reader.zoom){turn(step);e.preventDefault()}
    else if(screen==='list'&&section==='pass'&&instance.info){select(who+step);e.preventDefault()}
   }
  })
  document.body.append(panel)
  draw()
  panel.showModal()
 }
 function cleanup(e){
  const d=e.target
  d.remove()
  if(panel!==d)return
  panel=null;reader=null;draft=null;notice='';working=false
  release()
  if(trigger?.isConnected)trigger.focus({preventScroll:true})
  trigger=null
 }
 function close(){if(panel?.open)panel.close()}
 function back(){
  if(working)return
  if(screen==='list')return close()
  screen='list';reader=null
  draft=null;notice=''
  draw()
  if(screen==='list')panel.querySelector('.wa-scroll').scrollTop=origin
 }
 function tabsHTML(){
  return '<div class="wa-tabs" role="group" aria-label="서류 종류">'+tools.map(([k,m,label])=>
   '<button type="button" data-wallet="'+k+'" aria-pressed="'+(k===section)+'">'+mark(m)+label+'</button>').join('')+'</div>'
 }
 function access(c){
  const fails=c?.errors.index
  const missing=!c?.token||fails==='locked'
  const info=missing?(fails?'이 링크로는 서류를 열 수 없어요. ':'')+linkHelp:
   fails==='unsupported'?'최신 Safari 또는 Chrome에서 열어 주세요.':fails?'인터넷에 연결한 뒤 다시 시도해 주세요.':'탑승권과 가족 정보를 불러오고 있어요.'
  return (section==='entry'?official()+guide():'')+'<div class="wa-empty" data-wa-pending="index">'+mark(missing?'lock':'folder')+'<h3>'+(missing?'가족 전용 서류':fails?'서류를 열지 못했어요':'여행 서류 준비 중')+'</h3><p>'+esc(info)+'</p>'+
   (missing?control('connect','가족 링크 연결','wa-primary'):fails==='network'?control('retry','다시 시도','wa-primary'):'')+'</div>'
 }
 function people(c,seat=false){
  const passengers=seat?c.packs[leg].info.people:c.info.people
  const empty=leg==='inbound'&&c.fetching.has(c.sharedTag)?'확인 중':'미등록'
  return '<div class="wa-people" role="group" aria-label="가족 선택">'+passengers.map((p,i)=>
   '<button type="button" data-wallet="who-'+i+'" aria-pressed="'+(i===who)+'"><b>'+esc(p.name)+'</b>'+(seat?'<span>'+esc(p.seat||empty)+'</span>':'')+'</button>').join('')+'</div>'
 }
 function savePdf(bytes,name){
  return '<a class="wa-pdf" download="'+esc(name)+'.pdf" href="'+url(bytes,'application/pdf')+'" target="_blank" rel="noopener noreferrer">'+mark('down')+'원본 PDF</a>'
 }
 const legLabel=()=>leg==='inbound'?'귀국편':'출국편'
 function flightTabs(c){
  const {origin,dest}=c.info.flight
  const choice=(key,label,from,to)=>'<button type="button" data-wallet="leg-'+key+'" aria-pressed="'+(key===leg)+'"><b>'+label+'</b><span>'+esc(from)+' → '+esc(to)+'</span></button>'
  return '<div class="wa-legs" role="group" aria-label="항공편 선택">'+choice('index','출국편',origin,dest)+choice('inbound','귀국편',dest,origin)+'</div>'
 }
 function returnTools(c,ready){
  const pack=c.packs.inbound,people=pack.info.people
  const count=people.filter(p=>p.flight).length
  const title=people[who].shared?'가족 공유 탑승권':'귀국 탑승권'
  const heading='<div class="wa-sub"><h3>'+title+'</h3><small>'+count+' / '+people.length+'명 등록</small></div>'
  if(c.fetching.has(c.sharedTag))return heading+sharedProgress(c)
  const warning=c.errors[c.sharedTag]?'<p class="wa-tip" role="status">가족 공유본을 불러오지 못했어요. 인터넷 연결 후 다시 시도해 주세요.</p>':''
  if(!returnPass.ready(c)){
   if(count===people.length)return heading+warning+'<span hidden data-wa-booking></span>'
   return heading+warning+'<p class="wa-tip" data-wa-booking role="status">탑승권을 추가하려면 인터넷에 연결해 귀국편 예약 정보를 동기화해 주세요.</p>'
  }
  const message=c.scanning?c.progress:c.scanResult
  const state=message?'<p class="wa-tip" role="status">'+esc(message)+'</p>':''
  const upload=control('passfile',mark('file')+(ready?'탑승권 추가 · 교체':'귀국 탑승권 등록'),'wa-primary')
  const inspect=control('scanpass','기존 PDF 확인','wa-plain')
  const note=c.packs[c.sharedTag]?'가족 공유본은 기존 가족 링크로 열 수 있어요. 직접 교체한 탑승권은 이 기기에만 저장됩니다.':'탑승권 PDF나 QR 캡처를 한 번에 선택할 수 있어요. 직접 등록한 파일은 이 기기에만 암호화해 저장되며 연결 해제 시 삭제돼요.'
  return heading+warning+
   state+(c.scanning?'':'<div class="wa-row">'+upload+(count<people.length?inspect:'')+'</div>')+
   '<div class="wa-private">'+mark('lock')+'<span>'+note+'</span></div>'
 }
 function sharedProgress(c){
  return '<p class="wa-tip" data-wa-pending="'+c.sharedTag+'" role="status">가족이 공유한 귀국 탑승권을 열고 있어요…</p>'
 }
 function airlineLinks(){
  const copy=returnPass.reference()?control('airref',mark('copy')+'예약번호 복사','wa-plain'):''
  const link=anchor('https://www.jinair.com/','진에어 열기 '+mark('external'),'wa-open')
  return '<div class="wa-airline"><div class="wa-row">'+copy+link+'</div></div>'
 }
 function checkinInfo(f){
  const [hour,minute]=f.depart.split(':').map(Number)
  const before=n=>new Date(Date.UTC(2000,0,1,hour,minute-n)).toISOString().slice(11,16)
  const schedule=f.fromCode==='CTS'&&f.toCode==='PUS'&&/^LJ/i.test(f.number)&&Number.isFinite(minute)?
   '<p class="wa-deadline">모바일 마감 '+before(90)+' · 공항 수속 마감 '+before(50)+'</p>':''
  return schedule+'<p>진에어에서 <b>체크인</b>을 누르고 예약번호와 영문 이름으로 가족을 조회하세요.</p>'+
   airlineLinks()
 }
 function pendingPass(c,p){
  const f=returnPass.booking(c)
  return '<section class="wa-ticket" aria-label="귀국편 예약 정보">'+flightHeader(f)+
   '<div class="wa-name"><div><h3>'+esc(p.name)+'</h3><span>'+esc(p.en)+'</span></div><small>예약 정보</small></div>'+
   '<div class="wa-stub"><div><small>출발</small><b>'+esc(f.depart||'—')+'</b></div><div><small>도착 예정</small><b>'+esc(f.arrive||'—')+'</b></div></div>'+
   '<div class="wa-missing"><b>'+(p.damaged?'저장된 파일을 다시 등록해 주세요':'귀국 탑승권 미등록')+'</b>'+
   checkinInfo(f)+'</div></section>'
 }
 async function scanPasses(c,files,existing=false){
  if(c.scanning||!c.info||!files.length)return
  c.scanning=true
  c.progress=existing?'기존 PDF를 확인하고 있어요…':'탑승권을 확인하고 있어요…'
  const visible=()=>panel?.open&&c===instance&&c===tripVault.state&&section==='pass'&&screen==='list'&&leg==='inbound'
  const update=()=>{if(visible())draw(true)}
  update()
  const saved=new Set(),issues=new Map()
  const report=(reason,n)=>{
   if(!issues.has(reason))issues.set(reason,[])
   issues.get(reason).push(n)
  }
  let skipped=0,pages=0
  try{
   for(const [index,file] of files.entries()){
    if(c!==tripVault.state)return
    const stats={pages:0},n=index+1
    let matched=false
    if(!existing){
     c.progress='탑승권 확인 중 · '+n+' / '+files.length+'개 파일'
     const el=visible()&&panel.querySelector('.wa-tip')
     if(el)el.textContent=c.progress
    }
    try{
     for await(const {i,otherBooking,files:parts} of returnPass.read(c,file,stats)){
      if(c!==tripVault.state)return
      const p=c.packs.inbound.info.people[i]
      matched=true
      if(saved.has(i)){skipped++;continue}
      if(otherBooking&&(existing||!visible()||!confirm(p.name+' 님의 탑승권과 가족 예약번호가 달라요. 원본을 확인하셨다면 이 탑승권을 등록할까요?'))){
       report('different',n);continue
      }
      if(p.flight&&(existing||!confirm(p.name+' 님의 귀국 탑승권을 교체할까요?'))){skipped++;continue}
      try{await tripVault.savePass(c,i,parts)}catch{throw Error('storage')}
      if(!saved.size&&visible())who=i
      saved.add(i)
     }
     if(!matched&&!existing)report(stats.reservation?'receipt':'unmatched',n)
    }catch(e){report(e.message,n)}
    pages+=stats.pages
   }
   const messages={
    storage:'기기 저장 공간을 확인한 뒤 다시 등록해 주세요.',booking:'예약 정보를 동기화한 뒤 다시 확인하세요.',
    size:'16MB 이하, 16쪽 이하의 파일을 선택하세요.',different:'예약번호가 달라 등록하지 않았어요.',
    receipt:'예약번호 QR을 확인했어요. 체크인 후 발급된 탑승권을 선택해 주세요.',
    unmatched:'일치하는 귀국편 QR을 찾지 못했어요. 탑승권 QR 전체가 보이는지 확인해 주세요.'
   }
   const details=Array.from(issues,([reason,positions])=>{
    const label=files.length>1&&!existing?'파일 '+positions.join('·')+'번 — ':''
    return label+(messages[reason]||'파일을 읽지 못했어요. PDF나 선명한 JPG, PNG 캡처를 선택해 주세요.')
   })
   c.scanResult=[existing&&pages?'기존 PDF '+pages+'쪽을 확인했어요.':'',
    saved.size?saved.size+'명의 귀국 탑승권을 저장했어요.':'',skipped?'이미 등록된 탑승권은 유지했어요.':'',
    existing&&!saved.size&&!skipped&&!issues.size?'귀국편 QR을 찾지 못했어요. 발급된 탑승권을 등록해 주세요.':'',...details].filter(Boolean).join('\n')
  }finally{
   c.scanning=false
   update()
  }
 }
 function scanExisting(c){
  if(c!==tripVault.state||c.scanning)return
  const pdfs=c.info.people.map((p,i)=>c.packs.index['pass'+i+'.pdf']).filter(data=>data?.length)
  void scanPasses(c,pdfs.map(data=>new Blob([data],{type:'application/pdf'})),true)
 }
 function choosePass(c){
  if(c.scanning)return
  const input=document.createElement('input')
  input.type='file';input.accept=returnPass.accept;input.multiple=true;input.hidden=true
  input.onchange=()=>{const files=Array.from(input.files);input.remove();if(c===tripVault.state)void scanPasses(c,files)}
  input.oncancel=()=>input.remove()
  panel.append(input);input.click()
 }
 function passDownload(pack,i,name){
  const pdf=pack['pass'+i+'.pdf']
  if(pdf)return savePdf(pdf,name)
  return '<a class="wa-pdf" download="'+esc(name)+'" href="'+url(pack.original[i])+'" target="_blank" rel="noopener noreferrer">'+mark('down')+'원본 사진</a>'
 }
 function flightHeader(f){
  return '<div class="wa-flight"><div><b>'+esc(f.airline)+(f.number?' · '+esc(f.number):'')+'</b><span>'+esc(f.date)+' '+legLabel()+'</span></div>'+
   '<div class="wa-route"><div><strong>'+esc(f.fromCode)+'</strong>'+esc(f.origin)+'</div><i></i>'+mark('plane')+'<i></i><div><strong>'+esc(f.toCode)+'</strong>'+esc(f.dest)+'</div></div></div>'
 }
 function pass(c){
  const a=c.packs[leg],p=a.info.people[who],f=p.flight||a.info.flight,i=who
  const top=flightTabs(c)+people(c,true)
  if(leg==='inbound'&&!f&&c.fetching.has(c.sharedTag))return top+sharedProgress(c)
  if(leg==='inbound'&&!c.sharedTag&&!c.checkedOld&&!c.scanning&&returnPass.ready(c)){
   c.checkedOld=true
   if(!a.info.people.some(q=>q.flight))queueMicrotask(()=>scanExisting(c))
  }
  if(!f)return top+pendingPass(c,p)+returnTools(c,false)
  return top+'<section class="wa-ticket" aria-label="'+legLabel()+' 모바일 탑승권">'+flightHeader(f)+
   '<div class="wa-name"><div><h3>'+esc(p.name)+'</h3><span>'+esc(p.en)+'</span></div><div><small>좌석</small><b>'+esc(p.seat||'미등록')+'</b></div></div>'+
   '<div class="wa-stub"><div><small>탑승</small><b>'+esc(p.board||f.board||'미정')+'</b></div><div><small>출발</small><b>'+esc(f.depart)+'</b></div><div><small>도착 예정</small><b>'+esc(f.arrive)+'</b></div></div>'+
   '<div class="wa-code">'+control('bigqr','<img draggable="false" src="'+url(a['qr'+i+'.png'],'image/png')+'" alt="'+esc(p.name)+' 탑승권 QR">','','탑승권 QR 크게 보기')+'<small>누르면 QR이 커져요</small></div>'+
   '<div class="wa-actions">'+control('original',mark('expand')+'탑승권 원본')+passDownload(a,i,p.name+' '+legLabel()+' 탑승권')+'</div></section>'+
   '<p class="wa-caption">탑승구와 탑승 시각은 공항 전광판과 원본에서 확인하세요.</p>'+(leg==='inbound'?airlineLinks()+returnTools(c,true):'')
 }
 function entry(c){
  const rows=c.info.people.map((p,i)=>{
   const has=!!c.local[i]
   return '<div class="wa-traveller"><span>'+mark('person')+'</span><div><b>'+esc(p.name)+'</b><small>'+esc(has?'이 기기에 저장됨':c.bad[i]?'이미지 확인 필요':'미등록')+'</small></div>'+
    control((has?'showqr-':'pick-')+i,has?'QR 보기 '+mark('arrow'):mark('plus')+'등록',has?'wa-filled':'wa-add',p.name+' 입국 QR '+(has?'보기':'등록'))+'</div>'
  }).join('')
  return official()+'<div class="wa-sub"><h3>가족별 입국 QR</h3><small>'+Object.keys(c.local).length+' / '+c.info.people.length+'</small></div>'+
   '<div class="wa-card">'+rows+'</div>'+
   '<p class="wa-tip">공식 사이트에서 가족별로 발급받은 입국심사·세관신고 QR 화면을 캡처해 등록하세요. 면세 QR은 제외해 주세요.</p>'+
   '<div class="wa-private">'+mark('lock')+'<span>이 기기에만 암호화해 저장해요. 가족에게 전송되지 않으며 앱 연결을 해제하면 삭제돼요.</span></div>'+guide()
 }
 function qrPage(c){
  const p=c.info.people[who],preview=screen==='preview'
  const img=preview?draft.file:c.local[who]
  if(!img)return entry(c)
  let actions
  if(preview){
   actions='<p class="wa-tip">'+(draft.detected?'사진에서 QR을 찾았어요.':'QR을 자동으로 읽지 못했어요. 선명한 사진인지 확인해 주세요.')+' '+esc(p.name)+' 님의 입국심사·세관신고 화면이 맞는지 확인하세요.</p>'+
    '<div class="wa-row">'+control('pick-'+who,'다시 선택','wa-plain')+control('saveqr',c.local[who]?'이 사진으로 교체':'이 기기에 저장','wa-primary')+'</div>'
  }else if(screen==='remove'){
   actions='<p class="wa-tip">이 기기에서 '+esc(p.name)+' 님의 입국 QR을 삭제할까요?</p><div class="wa-row">'+control('cancelremove','취소','wa-plain')+control('erase','삭제하기','wa-primary wa-red')+'</div>'
  }else{
   actions='<div class="wa-row">'+control('pick-'+who,'사진 교체','wa-plain')+control('remove','삭제','wa-plain wa-danger')+'</div>'
  }
  return (preview?'':people(c))+'<h3 class="wa-image-name">'+esc(p.name)+' · 입국심사 및 세관신고</h3>'+
   '<div class="wa-scan"><img src="'+url(img)+'" alt="'+esc(p.name)+' 입국 QR"></div>'+actions
 }
 function vouchers(c){
  return c.info.groups.filter(g=>!group||group===g.key).map(g=>{
   const ready=c.packs[g.key],err=c.errors[g.key]
   const state=ready?'':err?'<div class="wa-fetch">불러오지 못했어요.'+control('retry','다시 시도','wa-add')+'</div>':'<div class="wa-fetch" data-wa-pending="'+g.key+'">서류를 불러오고 있어요…</div>'
   const detail=g.booking?control('confirmation',mark('ticket')+'<b>예약 확인</b>'+mark('arrow'),'wa-doc'):''
   return '<section class="wa-card wa-book"><div class="wa-company"><span>'+mark(g.key==='hotel'?'bed':g.key)+'</span><div><h3>'+esc(g.title)+'</h3><small>'+esc(g.name)+'</small></div></div>'+
    '<div class="wa-dates">'+g.times.map((t,i)=>'<div><small>'+esc(g.captions[i])+'</small><b>'+esc(t)+'</b></div>').join('')+'</div>'+
    '<div class="wa-ref"><div><small>'+esc(g.label)+'</small><b>'+esc(g.number)+'</b></div>'+control('copy-'+g.key,mark('copy'),'wa-copy',g.title+' '+g.label+' 복사')+'</div>'+
    detail+state+(ready?g.docs.map((d,i)=>control('doc-'+g.key+'-'+i,mark('file')+'<b>'+esc(d.title)+'</b><small>'+d.count+'쪽</small>'+mark('arrow'),'wa-doc')).join(''):'')+'</section>'
  }).join('')+(group?control('voucher','바우처 전체 보기 '+mark('arrow'),'wa-all'):'')
 }
 function confirmation(c){
  const g=c.info.groups.find(g=>g.booking),b=g.booking
  return '<section class="wa-book wa-card"><div class="wa-company"><span>'+mark('home')+'</span><div><h3>에어비앤비 예약 확정</h3><small>'+esc(b.name)+'</small></div></div>'+
   '<div class="wa-ref"><div><small>예약 코드</small><b>'+esc(b.ref)+'</b></div>'+control('copy-home',mark('copy'),'wa-copy','예약 코드 복사')+'</div>'+
   '<div class="wa-mail"><small>예약 확정 메일 발췌</small><p>'+esc(b.confirmation)+'</p></div>'+
   anchor(b.link,'에어비앤비에서 일정표 보기 '+mark('external'),'wa-doc')+
   anchor(b.mail,'예약자 Gmail에서 원문 열기 '+mark('external'),'wa-doc')+'</section><p class="wa-caption">원문을 열려면 해당 계정으로 로그인해야 해요.</p>'
 }
 function article(c){
  if(!c?.info||c.fetching.has('index'))return access(c)
  if(screen==='confirmation')return confirmation(c)
  if(screen==='preview'||screen==='savedqr'||screen==='remove')return qrPage(c)
  if(screen==='bigqr'){
   const a=c.packs[leg],p=a.info.people[who]
   return '<div class="wa-big"><small>'+legLabel()+' · '+esc((p.flight||a.info.flight).number)+'</small><h3>'+esc(p.name)+' · '+esc(p.seat||'미등록')+'</h3><span>'+esc(p.en)+'</span>'+
    control('back','<img src="'+url(a['qr'+who+'.png'],'image/png')+'" alt="탑승권 QR">','','기본 크기로 보기')+'</div>'+people(c,true)
  }
  return section==='pass'?pass(c):section==='entry'?entry(c):vouchers(c)
 }
 function viewer(c){
  const r=reader,{doc,pack,n}=r
  const pages=doc.count>1
  const src=r.pass?url(pack[doc.key+'.jpg'],'image/jpeg'):url(pack[doc.key+'-'+n+'.webp'],'image/webp')
  return '<div class="wa-tools">'+control('zoom',mark(r.zoom?'fit':'expand')+(r.zoom?'맞추기':'확대'))+(r.pass?passDownload(pack,who,doc.title):savePdf(pack[doc.key+'.pdf'],doc.title))+'</div>'+
   (doc.jumps?.length?'<div class="wa-jumps">'+doc.jumps.map(([label,i])=>'<button type="button" data-wallet="jump-'+i+'" aria-pressed="'+(i===n)+'">'+esc(label)+'</button>').join('')+'</div>':'')+
   '<div class="wa-paper'+(r.zoom?' wa-zoom':'')+'" tabindex="0" aria-label="서류 보기"><img alt="'+esc(doc.title)+' '+(n+1)+'쪽" src="'+src+'"></div>'+
   (pages?'<div class="wa-pages"><button type="button" data-wallet="prev" '+(n===0?'disabled':'')+'>'+mark('back')+'이전</button>'+
    '<select aria-label="페이지 선택">'+Array.from({length:doc.count},(_,i)=>'<option '+(i===n?'selected':'')+' value="'+i+'">'+(i+1)+' / '+doc.count+'</option>').join('')+
    '</select><button type="button" data-wallet="next" '+(n===doc.count-1?'disabled':'')+'>다음'+mark('arrow')+'</button></div>':'')
 }
 function draw(keep=false,focusAction=''){
  if(!panel||instance!==tripVault.state)return
  const c=instance,scrollTop=keep?panel.querySelector('.wa-scroll')?.scrollTop:0
  const title=screen==='reader'?reader.doc.title:screen==='confirmation'?'에어비앤비':screen==='preview'?'입국 QR 등록':
   screen==='bigqr'?'탑승권 QR':screen==='savedqr'||screen==='remove'?'Visit Japan Web':'여행 서류'
  const pending=section==='pass'&&leg==='inbound'&&c.packs.inbound?.info.people.some(p=>!p.flight)
  const head='<div class="wa-top">'+(screen==='list'?mark('folder'):control('back',mark('back'),'wa-circle','뒤로'))+
   '<h2 id="wa-title">'+esc(title)+'</h2>'+(screen==='list'&&c.token&&!pending?'<small class="wa-badge" data-wa-status>'+status(c)+'</small>':'')+control('close',mark('close'),'wa-circle','서류 닫기')+'</div>'
  release()
  panel.dataset.view=screen
  panel.innerHTML=head+(screen==='list'?tabsHTML():'')+
   (screen==='reader'?viewer(c):'<div class="wa-scroll">'+article(c)+
    (screen==='list'&&c.token?'<div class="wa-try">'+(Object.keys(c.errors).length&&!c.errors.index?control('retry','다시 시도'):'')+'</div>':'')+
    '</div>')+'<div class="wa-notice" role="status">'+esc(notice)+'</div>'
  const select=panel.querySelector('select')
  if(select)select.onchange=()=>jump(+select.value)
  const scroll=panel.querySelector('.wa-scroll')
  if(scroll)scroll.scrollTop=scrollTop||0
  const target=focusAction?panel.querySelector('[data-wallet="'+focusAction+'"]'):null
  if(panel.open)(target||panel.querySelector('.wa-circle'))?.focus({preventScroll:true})
 }
 function select(n){
  if(!instance?.info?.people[n])return
  if(screen==='bigqr'&&leg==='inbound'&&!instance.packs.inbound.info.people[n].flight)screen='list'
  who=n
  if(section==='entry'&&!instance.local[n]){screen='list';notify('아직 입국 QR이 등록되지 않았어요.')}
  draw(false,'who-'+n)
 }
 function jump(n,focus=''){
  if(n<0||n>=reader.doc.count)return
  reader.n=n;reader.zoom=false
  draw(false,focus)
 }
 function turn(step){if(reader)jump(reader.n+step,step===1?'next':'prev')}
 let timer
 function notify(msg){
  notice=msg
  const el=panel?.querySelector('.wa-notice')
  if(el)el.textContent=msg
  clearTimeout(timer)
  timer=setTimeout(()=>{notice='';const live=panel?.querySelector('.wa-notice');if(live)live.textContent=''},3600)
 }
 async function inspect(file,i,d){
  if(!file||d!==panel||working)return
  if(file.size>16*1024*1024||!/^image\/(png|jpeg|webp|heic|heif)$/.test(file.type)){
   notify('16MB 이하의 QR 화면 사진을 선택하세요.');return
  }
  const image=new Image(),src=URL.createObjectURL(file)
  working=true
  try{
   image.src=src
   await image.decode()
   if(d!==panel||!d.open)return
   const w=image.naturalWidth,h=image.naturalHeight
   if(w<80||h<80||w*h>40000000)throw Error('dimensions')
   const canvas=document.createElement('canvas')
   const scale=Math.min(1,1320/Math.max(w,h))
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
   const ctx=canvas.getContext('2d')
   ctx.drawImage(image,0,0,canvas.width,canvas.height)
   const data=ctx.getImageData(0,0,canvas.width,canvas.height)
   let result
   try{result=jsQR(data.data,data.width,data.height,{inversionAttempts:'dontInvert'})}catch{}
   if(/^M[1-9].{28}[A-Z]{6}/.test(result?.data||'')){
    notify('항공 탑승권 대신 Visit Japan Web 입국 QR을 선택하세요.');return
   }
   const detected=!!result
   const fingerprint=async blob=>new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())).join('.')
   const hash=await fingerprint(file)
   for(const [other,img] of Object.entries(instance.local)){
    if(+other!==i&&img.size===file.size&&await fingerprint(img)===hash){
     notify('다른 가족에게 등록한 사진이에요. 이름과 QR을 확인하세요.');return
    }
   }
   if(d!==panel||!d.open)return
   canvas.width=canvas.height=1
   draft={file,detected}
   who=i;screen='preview';notice='';draw()
  }catch{if(d===panel)notify('사진을 열지 못했어요. PNG나 JPG 화면 캡처를 선택하세요.')}
  finally{URL.revokeObjectURL(src);if(d===panel)working=false}
 }
 function pick(i){
  const input=document.createElement('input'),d=panel
  input.type='file';input.accept='image/png,image/jpeg,image/webp,image/heic,image/heif'
  input.hidden=true
  input.onchange=()=>{const file=input.files?.[0];input.remove();inspect(file,i,d)}
  input.oncancel=()=>input.remove()
  d.append(input);input.click()
 }
 async function update(remove){
  const d=panel
  working=true
  try{
   await tripVault.updateQR(who,remove?null:draft.file)
   if(d!==panel)return
   draft=null;screen=remove?'list':'savedqr';draw()
   notify(remove?'입국 QR을 삭제했어요.':'이 기기에 입국 QR을 저장했어요.')
  }catch{if(d===panel)notify('저장하지 못했어요. 기기 저장 공간을 확인해 주세요.')}
  finally{if(d===panel)working=false}
 }
 document.addEventListener('click',async e=>{
  const button=e.target.closest('[data-wallet]')
  if(!button||working)return
  const [action,v,n]=button.dataset.wallet.split('-')
  if(!button.closest('dialog.wa')){
   if(['pass','entry','voucher','car'].includes(action))open(action,button)
   return
  }
  if(!panel?.open||instance!==tripVault.state)return
  notice=''
  if(screen==='list')origin=panel.querySelector('.wa-scroll').scrollTop
  switch(action){
   case 'close':return close()
   case 'back':return back()
   case 'connect':{
    if(!tabs.length){notify('일정을 동기화한 뒤 다시 눌러 주세요.');sync(true);return}
    const next=section,el=trigger
    close()
    familyEditor.open('join-editor',null,()=>open(next,el))
    return
   }
   case 'retry':tripVault.retry();draw(true);return
   case 'pass':case 'entry':case 'voucher':
    section=action;group='';screen='list';draw(false,action);return
   case 'passfile':return choosePass(instance)
   case 'scanpass':return scanExisting(instance)
   case 'airref':{
    const ref=returnPass.reference()
    if(!instance.info||!ref||section!=='pass'||leg!=='inbound')return
    const box=button.closest('.wa-airline')
    box.querySelector('.wa-manual')?.remove()
    try{await navigator.clipboard.writeText(ref);notify('진에어 예약번호를 복사했어요.')}
    catch{
     if(!box.isConnected||!panel?.open||instance!==tripVault.state)return
     const line=document.createElement('label')
     line.className='wa-manual'
     line.textContent='예약번호를 길게 눌러 복사하세요.'
     const input=document.createElement('input')
     input.readOnly=true;input.autocomplete='off';input.value=ref
     line.append(input);box.append(line)
     input.focus();input.select()
    }
    return
   }
   case 'leg':
    if(section!=='pass'||(v!=='inbound'&&v!=='index'))return
    leg=v;screen='list';draw(false,action+'-'+v);return
   case 'who':return select(+v)
   case 'bigqr':screen='bigqr';break
   case 'original':{
    const pack=instance.packs[leg],p=pack.info.people[who]
    reader={pack,doc:{title:p.name+' '+legLabel()+' 탑승권',key:'pass'+who,count:1},n:0,pass:true}
    screen='reader';break
   }
   case 'doc':{
    const doc=instance.info.groups.find(g=>g.key===v).docs[+n]
    reader={pack:instance.packs[v],doc,n:0}
    screen='reader';break
   }
   case 'confirmation':screen='confirmation';break
   case 'copy':{
    const text=instance.info.groups.find(g=>g.key===v).number
    try{await navigator.clipboard.writeText(text);notify('복사했어요.')}
    catch{notify('번호를 길게 눌러 복사하세요.')}
    return
   }
   case 'next':return turn(1)
   case 'prev':return turn(-1)
   case 'jump':return jump(+v,'jump-'+v)
   case 'zoom':{
    reader.zoom=!reader.zoom
    const area=panel.querySelector('.wa-paper')
    area.classList.toggle('wa-zoom',reader.zoom)
    area.scrollTo(0,0)
    button.innerHTML=mark(reader.zoom?'fit':'expand')+(reader.zoom?'맞추기':'확대')
    return
   }
   case 'pick':return pick(+v)
   case 'saveqr':return update(false)
   case 'erase':return update(true)
   case 'showqr':who=+v;screen='savedqr';break
   case 'remove':screen='remove';break
   case 'cancelremove':screen='savedqr';break
   default:return
  }
  draw()
 })
 document.addEventListener('wallet-change',refresh)
 return {shortcuts,rental,refresh,linkHelp,status:()=>status(tripVault.state),reset(){close();instance=null;who=0},
  openReturn(){leg='inbound';open('pass',main.querySelector('[data-wallet="pass"]'))}}
})()
