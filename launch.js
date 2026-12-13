'use strict'
const tripLink=(()=>{
 const root=new URL('./',location.href)
 const key='ourtrip-v1-'+root.pathname+'-'
 const get=k=>{try{return localStorage.getItem(key+k)}catch{}}
 const set=(k,v)=>{try{localStorage.setItem(key+k,v)}catch{}}
 const remove=k=>{try{localStorage.removeItem(key+k)}catch{}}
 const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches
 const apple=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const android=/Android/i.test(navigator.userAgent)
 const valid=s=>typeof s==='string'&&/^[\w-]{43}$/.test(s)
 function split(input){
  let s=String(input||'').trim()
  if(s.startsWith(root.href)){
   try{
    const url=new URL(s)
    if(!['','index.html','install.html'].includes(url.pathname.slice(root.pathname.length)))return {}
    s=url.hash
   }catch{return {}}
  }
  const join=s.match(/^#?sheet=([\w-]{28,90})(?:&edit=([\w-]{43}))?$/)
  if(join)return {id:join[1],token:join[2]||''}
  return {id:s.match(/^(?:https:\/\/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/)?([\w-]{28,90})(?:[/?#].*)?$/)?.[1]}
 }
 const parse=x=>split(x).id
 const initial=split(location.hash),current=initial.id
 let buffer={}
 const secret=id=>{
  if(!id)return ''
  const token=buffer[id]||get('editor-'+id)
  return valid(token)?token:''
 }
 function keep(id,token){
  if(!id||!valid(token))return
  buffer[id]=token
  set('editor-'+id,token)
 }
 function forget(id){
  delete buffer[id]
  if(initial.id===id)initial.token=''
  remove('editor-'+id)
 }
 const link=(id,setup=false)=>{
  const token=(initial.id===id&&initial.token)||secret(id)
  const hash=id?'#sheet='+id+(token?'&edit='+token:''):''
  return new URL((setup?'install.html':'./')+hash,root).href
 }
 // The server never receives the family fragment. An isolated iOS web app
 // can recover its first connection from the original installing document.
 if(apple)document.querySelector('link[rel=manifest]').href='apple.webmanifest'
 function stage(){
  if(!current||standalone)return
  const saved=parse(get('id'))
  if(!saved||saved===current){
   set('pending',JSON.stringify([current,Date.now()+7*86400000]))
   if(initial.token)keep(current,initial.token)
  }
 }
 function take(id){
  if(id&&current===id&&initial.token){
   keep(id,initial.token)
   if(get('editor-'+id)===initial.token){
    initial.token=''
    try{history.replaceState(null,'','#sheet='+id)}catch{}
   }
  }
 }
 function pending(){
  try{const [value,expires]=JSON.parse(get('pending'));if(expires>Date.now())return parse(value)}catch{}
 }
 const installedId=()=>parse(get('id'))||(get('id')===''?pending():current||pending())
 return {key,get,set,standalone,apple,android,parse,split,current,link,stage,pending,installedId,take,secret,keep,forget}
})()
