'use strict'
// The only public identifier is the digest of a sealed archive. The family
// link stays on the device. The spreadsheet address alone cannot open it.
const tripVault=(()=>{
 const rootFile='e3584639aa68742041a5f1d9.bin'
 const encode=s=>new TextEncoder().encode(s)
 const prefix=book=>'wallet/v1/'+book+'/'
 // Avoid storing passenger names alongside encrypted QR images.
 async function photoKey(c,tag){
  const bytes=await crypto.subtle.digest('SHA-256',encode('trip-photo/v1/'+c.token+'/'+c.book+'/'+tag))
  return prefix(c.book)+'qr/'+Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
 }
 const validFile=s=>/^[a-f0-9]{24}\.bin$/.test(s)
 let session
 const current=c=>!!c&&session===c&&c.book===id
 function changed(c){
  if(current(c))document.dispatchEvent(new Event('wallet-change'))
 }
 function store(op,k,value){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('trip',op==='get'?'readonly':'readwrite')
   const shelf=tx.objectStore('trip')
   const req=op==='put'?shelf.put(value,k):shelf[op](k)
   tx.oncomplete=()=>resolve(req.result)
   tx.onerror=tx.onabort=()=>reject(Error('storage'))
  })
 }
 async function cipher(c,tag,salt){
  const info=encode('trip-docs/v1/'+c.book+'/'+tag)
  const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt,info},await c.master,
   {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  return {key,info}
 }
 async function unlock(c,tag,bytes){
  if(!bytes||bytes.byteLength<45)throw Error('corrupt')
  const {key,info}=await cipher(c,tag,bytes.slice(0,16))
  return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(16,28),additionalData:info},key,bytes.slice(28))
 }
 async function seal(c,tag,data){
  const salt=crypto.getRandomValues(new Uint8Array(16))
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const {key,info}=await cipher(c,tag,salt)
  const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:info},key,data)
  return new Blob([salt,iv,bytes]).arrayBuffer()
 }
 async function readPack(c,tag,file,data){
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data))
  if(Array.from(digest.slice(0,12),v=>v.toString(16).padStart(2,'0')).join('')+'.bin'!==file)throw Error('corrupt')
  let opened
  try{opened=await unlock(c,tag,data)}catch{throw Error('locked')}
  const entries=fflate.unzipSync(new Uint8Array(opened))
  if(tag==='index'){
   const info=JSON.parse(new TextDecoder().decode(entries['info.json']))
   if(!info.people.length||!info.groups.every(g=>validFile(g.asset)))throw Error('corrupt')
   entries.info=info
  }
  return entries
 }
 async function load(c,tag,file){
  if(!current(c)||!validFile(file)||c.fetching.has(tag)||c.packs[tag])return
  c.fetching.add(tag)
  delete c.errors[tag]
  changed(c)
  const storageKey=prefix(c.book)+tag
  const controller=new AbortController()
  c.controllers.add(controller)
  let timer
  try{
   let record=await store('get',storageKey).catch(()=>null)
   let entries
   if(record?.file===file){
    try{entries=await readPack(c,tag,file,record.bytes);c.saved.add(tag)}
    catch(e){if(e.message==='locked')throw e}
   }
   if(!entries){
    if(!current(c))return
    if(!navigator.onLine)throw Error('network')
    timer=setTimeout(()=>controller.abort(),45000)
    const r=await fetch('./vault/'+file,{signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
    if(!r.ok||Number(r.headers.get('Content-Length'))>25000000)throw Error('network')
    const bytes=await r.arrayBuffer()
    clearTimeout(timer)
    if(bytes.byteLength>25000000)throw Error('corrupt')
    entries=await readPack(c,tag,file,bytes)
    if(!current(c))return
    try{await store('put',storageKey,{file,bytes});c.saved.add(tag)}catch{}
   }
   if(!current(c))return
   c.packs[tag]=entries
   if(tag==='index'){
    await Promise.all(entries.info.people.map(async(p,i)=>{
     const tag='arrival/'+p.en
     try{
      const data=await store('get',await photoKey(c,tag))
      if(!data)return
      const bytes=await unlock(c,tag,data)
      const type=new TextDecoder().decode(bytes.slice(0,32)).trim()
      if(!/^image\/(png|jpeg|webp|heic|heif)$/.test(type))throw Error('type')
      c.local[i]=new Blob([bytes.slice(32)],{type})
     }catch{if(db)c.bad[i]=true}
    }))
    if(!current(c))return
    const inbound={info:{people:entries.info.people.map(p=>({name:p.name,en:p.en}))}}
    await Promise.all(inbound.info.people.map(async(p,i)=>{
     const tag='inbound/'+p.en
     try{
      const record=await store('get',await photoKey(c,tag))
      if(record)applyPass(inbound,i,fflate.unzipSync(new Uint8Array(await unlock(c,tag,record))))
     }catch{p.damaged=true}
    }))
    if(!current(c))return
    c.packs.inbound=inbound
    c.info=entries.info
    for(const g of c.info.groups)load(c,g.key,g.asset)
   }
  }catch(e){c.errors[tag]=e.message==='locked'?'locked':'network'}
  finally{clearTimeout(timer);c.controllers.delete(controller);c.fetching.delete(tag);changed(c)}
 }
 function retry(){
  const c=session
  if(!current(c)||!c.master)return
  if(!c.info)load(c,'index',rootFile)
  else for(const g of c.info.groups)load(c,g.key,g.asset)
 }
 function detach(){
  const c=session
  session=null
  if(c)for(const ac of c.controllers)ac.abort()
 }
 function attach(){
  const token=tripLink.secret(id)
  if(!id){detach();return}
  if(current(session)&&session.token===token)return
  detach()
  const c=session={book:id,token,controllers:new Set(),fetching:new Set(),saved:new Set(),
   errors:{},packs:{},info:null,local:{},bad:{}}
  if(!token){changed(c);return}
  if(!window.crypto?.subtle){c.errors.index='unsupported';changed(c);return}
  c.master=crypto.subtle.importKey('raw',encode(token),'HKDF',false,['deriveKey'])
  retry()
 }
 async function updateQR(index,blob){
  const c=session
  if(!current(c)||!c.info?.people[index])throw Error('invalid')
  const tag='arrival/'+c.info.people[index].en
  const key=await photoKey(c,tag)
  const bytes=blob?await seal(c,tag,await new Blob([blob.type.padEnd(32),blob]).arrayBuffer()):null
  if(!current(c))throw Error('changed')
  if(bytes)await store('put',key,bytes)
  else await store('delete',key)
  if(!current(c))return
  if(blob)c.local[index]=blob
  else delete c.local[index]
  delete c.bad[index]
  changed(c)
 }
 function applyPass(pack,i,files){
  const p=pack.info.people[i]
  const meta=JSON.parse(new TextDecoder().decode(files['meta.json']))
  if(!files['qr.png']||!files['page.jpg']||!meta.flight)throw Error('invalid')
  pack['qr'+i+'.png']=files['qr.png']
  pack['pass'+i+'.jpg']=files['page.jpg']
  pack['pass'+i+'.pdf']=files['source.pdf']
  pack.original=pack.original||{}
  pack.original[i]=files['source.img']?new Blob([files['source.img']],{type:new TextDecoder().decode(files['type.txt'])}):null
  p.seat=meta.seat;p.flight=meta.flight;p.page=meta.page;p.damaged=false
 }
 async function savePass(c,i,files){
  if(!current(c)||!c.info?.people[i])throw Error('changed')
  const tag='inbound/'+c.info.people[i].en
  const key=await photoKey(c,tag)
  const bytes=await seal(c,tag,fflate.zipSync(files,{level:0}))
  if(!current(c))throw Error('changed')
  await store('put',key,bytes)
  if(!current(c))throw Error('changed')
  applyPass(c.packs.inbound,i,files)
  changed(c)
 }
 async function clear(){
  const k=prefix(id)
  detach()
  if(db)await store('delete',IDBKeyRange.bound(k,k+'\uffff'))
 }
 window.addEventListener('online',retry)
 return {attach,retry,clear,updateQR,savePass,get state(){return current(session)?session:null}}
})()
