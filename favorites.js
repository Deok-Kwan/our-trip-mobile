'use strict'
// Only the access proof, device revision and encrypted selection travel to the service.
// The sheet, names and device edit token are never part of the public deployment.
const favorites=(()=>{
 const endpoint='https://script.google.com/macros/s/AKfycbwf8wePw54e3vGJSuhGeUyz1AIp1TyMi8GJU2_FnxEQsJyNUeaUrgOqML2yWVGP4lGV/exec'
 const enc=new TextEncoder(),dec=new TextDecoder()
 const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
 const un64=text=>Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
 const hash=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s)))
 const random=n=>crypto.getRandomValues(new Uint8Array(n))
 const nameOf=s=>String(s||'').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu,'').trim().replace(/\s+/gu,' ')
 const validName=s=>typeof s==='string'&&s===nameOf(s)&&[...s].length>0&&[...s].length<=8
 const validPicks=a=>Array.isArray(a)&&a.length<=240&&a.every(k=>typeof k==='string'&&/^[pr][0-9a-z]{1,13}$/.test(k))
 const validProfile=p=>p&&validName(p.name)&&validPicks(p.picks)
 const clean=()=>({token:'',rev:0,pending:false,name:'',picks:[],others:[],last:0})
 let room=null,editDialog
 // A compact lookup key, independent of row position, visit day and checkbox changes.
 const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'')
 const aliases=new Map()
 function placeKey(t,name,area){
  const s=name+'|'+area
  let h=14695981039346656037n
  for(const byte of enc.encode(s))h=BigInt.asUintN(64,(h^BigInt(byte))*1099511628211n)
  return (t.name==='식당'?'r':'p')+h.toString(36)
 }
 function keyFor(t,r){
  const label=V(r,'G')||V(r,'L')||V(r,'J')||V(r,'B')||V(r,'F')||String(Object.values(r)[0]?.n)
  return placeKey(t,normalize(label),normalize(V(r,'E')))
 }
 // A family member can enter just the name. If a later sheet edit supplies
 // the region, keep votes made before enrichment for an unambiguous name.
 function indexNames(){
  aliases.clear()
  for(const i of [0,1]){
   const t=tab(i?'식당':'행사·가볼 곳')
   if(!t)continue
   const counts=new Map()
   const labels=places(i).map(r=>[normalize(V(r,'G')),normalize(V(r,'E'))])
   for(const [name] of labels)counts.set(name,(counts.get(name)||0)+1)
   for(const [name,area] of labels){
    if(name&&area&&counts.get(name)===1)aliases.set(placeKey(t,name,area),placeKey(t,name,''))
   }
  }
 }
 const matches=(keys,k)=>keys.includes(k)||aliases.has(k)&&keys.includes(aliases.get(k))
 function read(store){
  try{
   const p=JSON.parse(get(store))
   if(p&&validPicks(p.picks)&&(!p.name||validName(p.name))&&(!p.token||/^[\w-]{43}$/.test(p.token))&&Number.isSafeInteger(p.rev))
    return {...clean(),...p,others:Array.isArray(p.others)?p.others.filter(validProfile):[]}
  }catch{}
  return clean()
 }
 function save(c){
  if(c!==room)return
  try{localStorage.setItem(key+c.store,JSON.stringify(c.data));c.temporary=false}
  catch{c.temporary=true}
 }
 function attach(sheet){
  indexNames()
  if(!sheet||room?.sheet===sheet)return
  detach(false)
  const store='favorites-v1-'+sheet
  room={sheet,store,data:read(store),busy:false,verified:false}
  sync()
 }
 function detach(erase=true){
  if(!room)return
  clearTimeout(room.timer)
  room.request?.abort()
  if(erase)try{localStorage.removeItem(key+room.store)}catch{}
  room=null
  if(editDialog?.open)editDialog.close()
 }
 async function credentials(sheet){
  const access=b64(await hash('our-trip/family-access/v1/'+sheet))
  const bytes=await hash('our-trip/family-encryption/v1/'+sheet)
  const secret=await crypto.subtle.importKey('raw',bytes,{name:'AES-GCM'},false,['encrypt','decrypt'])
  return {access,secret}
 }
 async function seal(secret,p,owner){
  if(!p.picks.length)return ''
  const iv=random(12)
  const payload=enc.encode(JSON.stringify([p.name,p.picks]))
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(owner+'/'+p.rev)},secret,payload)
  return b64([...iv,...new Uint8Array(cipher)])
 }
 async function openRecord(secret,[owner,rev,box]){
  if(!box||typeof box!=='string'||box.length>7900)return
  try{
   const bytes=un64(box)
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12),additionalData:enc.encode(owner+'/'+rev)},secret,bytes.slice(12))
   const [name,picks]=JSON.parse(dec.decode(clear))
   if(validProfile({name,picks}))return {name,picks}
  }catch{}
 }
 // A single in-flight write per browser. A late reply never clears a newer edit.
 async function sync(){
  const c=room
  if(!c||c.denied)return
  if(c.busy){c.again=true;return}
  if(!navigator.onLine){c.error=true;status();return}
  c.busy=true;c.error=false;c.again=false
  status()
  const ctrl=c.request=new AbortController(),timer=setTimeout(()=>ctrl.abort(),18000)
  let success=false
  try{
   const {access,secret}=await(c.creds??=credentials(c.sheet))
   const p=c.data,token=p.token,owner=token?b64(await hash(token)):''
   const body={access},rev=p.rev
   if(c.verified&&p.pending&&token){
    body.edit={token,rev,box:await seal(secret,p,owner)}
   }
   if(c!==room)return
   const resp=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},
    credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:ctrl.signal,body:JSON.stringify(body)})
   if(!resp.ok)throw Error('service')
   const data=await resp.json()
   if(c!==room)return
   if(data.error==='denied'){c.denied=true;return}
   if(data.v!==1||!Array.isArray(data.rows)||data.rows.length>32)throw Error('format')
   c.verified=true
   const mine=data.rows.find(r=>r[0]===owner)
   const others=(await Promise.all(data.rows.filter(r=>r[0]!==owner&&r[2]).map(r=>openRecord(secret,r)))).filter(Boolean)
   if(c!==room)return
   if(c.data.token!==token){c.again=true;return}
   if(body.edit&&c.data.rev===rev){
    if(!mine||mine[1]!==rev)throw Error('revision')
    c.data.pending=false
   }
   c.data.others=others
   c.data.last=Date.now()
   save(c)
   success=true
   paint()
  }catch{c.error=true}
  finally{
   clearTimeout(timer)
   c.busy=false;c.request=null
   if(c===room){
    status()
    if(c.again||(success&&c.data.pending))queue(120)
   }
  }
 }
 function queue(delay=260){
  if(!room)return
  clearTimeout(room.timer)
  room.timer=setTimeout(sync,delay)
 }
 function mine(k){return !!room&&matches(room.data.picks,k)}
 function members(k){
  const p=room?.data
  if(!p)return []
  const others=p.others.filter(other=>matches(other.picks,k)).map(other=>other.name).sort((a,b)=>a.localeCompare(b,'ko'))
  return mine(k)?[p.name,...others]:others
 }
 const selected=(t,r)=>!!r.C?.checked||members(keyFor(t,r)).length>0
 function summary(k,sheet){
  const names=members(k)
  return names.map((name,i)=>'<span class="who'+(i===0&&mine(k)?' me':'')+'">'+icon('heart')+'<span>'+esc(name)+'</span></span>').join('')+
   (sheet?'<span class="who sheet-pick">'+icon('grid')+'시트 찜</span>':'')
 }
 function badges(k,r){
  return '<span class="picked-by" data-picks="'+k+'" data-sheet-pick="'+(r.C?.checked?'1':'0')+'">'+summary(k,r.C?.checked)+'</span>'
 }
 function heart(k,r){
  const label=V(r,'G')||'이 장소',on=mine(k)
  return '<button type="button" class="heart" data-a="heart:'+k+'" data-label="'+esc(label)+'" aria-pressed="'+on+'" aria-label="'+esc(label+(on?' 내 찜 해제':' 찜하기'))+'"><span>'+icon('heart')+'</span></button>'
 }
 function profile(){
  return '<div class="pick-tools">'+btn('nickname',icon('person')+'<span>'+esc(room?.data.name||'내 이름 설정')+'</span>'+icon('edit'),'my-name','찜에 표시할 내 이름 설정')+
   '<button type="button" class="pick-status" data-a="pick-sync" aria-label="가족 찜 새로고침">'+icon('sync')+'<span>'+syncLabel()+'</span></button></div>'
 }
 function syncLabel(){
  if(!room)return '가족 찜'
  if(room.temporary)return '기기 저장 불가'
  if(room.denied)return '기기에만 저장'
  if(!navigator.onLine)return room.data.pending?'연결 후 공유':'오프라인'
  if(room.error)return '다시 동기화'
  if(room.data.pending)return '공유 중'
  return room.data.last?'가족 찜 공유 중':'불러오는 중'
 }
 function status(){
  const button=$('.pick-status')
  if(!button)return
  button.querySelector('span').textContent=syncLabel()
  button.classList.toggle('retry',!!(room?.error||room?.temporary||room?.denied))
  button.classList.toggle('working',!!room?.busy)
 }
 function paint(){
  if(!room)return
  if(page==='find'&&tabs.length){
   const t=tab(sub?'식당':'행사·가볼 곳'),items=places(sub)
   const picks=items.filter(r=>selected(t,r))
   if(star){
    const keys=picks.filter(r=>!filter||V(r,'E')===filter).map(r=>keyFor(t,r)).join(',')
    const live=[...main.querySelectorAll('.heart')].map(b=>b.dataset.a.slice(6)).join(',')
    if(live!==keys)render()
   }
   const count=$('.pick-count')
   if(count)count.textContent=picks.length
   const nickname=$('.my-name span')
   if(nickname)nickname.textContent=room.data.name||'내 이름 설정'
  }
  for(const b of document.querySelectorAll('.heart')){
   const on=mine(b.dataset.a.slice(6))
   b.setAttribute('aria-pressed',String(on))
   b.setAttribute('aria-label',b.dataset.label+(on?' 내 찜 해제':' 찜하기'))
  }
  for(const el of document.querySelectorAll('[data-picks]')){
   const html=summary(el.dataset.picks,el.dataset.sheetPick==='1')
   if(el.innerHTML!==html)el.innerHTML=html
  }
  status()
 }
 function update(name,k){
  const c=room
  if(!c)return
  const p=c.data
  if(!p.token)p.token=b64(random(32))
  const on=k&&!mine(k)
  if(k&&on&&p.picks.length>=240){toast('찜은 240곳까지 저장할 수 있어요');return}
  p.name=name
  if(k)p.picks=on?[...p.picks,k]:p.picks.filter(item=>item!==k&&item!==aliases.get(k))
  p.rev=Math.max(p.rev+1,Date.now())
  p.pending=!!k||p.picks.length>0||p.pending
  save(c)
  paint()
  if(p.pending)queue()
  toast(c.temporary?'기기 저장 공간을 확인하세요':k?(on?name+' 님의 찜에 담았어요':'내 찜을 해제했어요'):'표시 이름을 저장했어요')
 }
 function edit(k='',label=''){
  if(!room)return
  const c=room,d=editDialog=document.createElement('dialog')
  d.className='name-dialog'
  d.setAttribute('aria-labelledby','name-title')
  d.innerHTML='<div class="title"><h2 id="name-title">'+(k?'누가 찜하나요?':'찜에 표시할 내 이름')+'</h2><button type="button" class="circle" aria-label="닫기">'+icon('close')+'</button></div>'+
   (label?'<div class="pick-preview">'+icon('heart')+'<b>'+esc(label)+'</b></div>':'')+
   '<form><label for="my-nickname">이름 또는 별명</label><input id="my-nickname" type="text" maxlength="16" enterkeyhint="done" autocapitalize="off" autocomplete="off" placeholder="예) 엄마, 아빠, 봄이" value="'+esc(c.data.name)+'" required autofocus>'+
   '<small id="name-error" role="alert"></small><p>처음 한 번만 입력하세요. 가족 링크를 가진 사람에게 이름과 찜한 곳이 함께 보여요.</p>'+
   (c.data.name&&c.data.picks.length?'<p>이름을 바꾸면 이 기기에서 찜한 곳에 모두 반영돼요.</p>':'')+
   '<button class="primary" type="submit">'+(k?'이 이름으로 찜하기':'이름 저장')+'</button></form>'
  document.body.append(d)
  d.querySelector('.circle').onclick=()=>d.close()
  const input=d.querySelector('input')
  d.querySelector('form').onsubmit=e=>{
   e.preventDefault()
   if(c!==room)return d.close()
   const name=nameOf(input.value)
   const error=!validName(name)?'이름은 1~8자로 입력하세요.':name!==c.data.name&&c.data.others.some(p=>p.name===name)?'가족이 쓰는 이름이에요. 다른 별명을 입력하세요.':''
   if(error){d.querySelector('#name-error').textContent=error;input.focus();return}
   d.close()
   if(k||c.data.name!==name)update(name,k)
  }
  d.onclose=()=>{d.remove();if(editDialog===d)editDialog=null}
  d.showModal()
  input.focus()
  input.select()
 }
 function toggle(b,k){
  if(!room)return
  if(!room.data.name)return edit(k,b.dataset.label)
  update(room.data.name,k)
 }
 window.addEventListener('storage',e=>{
  if(!room||e.key!==key+room.store)return
  room.data=read(room.store)
  paint()
  if(room.data.pending)queue()
 })
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&room&&(room.data.pending||Date.now()-room.data.last>10000))sync()
 })
 window.addEventListener('online',()=>sync())
 window.addEventListener('offline',status)
 setInterval(()=>{
  if(room&&!document.hidden&&(room.data.pending||page==='find'||$('.heart'))&&Date.now()-room.data.last>15000)sync()
 },20000)
 return {
  get name(){return room?.data.name||''},
  checkName(value){
   const v=nameOf(value)
   return !validName(v)?'이름은 1~8자로 입력하세요.':v!==room?.data.name&&room?.data.others.some(p=>p.name===v)?'가족이 쓰는 이름이에요. 다른 별명을 입력하세요.':''
  },
  remember(name){if(room&&!room.data.name&&validName(name))update(name,'')},
  attach,detach,keyFor,heart,badges,profile,selected,toggle,edit,sync,status}
})()
