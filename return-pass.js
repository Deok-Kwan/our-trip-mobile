'use strict'
// All ticket processing stays in the family member's browser. Only the airline's
// original pixels are displayed. Never manufacture a code from a reservation.
const returnPass=(()=>{
 // Keep the reservation locator out of URLs, static assets and QR storage.
 function reference(){
  const t=tab('예약 정보')
  const row=t?.nums.map(i=>t.rows[i]).find(r=>V(r,'A').replace(/\s/g,'')==='항공예약번호')
  const code=V(row,'C').trim().toUpperCase()
  return /^[A-Z0-9]{6}$/.test(code)?code:''
 }
 // Some phone file pickers omit the MIME type for images saved in Files.
 const images={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',heic:'image/heic',heif:'image/heif'}
 const accept=['application/pdf','.pdf',...new Set(Object.values(images)),...Object.keys(images).map(ext=>'.'+ext)].join(',')
 function imageType(file){
  if(file.type&&file.type!=='application/octet-stream')return file.type.toLowerCase()
  const ext=file.name?.match(/\.(png|jpe?g|webp|heic|heif)$/i)?.[1]
  return ext?images[ext.toLowerCase()]:''
 }
 function booking(c){
  const t=tab('예약 정보')
  const row=t?.nums.map(i=>t.rows[i]).find(r=>V(r,'A').trim()==='귀국')
  const f=c.info.flight
  const time=s=>s.match(/\d{1,2}:\d{2}/)?.[0]||''
  return {airline:f.airline,number:V(row,'D').trim(),date:V(row,'B').trim(),fromCode:f.toCode,toCode:f.fromCode,
   origin:f.dest,dest:f.origin,depart:time(V(row,'E')),arrive:time(V(row,'G'))}
 }
 const year=()=>V(trip()?.rows[1],'E').match(/\d{4}/)?.[0]
 const ready=c=>!!(year()&&booking(c).number&&md(booking(c).date))
 const normalize=s=>(s||'').toUpperCase().replace(/[^A-Z]/g,'')
 // The manifest and a boarding pass may use different honorifics.
 // Never associate a ticket with a person by file position.
 function passenger(c,label){
  const name=normalize(label)
  const ids=c.info.people.map((p,i)=>{
   const en=normalize(p.en)
   const base=en.replace(/(MRS|MISS|MSTR|MS|MR|CHD)$/,'')
   return base&&[en,base,base+'MR',base+'MS',base+'MRS',base+'MSTR',base+'MISS',base+'CHD'].includes(name)?i:-1
  }).filter(i=>i>=0)
  return ids.length===1?ids[0]:-1
 }
 function match(c,f,data){
  // IATA BCBP fixed-width fields. Reject unrecognised or wrong-leg codes.
  if(!/^M[1-9]/.test(data)||data.length<53)return
  const field=(start,size)=>data.slice(start,start+size).trim()
  if(field(30,3)!==f.fromCode||field(33,3)!==f.toCode)return
  const flt=v=>v.toUpperCase().replace(/\s/g,'').replace(/^([A-Z0-9]{2})0+(?=\d)/,'$1')
  if(!f.number||flt(field(36,3)+field(39,5))!==flt(f.number))return
  const y=year()
  const date=md(f.date)
  if(!date||!y)return
  const [m,d]=date.split('/').map(Number)
  if(Number(field(44,3))!==(Date.UTC(+y,m-1,d)-Date.UTC(+y,0,0))/86400000)return
  const i=passenger(c,field(2,20))
  if(i<0)return
  const locator=field(23,7).toUpperCase(),ref=reference()
  const otherBooking=!!ref&&/^[A-Z0-9]{6}$/.test(locator)&&locator!==ref
  return {i,seat:field(48,4).replace(/^0+/,'')||'원본 확인',otherBooking}
 }
 async function bytes(canvas,mime='image/png'){
  const blob=await new Promise(ok=>canvas.toBlob(ok,mime,.96))
  if(!blob)throw Error('image')
  return new Uint8Array(await blob.arrayBuffer())
 }
 // Search a separate pixel buffer so additional codes on the same page are
 // visible, even when the first one belongs to the other direction.
 function* codes(canvas){
  const {width:w,height:h}=canvas
  const pixels=canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data
  for(let count=0;count<8;count++){
   const qr=jsQR(pixels,w,h,{inversionAttempts:'dontInvert'})
   if(!qr)return
   const pts=['topLeftCorner','topRightCorner','bottomLeftCorner','bottomRightCorner'].map(k=>qr.location[k])
   const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y)
   const x=Math.max(0,Math.floor(Math.min(...xs))),y=Math.max(0,Math.floor(Math.min(...ys)))
   const right=Math.min(w,Math.ceil(Math.max(...xs))),bottom=Math.min(h,Math.ceil(Math.max(...ys)))
   if(right<=x||bottom<=y)return
   yield {data:qr.data,x,y,w:right-x,h:bottom-y}
   for(let row=y;row<bottom;row++)pixels.fill(255,(row*w+x)*4,(row*w+right)*4)
  }
 }
 async function cropPass(canvas,{x,y,w,h,data}){
  const pad=Math.ceil(Math.max(w,h)*.12)
  const crop=document.createElement('canvas')
  crop.width=w+pad*2;crop.height=h+pad*2
  const ctx=crop.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height)
  ctx.drawImage(canvas,x-2,y-2,w+4,h+4,pad-2,pad-2,w+4,h+4)
  if(codes(crop).next().value?.data!==data)throw Error('image')
  return bytes(crop)
 }
 async function* readPage(c,f,canvas,source,page,stats){
  stats.pages++
  let preview
  for(const qr of codes(canvas)){
   if(qr.data&&qr.data.trim()===reference()){stats.reservation=true;continue}
   const found=match(c,f,qr.data)
   if(!found)continue
   const meta={seat:found.seat,flight:f,page}
   preview??=await bytes(canvas,'image/jpeg')
   const files={...source,'meta.json':new TextEncoder().encode(JSON.stringify(meta)),
    'qr.png':await cropPass(canvas,qr),'page.jpg':preview}
   yield {i:found.i,otherBooking:found.otherBooking,files}
  }
 }
 async function* read(c,file,stats){
  const f=booking(c)
  if(!ready(c))throw Error('booking')
  if(file.size>16*1024*1024)throw Error('size')
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
  let task,src
  try{
   if(file.type==='application/pdf'||/\.pdf$/i.test(file.name||'')){
    const lib=await import('./pdfjs/pdf.min.mjs')
    lib.GlobalWorkerOptions.workerSrc=new URL('./pdfjs/pdf.worker.min.mjs',document.baseURI).href
    const data=new Uint8Array(await file.arrayBuffer())
    // PDF.js transfers the input buffer to its worker. Keep the original for download.
    task=lib.getDocument({data:data.slice(),isEvalSupported:false,useWasm:false,maxImageSize:16000000})
    const pdf=await task.promise
    if(pdf.numPages>16)throw Error('size')
    for(let n=1;n<=pdf.numPages;n++){
     const page=await pdf.getPage(n),v=page.getViewport({scale:1})
     const viewport=page.getViewport({scale:Math.min(4,1850/Math.max(v.width,v.height))})
     canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
     await page.render({canvasContext:ctx,viewport}).promise
     yield* readPage(c,f,canvas,{'source.pdf':data},n,stats)
     page.cleanup()
    }
   }else{
    const type=imageType(file)
    if(!Object.values(images).includes(type))throw Error('type')
    const img=new Image()
    src=URL.createObjectURL(type===file.type?file:file.slice(0,file.size,type));img.src=src
    await img.decode()
    const w=img.naturalWidth,h=img.naturalHeight
    if(w*h>40000000)throw Error('size')
    const scale=Math.min(1,2400/Math.max(w,h))
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(img,0,0,canvas.width,canvas.height)
    const source={'source.img':new Uint8Array(await file.arrayBuffer()),'type.txt':new TextEncoder().encode(type)}
    yield* readPage(c,f,canvas,source,1,stats)
   }
  }finally{
   if(src)URL.revokeObjectURL(src)
   canvas.width=canvas.height=1
   await task?.destroy()
  }
 }
 return {booking,read,ready,reference,accept,passenger}
})()
