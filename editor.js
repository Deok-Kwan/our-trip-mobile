'use strict'
// Only this service URL is public. The family capability is carried in a
// fragment, scoped to one book and proved to the private script over HTTPS.
const familyEditor=(()=>{
 const endpoint='https://script.google.com/macros/s/AKfycbyEpVaM_33tubV2mK3T1WODEy8CjgDZu_Rg3zwdzjW17Zis8F3TdBYKkCFJobHzeOQn/exec'
 const categories=[['행사','축제','공연','전시','명소','체험','기타'],['아침','브런치','점심','저녁','카페','간식','야식']]
 const standard=['관광','이동','식사','숙소','항공','렌터카','공항','휴식','방문','쇼핑','체험','카페','기타']
 const messages={
  busy:'가족이 저장 중이에요. 잠시 후 다시 시도하세요.',
  invalid:'입력한 내용과 시간 순서를 확인하세요.',
  conflict:'가족이 먼저 일정을 변경했어요. 입력한 내용은 그대로 두었습니다. 최신 일정을 확인한 뒤 다시 수정하세요.',
  layout:'시트 양식이 바뀌어 저장하지 않았어요. 원본을 확인하세요.',
  rich:'이 항목에 수식이나 서식이 있는 링크가 있어요. 이 칸은 원본 시트에서 수정하세요.',
  duplicate:'같은 항목이 이미 있어요. 목록을 확인하세요.',
  denied:'편집 권한을 확인할 수 없어요. 새 가족 설치 링크로 다시 연결하세요.',
  same:'변경된 내용이 없어요.',
  full:'사용할 수 있는 빈 행이 없어요. 원본 시트에서 양식을 확인하세요.',
  service:'Google 시트에 저장됐는지 확인할 수 없어요. 잠시 후 다시 시도하세요.',
  offline:'인터넷 연결 후 저장하세요. 이 창을 열어 두면 입력한 내용이 유지돼요.',
  network:'연결이 끊겨 저장을 확인할 수 없어요. 연결 후 다시 저장하면 중복을 확인해요.'
 }
 const binary=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
 async function proof(book,token){
  const bytes=new TextEncoder().encode('our-trip/editor/v1/'+book+'/'+token)
  return binary(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))
 }
 let active,dialog
 const valid=c=>!!c&&c===active&&c.book===id
 const scope=()=>active?.token&&!active.denied
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 const additions=createPlaceSaves({current:()=>active,valid,scope,post,fresh,messages,linkPrompt,placeForm})
 function detach(erase=true){
  if(active){active.ctrl?.abort();clearTimeout(active.retry);additions.detach(active,erase)}
  active=null
  if(dialog?.open)dialog.close()
 }
 function attach(book,seen=''){
  const token=tripLink.secret(book)
  if(active?.book===book&&active.token===token){
   if(seen){active.denied=false;active.seen=seen;active.unreachable=false}
   return
  }
  detach(false)
  active={book,token,seen,checking:false,last:0}
  additions.attach(active)
  if(token&&!seen)watch()
 }
 async function post(book,token,data,checking){
  if(!navigator.onLine)throw Error('offline')
  const ctrl=new AbortController()
  if(checking)checking.ctrl=ctrl
  const timer=setTimeout(()=>ctrl.abort(),checking?15500:30000)
  try{
   const access=await proof(book,token)
   const resp=await fetch(endpoint,{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
    headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({book,access,...data}),signal:ctrl.signal})
   if(!resp.ok)throw Error('network')
   const reply=await resp.json()
   if(reply?.error)throw Error(reply.error)
   if(reply?.v!==1)throw Error('service')
   return reply
  }finally{clearTimeout(timer)}
 }
 async function fresh(c,bypass=false){
  if(busy)await sync()
  if(!valid(c)||!navigator.onLine)return false
  await sync(false,bypass)
  return valid(c)&&!failed
 }
 // Poll one compact fingerprint while the app is visible. Only download
 // the workbook on an actual change. Leave unsaved forms in their own dialog.
 async function watch(){
  const c=active
  if(!valid(c)||!scope()||document.hidden||!navigator.onLine||c.checking||c.writing||c.placeWrite||c.readingPlaces||Date.now()-c.last<6000)return
  c.checking=true;c.last=Date.now()
  try{
   const r=await post(c.book,c.token,{action:'watch'},c)
   if(!valid(c)||c.writing||c.placeWrite||c.readingPlaces||!r.version)return
   if(c.seen&&r.version!==c.seen){
    const previous=signature
    if(!await fresh(c,true))return
    if(previous!==signature)toast('가족 여행의 새 내용을 불러왔어요')
    else if(c.pendingVersion!==r.version){c.pendingVersion=r.version;return}
   }
   c.seen=r.version;c.pendingVersion='';c.unreachable=false
  }catch(e){
   if(e.message==='denied')c.denied=true
   else c.unreachable=true
  }finally{c.checking=false}
 }
 setInterval(watch,12000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)watch()})
 window.addEventListener('online',watch)
 const caption=(title,opt=false)=>'<span class="form-label">'+esc(title)+(opt?'<small>선택</small>':'')+'</span>'
 const nameField=(label,key,value,cap,hint)=>
  '<label>'+caption(label)+'<textarea data-single name="'+key+'" rows="1" maxlength="'+cap+'" enterkeyhint="next" autocomplete="off" placeholder="'+esc(hint)+'" required>'+esc(value)+'</textarea></label>'
 const textField=(label,key,value,cap,hint='',optional=false,extra='')=>
  '<label>'+caption(label,optional)+'<input name="'+key+'" type="text" value="'+esc(value)+'" maxlength="'+cap+'" autocomplete="off" placeholder="'+esc(hint)+'" '+extra+(optional?'':' required')+'></label>'
 const options=(pairs,selected)=>pairs.map(([key,value])=>'<option value="'+esc(key)+'"'+(key===selected?' selected':'')+'>'+esc(value)+'</option>').join('')
 function formDialog(title,mark,content,saveLabel,note){
  const d=document.createElement('dialog')
  toast('')
  d.className='edit-dialog'
  d.setAttribute('aria-labelledby','edit-title')
  d.innerHTML='<form novalidate><div class="form-top"><span class="form-icon">'+icon(mark)+'</span><h2 id="edit-title">'+esc(title)+'</h2><button class="circle form-close" aria-label="닫기" type="button">'+icon('close')+'</button></div>'+
   '<div class="form-body">'+content+'<p class="form-tip">'+icon('sync')+'<span>'+esc(note)+'</span></p></div>'+
   '<div class="form-bottom"><p class="form-error" role="alert"></p><button type="button" class="form-recover" hidden></button>'+
   '<button class="form-save" type="submit"><span>'+esc(saveLabel)+'</span>'+icon('check')+'</button></div></form>'
  document.body.append(d)
  const form=d.querySelector('form'),find=s=>d.querySelector(s)
  let pending=false
  const close=()=>{if(!pending)d.close()}
  const recover=find('.form-recover'),error=find('.form-error')
  function warn(message,field='',recovery,cta){
   error.textContent=message
   recover.hidden=!recovery
   if(recovery){recover.onclick=recovery;recover.textContent=cta}
   if(field)form.elements.namedItem(field)?.focus()
   if(message)error.scrollIntoView({block:'nearest'})
  }
  function progress(label=''){
   pending=!!label
   form.setAttribute('aria-busy',String(pending))
   for(const control of form.elements)control.disabled=pending
   find('.form-save span').textContent=label||saveLabel
   if(pending)warn('')
  }
  find('.form-close').onclick=close
  d.oncancel=e=>{if(pending)e.preventDefault()}
  // Let long itinerary and place names occupy additional lines on a small screen.
  const fields=Array.from(form.querySelectorAll('textarea'))
  function resize(){
   if(!d.open)return
   const y=d.scrollTop
   for(const el of fields){
    el.style.height='auto'
    el.style.height=Math.ceil(el.scrollHeight+2)+'px'
   }
   d.scrollTop=y
  }
  for(const el of fields)el.oninput=()=>{
   if(el.hasAttribute('data-single')&&/[\r\n\t]/.test(el.value))el.value=el.value.replace(/[\r\n\t]+/g,' ')
   resize()
  }
  window.addEventListener('resize',resize)
  d.onclose=()=>{window.removeEventListener('resize',resize);if(dialog===d)dialog=null;d.remove()}
  d.addEventListener('input',()=>{if(error.textContent&&!pending)warn('')})
  dialog=d
  d.showModal()
  resize()
  d.scrollTop=0
  return {d,form,find,warn,progress,close}
 }
 function linkPrompt(next){
  const book=id
  const {form,find,progress,warn,d}=formDialog('가족 편집 연결','person',
   '<p>가족에게 받은 새 설치 링크를 한 번만 붙여넣으세요. 저장한 찜과 글자 설정은 그대로 유지돼요.</p>'+
   '<label>'+caption('가족 설치 링크')+'<input type="url" name="invite" placeholder="여기에 붙여넣기" autocomplete="off" autocapitalize="off" spellcheck="false"></label>',
   '편집 연결하기','시트 주소만으로는 앱에서 편집할 수 없어요.')
  form.onsubmit=async e=>{
   e.preventDefault()
   const invitation=tripLink.split(form.elements.invite.value)
   if(!invitation.token||invitation.id!==book)return warn('지금 보고 있는 여행의 가족 설치 링크를 붙여넣으세요.','invite')
   progress('링크 확인 중')
   try{
    const r=await post(book,invitation.token,{action:'watch'})
    if(!r.version||book!==id)throw Error('denied')
    tripLink.keep(book,invitation.token)
    d.close()
    attach(book,r.version)
    if(modal.open)modal.close()
    toast('가족 편집을 연결했어요')
    if(next)next()
   }catch(err){
    progress()
    warn(err.message==='denied'?messages.denied:'연결되지 않았어요. 인터넷과 링크를 확인하세요.')
   }
  }
  find('input').focus()
 }
 const snapshot=r=>Object.fromEntries(['kind','start','end','title','place','memo'].map((k,i)=>[k,V(r,'ABCDGI'[i]).trim()]))
 const dayRef=r=>({day:V(r,'A').trim(),date:V(r,'B').trim()})
 const isDay=(r,ref)=>V(r,'A').trim()===ref.day&&V(r,'B').trim()===ref.date
 function match(p){
  const days=groups(),index=days.findIndex(d=>isDay(d.r,p.day))
  const item=days[index]?.events.find(row=>{
   const v=snapshot(row)
   return Object.keys(v).every(k=>v[k]===p.value[k])
  })
  return item?{row:item.D.n,day:index}:null
 }
 function reveal(item){
  page='plan';day=item.day
  render()
  const target=main.querySelector('[data-row="'+item.row+'"]')
  if(!target)return
  target.classList.add('just-saved')
  target.scrollIntoView({block:target.getBoundingClientRect().height>innerHeight*.55?'start':'center'})
  setTimeout(()=>target.classList.remove('just-saved'),3600)
 }
 function retryRefresh(c,attempt=0){
  clearTimeout(c.retry)
  c.retry=setTimeout(async()=>{
   if(!valid(c))return
   if(!document.hidden&&navigator.onLine&&!c.writing)await fresh(c,true)
   if(valid(c)&&attempt<2)retryRefresh(c,attempt+1)
  },[4000,12000,30000][attempt])
 }
 async function refreshSavedPlan(c,p,seq,view){
  const current=()=>valid(c)&&c.planSaveSeq===seq
  try{
   await fresh(c,true)
   if(!current())return
   let item=match(p)
   if(!item&&!failed){
    await wait(1000)
    if(!current()||c.writing)return
    await fresh(c,true)
    if(!current())return
    item=match(p)
   }
   if(!item){if(!c.writing)retryRefresh(c);return}
   // Leave another tab, day, or editor in place if the user has already moved on.
   if(!c.writing&&!dialog?.open&&page===view.page&&day===view.day)reveal(item)
  }catch{if(current()&&!c.writing)retryRefresh(c)}
 }
 async function savePlan(ui,p,op){
  const c=active
  const {d,progress,warn}=ui
  if(!valid(c)||c.writing)return
  if(!navigator.onLine)return warn(messages.offline)
  c.writing=true
  progress('공유 시트에 저장 중')
  let confirmed=false
  try{
   // Never compete with this phone's current place write for the script lock.
   if(c.placeWrite)await c.placeWrite.catch(()=>{})
   if(!valid(c))return
   const r=await post(c.book,c.token,{...p,op,commit:true})
   if(!valid(c))return
   if(r.preview||!Number.isInteger(r.row)||r.row<5||r.zone!=='plan')throw Error('service')
   confirmed=true
   const seq=c.planSaveSeq=(c.planSaveSeq||0)+1
   const view={page,day}
   // A successful sheet write does not have to wait for the workbook download.
   d.close()
   toast(p.action==='edit'?'일정 변경을 공유 시트에 저장했어요':'일정을 공유 시트에 추가했어요')
   void refreshSavedPlan(c,p,seq,view)
  }catch(err){
   if(!valid(c))return
   progress()
   if(confirmed){d.close();retryRefresh(c);toast('저장 완료 · 목록을 다시 불러올게요.');return}
   const reason=err.message
   if(reason==='conflict'||reason==='duplicate'){
    warn(messages[reason],'',async()=>{
     progress('최신 내용 확인 중')
     if(await fresh(c,true)){d.close();toast('최신 내용을 불러왔어요')}
     else{progress();warn('연결 후 다시 확인하세요.')}
    },'최신 목록 보기')
   }else if(reason==='denied'){
    c.denied=true
    warn(messages.denied,'',()=>{d.close();linkPrompt()},'가족 링크 다시 연결')
   }else warn(messages[reason]||messages.network)
  }finally{c.writing=false;additions.sendNext(c)}
 }
 function placeForm(previous){
  const draft=previous?.p
  let type=draft?Number(draft.type==='food'):sub,kind=''
  const known=draft?.author||favorites.name||additions.author()
  const regions=[...new Set([...places(0),...places(1)].map(r=>V(r,'E')).filter(Boolean))]
  const ui=formDialog('장소·식당 추가','pin',
   '<div class="place-types" role="group" aria-label="추가할 종류">'+['가볼 곳','식당'].map((name,i)=>'<button type="button" data-type="'+i+'">'+icon(i?'rest':'camera')+name+'</button>').join('')+'</div>'+
   nameField('이름','name',draft?.name||'',120,'예) 눈꽃 공원')+
   textField('지역','region',draft?.region??filter,48,'도시나 동네',true,'list="recent-areas"')+
   '<datalist id="recent-areas">'+regions.map(s=>'<option value="'+esc(s)+'"></option>').join('')+'</datalist>'+
   '<div class="kind-picker">'+caption('분류',true)+'<div role="group" class="place-kinds" aria-label="분류"></div></div>'+
   (known?'<div class="byline">'+icon('person')+'추가한 사람 <b>'+esc(known)+'</b></div>':
   textField('내 이름 또는 별명','author','',16,'1~8자')),
   '가족과 공유하기','저장 중에도 앱을 사용할 수 있어요. 저장이 끝나면 가족과 공유돼요.')
  const {form,find,warn}=ui
  function selectType(i){
   type=i;kind=''
   for(const b of form.querySelectorAll('[data-type]'))b.setAttribute('aria-pressed',String(Number(b.dataset.type)===i))
   find('label:first-of-type .form-label').textContent=i?'식당 이름':'장소 이름'
   find('[name=name]').placeholder=i?'예) 온기 식당':'예) 눈꽃 공원'
   find('.kind-picker .form-label').firstChild.textContent=i?'식사 구분':'분류'
   find('.place-kinds').innerHTML=categories[i].map(k=>'<button type="button" aria-pressed="false">'+k+'</button>').join('')
   for(const b of form.querySelectorAll('.place-kinds button'))b.onclick=()=>{
    kind=kind===b.textContent?'':b.textContent
    for(const el of form.querySelectorAll('.place-kinds button'))el.setAttribute('aria-pressed',String(el.textContent===kind))
   }
  }
  for(const b of form.querySelectorAll('[data-type]'))b.onclick=()=>selectType(Number(b.dataset.type))
  selectType(type)
  if(draft?.kind)Array.from(form.querySelectorAll('.place-kinds button')).find(b=>b.textContent===draft.kind)?.click()
  const op=binary(crypto.getRandomValues(new Uint8Array(18)))
  form.onsubmit=e=>{
   e.preventDefault()
   const data=new FormData(form)
   const name=data.get('name').trim(),region=data.get('region').trim()
   const author=known||data.get('author').normalize('NFC').trim().replace(/\s+/g,' ')
   if(!name)return warn(type?'식당 이름을 입력하세요.':'장소 이름을 입력하세요.','name')
   const error=favorites.checkName(author)
   if(error)return warn(error,'author')
   additions.submit(ui,{action:'place',type:type?'food':'spot',name,region,kind,author},op,previous)
  }
 }
 function planForm(n){
  const days=groups(),current=days[day]
  const row=n&&current?.events.find(r=>r.D?.n===n)
  if(!current||(n&&!row))return toast('일정을 새로고침 후 다시 선택하세요.')
  const before=row?snapshot(row):{kind:'관광',title:'',start:'',end:'',place:'',memo:''}
  const kinds=[...new Set([...standard,...days.flatMap(g=>g.events.map(r=>V(r,'A')))].filter(Boolean))]
  const time=(key,label,value)=>'<label>'+caption(label,key==='end')+'<input type="time" name="'+key+'" value="'+esc(value)+'" step="60"></label>'
  const compact=document.documentElement.hasAttribute('data-largest')
  const titleSuffix=before.kind==='렌터카'&&before.title.match(/\s*[〉›]\s*사진\s*·\s*영상\s*$/)?.[0]||''
  const ui=formDialog(n?'일정 수정':'일정 추가',n?'edit':'calendar',
   nameField('주요 일정','title',titleSuffix?before.title.slice(0,-titleSuffix.length):before.title,180,'예) 저녁 식사')+
   '<div class="form-pair form-day"><label>'+caption('날짜')+'<select name="day">'+options(days.map(({r},i)=>[i,V(r,'A')+' · '+(compact?md(V(r,'B')):V(r,'B').replace(/\.\s*(?=\d)/g,'.'))]),day)+'</select></label>'+
   '<label>'+caption('구분')+'<select name="kind">'+options(kinds.map(v=>[v,v]),before.kind)+'</select></label></div>'+
   '<div class="form-pair">'+time('start','시작',before.start)+time('end','종료',before.end)+'</div>'+
   '<label>'+caption('장소 · 이동 구간',true)+'<textarea name="place" rows="1" maxlength="240" placeholder="예) 숙소 → 역">'+esc(before.place)+'</textarea></label>'+
   '<label>'+caption('메모',true)+'<textarea name="memo" rows="2" maxlength="600" placeholder="가족 메모">'+esc(before.memo)+'</textarea></label>',
   n?'변경 저장':'일정 추가', '공유 시트에 저장하면 시작 시간 순으로 정렬돼요.')
  const {form,warn}=ui
  const op=binary(crypto.getRandomValues(new Uint8Array(18)))
  form.onsubmit=e=>{
   e.preventDefault()
   const data=new FormData(form)
   const index=Number(data.get('day'))
   const value=Object.fromEntries(Object.keys(before).map(k=>[k,String(data.get(k)||'').trim()]))
   if(!value.title)return warn('주요 일정을 입력하세요.','title')
   if(!value.start)return warn('시작 시간을 선택하세요.','start')
   if(value.end&&value.end<value.start)return warn('종료 시간은 시작 시간보다 빠를 수 없어요.','end')
   if(titleSuffix&&value.kind==='렌터카')value.title+=titleSuffix
   const dest=dayRef(days[index].r),from=dayRef(current.r)
   if(n&&dest.day===from.day&&Object.keys(value).every(k=>before[k]===value[k]))return warn(messages.same)
   const dataToSave={action:n?'edit':'add',day:dest,value}
   if(n)Object.assign(dataToSave,{row:n,before,from})
   savePlan(ui,dataToSave,op)
  }
 }
 function open(action,v){
  if(!id||!tabs.length||dialog?.open)return
  const next=()=>action==='new-place'?placeForm():planForm(action==='edit-event'?Number(v):0)
  if(!scope()||action==='join-editor')return linkPrompt(action==='join-editor'?null:next)
  next()
 }
 function settings(){
  return scope()?'<p class="connected-editor">'+icon('check')+'가족 편집 연결됨</p>'+
   '<p>'+(active.unreachable?'연결을 다시 확인하고 있어요. ':'')+'앱을 보는 동안 약 12초마다 일정·장소·식당의 변경을 확인합니다. 나머지 탭은 5분마다 갱신해요.</p>':
   '<p>원본 시트는 5분마다 갱신합니다. 앱에서 일정을 수정하고 장소를 추가하려면 새 가족 링크를 연결하세요.</p>'+btn('join-editor',icon('person')+'가족 편집 연결','wide')
 }
 return {attach,detach,open,settings,watch,additions,get editing(){return !!dialog?.open||!!active?.placeWrite},get enabled(){return !!scope()}}
})()
