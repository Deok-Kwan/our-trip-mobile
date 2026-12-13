'use strict'
// Only submitted places live here. Never put a pending item in the workbook,
// its offline copy, search results or the list shared with other family members.
function createPlaceSaves({current,valid,scope,post,fresh,messages,linkPrompt,placeForm}){
 const typeIndex=p=>Number(p.type==='food')
 const what=p=>typeIndex(p)?'식당':'장소'
 const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'')
 const alike=(p,name,region)=>norm(p.name)===norm(name)&&(!p.region||!region||norm(p.region)===norm(region))
 const samePlace=(p,r)=>alike(p,V(r,'G'),V(r,'E'))
 const item=({p,row},rows)=>rows.find(r=>V(r,'D')===p.author&&
  (samePlace(p,r)||(row&&r.G?.n===row&&norm(V(r,'G'))===norm(p.name))))
 const prefix=c=>tripLink.key+'place-add-v1-'+c.book+'-'
 const transient=['network','service','interrupted']
 const message={
  network:'다시 시도하면 중복을 확인해요.',
  service:'구글 시트에서 저장 결과를 받지 못했어요. 다시 시도해 주세요.',
  interrupted:'저장 결과를 받기 전에 앱이 닫혔어요.',
  duplicate:'같은 이름이 이미 등록돼 있어요. 목록을 확인하세요.',
  invalid:'이름과 지역을 확인하고 수정해 주세요.',
  offline:'인터넷에 연결한 뒤 다시 시도해 주세요.'
 }
 // One key per submission so simultaneous tabs never overwrite each other's drafts.
 // The original operation ID must survive a lost response and an app restart.
 function keep(c,j){
  try{
   localStorage.setItem(prefix(c)+j.op,JSON.stringify(j))
   return true
  }catch{return false}
 }
 function remove(c,j){
  try{localStorage.removeItem(prefix(c)+j.op)}catch{}
  c.jobs=c.jobs.filter(x=>x!==j)
 }
 function keys(c){
  try{return Object.keys(localStorage).filter(k=>k.startsWith(prefix(c)))}catch{return []}
 }
 function attach(c){
  c.jobs=[];c.recent=[]
  for(const k of keys(c)){
   try{
    const j=JSON.parse(localStorage.getItem(k)),p=j.p
    if(typeof j.op!=='string'||!/^[\w-]{24}$/.test(j.op)||k!==prefix(c)+j.op||!Number.isFinite(j.time)||
       !['food','spot'].includes(p.type)||p.action!=='place'||!['author','name','region','kind'].every(f=>typeof p[f]==='string')||
       !p.name||p.name.length>120||!p.author||p.author.length>16||p.region.length>48||p.kind.length>16)continue
    j.p={action:'place',type:p.type,name:p.name,region:p.region,kind:p.kind,author:p.author}
    // Never replay an interrupted POST automatically, even when the phone reconnects.
    if(j.state!=='saved'&&j.state!=='error')Object.assign(j,{state:'error',reason:'interrupted'})
    if(j.state==='saved')j.slow=true
    c.jobs.push(j)
   }catch{}
  }
  c.jobs.sort((a,b)=>b.time-a.time)
  reconcile()
 }
 function detach(c,erase){
  clearTimeout(c.placeTimer)
  if(erase)for(const k of keys(c))try{localStorage.removeItem(k)}catch{}
  c.jobs=[];c.recent=[]
 }
 // Match by submitted identity. A later enrichment may supply the missing area.
 // Keep newly added cards in place for this session once the real sheet arrives.
 function reconcile(){
  const c=current()
  if(!valid(c)||!c.jobs.length)return false
  let changed=false
  for(const j of c.jobs.slice()){
   if(j.state==='sending')continue
   if(!item(j,places(typeIndex(j.p))))continue
   c.recent.unshift({p:j.p,time:j.time,row:j.row})
   remove(c,j)
   changed=true
  }
  if(!c.jobs.some(needsRead))clearTimeout(c.placeTimer)
  return changed
 }
 function list(i,rows){
  const c=current()
  if(!valid(c)||(!c.jobs.length&&!c.recent.length))return rows
  const rest=new Set(rows),first=[]
  for(const j of c.jobs.concat(c.recent).filter(j=>typeIndex(j.p)===i).sort((a,b)=>b.time-a.time)){
   const actual=item(j,rows)
   if(actual&&!rest.delete(actual))continue
   if(j.state)first.push({job:j,E:{v:j.p.region}})
   else if(actual)first.push(actual)
  }
  return first.concat([...rest])
 }
 function card(j,grid){
  const {op,p,state,reason}=j,failed=state==='error',done=state==='saved'
  const stamp=done?'저장 완료':failed?(reason==='duplicate'?'중복 확인':transient.includes(reason)?'저장 확인 필요':'저장 실패'):'저장 중'
  const action=(key,label,aria=label)=>btn('place-'+key+':'+op,esc(label),'save-'+key,p.name+' '+aria)
  const status='<span class="save-state" role="status">'+icon(done?'check':failed?'clock':'sync')+'<span>'+stamp+'</span></span>'
  const tags=[p.region,p.kind].filter(Boolean).map(x=>'<span class="unit">'+esc(x)+'</span>').join(' · ')
  const mark=typeIndex(p)?'rest':'pin',color=typeIndex(p)?' food':''
  const attr=' data-save-id="'+op+'" data-state="'+state+'" tabindex="-1"'
  if(grid&&!failed&&!j.slow){
   return '<div class="tile-item place-save"'+attr+'><div class="tile"><span class="tile-cover'+color+'">'+icon(mark)+'</span>'+
    '<span class="tile-label"><small>'+tags+'</small><strong>'+esc(p.name)+'</strong>'+status+'</span></div></div>'
  }
  let footer=''
  if(failed){
   const retry=!scope()?action('retry','다시 연결'):['duplicate','invalid','full','layout'].includes(reason)?'':action('retry','다시 시도')
   const detail=reason==='denied'&&scope()?'가족 편집이 연결됐어요. 다시 시도하세요.':message[reason]||messages[reason]||message.network
   footer='<p class="save-reason">'+esc(detail)+'</p><div class="save-buttons">'+retry+
    action('edit','수정')+action('discard','임시 카드 삭제','임시 카드만 삭제')+'</div>'
  }else if(done&&j.slow){
   footer='<p class="save-reason">공유 시트에 저장됐어요. 새 목록을 불러오면 상세 정보가 표시돼요.</p><div class="save-buttons">'+action('refresh','목록 새로고침')+'</div>'
  }
  return '<article class="place place-save"'+attr+'><div class="place-top"><span class="place-mark'+color+'" aria-hidden="true">'+icon(mark)+'</span>'+
   '<div class="save-title"><small>'+tags+'</small><h3>'+esc(p.name)+'</h3></div>'+status+'</div>'+
   '<div class="save-author">'+icon('person')+'<span>'+esc(p.author)+'</span></div>'+footer+'</article>'
 }
 function notifyErrors(){
  const jobs=current()?.jobs.filter(j=>j.state==='error')||[]
  const mark=(button,show)=>{
   if(!button)return
   button.classList.toggle('save-alert',show)
   if(show)button.setAttribute('aria-label',button.textContent+' · 저장 확인 필요')
   else button.removeAttribute('aria-label')
  }
  mark(nav.querySelector('[data-a="page:find"]'),!!jobs.length&&page!=='find')
  for(const i of [0,1])mark(main.querySelector('[data-a="sub:'+i+'"]'),jobs.some(j=>typeIndex(j.p)===i))
 }
 function paint(j){
  notifyErrors()
  if(page!=='find')return
  const node=main.querySelector('[data-save-id="'+j.op+'"]')
  if(!node)return
  node.outerHTML=card(j,exploreColumns>1)
  const count=main.querySelector('.explore-heading small')
  if(count)count.textContent=main.querySelectorAll(':is(.tile-item,.place):not([data-state="error"])').length+'곳'
 }
 function showJob(j){
  page='find';sub=typeIndex(j.p);star=false;filter=''
  render(true)
  const el=main.querySelector('[data-save-id="'+j.op+'"]')
  if(!el)return
  el.focus({preventScroll:true})
  if(el.getBoundingClientRect().bottom>main.querySelector('.place-float').getBoundingClientRect().top-6)
   el.scrollIntoView({block:'start'})
 }
 function submit(ui,p,op,previous){
  const c=current()
  if(!valid(c)||!ui.d.open)return
  if(!navigator.onLine)return ui.warn(messages.offline)
  if(places(typeIndex(p)).some(r=>samePlace(p,r))||c.jobs.some(j=>j!==previous&&j.p.type===p.type&&alike(p,j.p.name,j.p.region)))
   return ui.warn('같은 이름의 '+(typeIndex(p)?'식당이':'장소가')+' 이미 있어요. 목록을 확인하세요.','name')
  if(previous&&!c.jobs.includes(previous))return ui.warn('목록이 갱신됐어요. 저장된 내용을 확인하세요.')
  if(previous&&JSON.stringify(previous.p)===JSON.stringify(p))op=previous.op
  const j={op,p,time:Date.now(),state:'sending'}
  if(previous)remove(c,previous)
  c.jobs.unshift(j)
  const stored=keep(c,j)
  ui.d.close()
  sendNext(c)
  showJob(j)
  if(!stored)toast('기기에 임시 저장할 수 없어요. 저장이 끝날 때까지 앱을 열어 두세요.')
 }
 // Coalesce exports and retry only the read. The write has already been confirmed.
 const needsRead=j=>j.state==='saved'||transient.includes(j.reason)||j.reason==='duplicate'
 function refreshLater(c,attempt=0){
  clearTimeout(c.placeTimer)
  c.placeTimer=setTimeout(async()=>{
   if(!valid(c)||!navigator.onLine||document.hidden)return
   if(c.readingPlaces)return
   c.readingPlaces=true
   try{
    if(busy)await sync()
    if(!valid(c)||!c.jobs.some(needsRead))return
    await fresh(c,true)
    if(!valid(c))return
    const awaiting=c.jobs.filter(j=>j.state==='saved')
    if(!awaiting.length)return
    for(const j of awaiting){j.slow=true;paint(j)}
    if(attempt<2)refreshLater(c,attempt+1)
   }finally{c.readingPlaces=false}
  },[180,2500,10000][attempt])
 }
 async function sendNext(c){
  if(!valid(c)||c.writing||c.placeWrite)return
  const j=c.jobs.slice().reverse().find(j=>j.state==='sending')
  if(!j)return
  const {p,op}=j
  let update=false
  try{
   if(!scope())throw Error('denied')
   const r=await(c.placeWrite=post(c.book,c.token,{...p,op,commit:true}))
   if(!valid(c))return
   if(r.preview||!Number.isInteger(r.row)||r.row<5||r.zone!==p.type)throw Error('service')
   j.state='saved';j.row=r.row
   keep(c,j)
   favorites.remember(p.author)
   toast((typeIndex(p)?'식당을':'장소를')+' 공유 시트에 추가했어요')
   update=true
  }catch(e){
   if(!valid(c))return
   const reason=Object.prototype.hasOwnProperty.call(messages,e.message)?e.message:'network'
   if(reason==='denied')c.denied=true
   j.state='error';j.reason=reason
   keep(c,j)
   update=transient.includes(reason)||reason==='duplicate'
   if(!main.querySelector('[data-save-id="'+op+'"]'))toast('둘러보기에서 '+what(p)+' 저장을 확인해 주세요.')
  }finally{
   c.placeWrite=null
   if(valid(c)){
    if(reconcile()){if(page==='find')render()}
    else paint(j)
    if(update)refreshLater(c)
    sendNext(c)
   }
  }
 }
 function action(a,op){
  const c=current()
  if(!valid(c))return
  const j=c.jobs.find(j=>j.op===op)
  if(!j)return
  if(a==='place-refresh'&&j.state==='saved'){
   if(!navigator.onLine)return toast('인터넷에 연결한 뒤 새로고침하세요.')
   j.slow=false;paint(j);refreshLater(c);return
  }
  if(j.state!=='error')return
  if(a==='place-discard'){
   remove(c,j);render();toast('임시 카드만 삭제했어요');return
  }
  if(!scope())return linkPrompt(()=>render())
  if(a==='place-edit')return placeForm(j)
  if(a!=='place-retry')return
  if(!navigator.onLine)return toast('인터넷에 연결한 뒤 다시 시도하세요.')
  if(reconcile())render()
  if(!c.jobs.includes(j))return toast('공유 시트에 이미 저장돼 있어요.')
  j.state='sending';delete j.reason
  keep(c,j);paint(j);sendNext(c)
 }
 function resume(){
  const c=current()
  if(valid(c)&&!document.hidden&&navigator.onLine&&c.jobs.some(j=>j.state==='saved'))refreshLater(c)
 }
 document.addEventListener('visibilitychange',resume)
 window.addEventListener('online',resume)
 const author=()=>current()?.jobs.find(j=>j.state==='sending')?.p.author||''
 return {attach,detach,author,submit,sendNext,action,list,card,reconcile,notifyErrors}
}
