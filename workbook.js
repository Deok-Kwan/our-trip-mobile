'use strict';
function unpack(bytes){
 const files=fflate.unzipSync(new Uint8Array(bytes),{filter:f=>/^xl\/(workbook|_rels|sharedStrings|styles|worksheets|comments|drawings|media)/.test(f.name)&&f.originalSize<20000000})
 const xml=path=>{if(!files[path])return null;const d=new DOMParser().parseFromString(fflate.strFromU8(files[path]),'application/xml');if(d.querySelector('parsererror'))throw Error('XML');return d}
 const all=(el,key)=>Array.from(el?.getElementsByTagNameNS('*',key)||[])
 const first=(el,key)=>el?.getElementsByTagNameNS('*',key)[0]
 const val=(el,key)=>first(el,key)?.textContent||''
 const attr=(el,key)=>el?.getAttribute(key)||''
 const rels=path=>Object.fromEntries(all(xml(path.replace(/([^/]+)$/,'_rels/$1.rels')),'Relationship').map(r=>[attr(r,'Id'),attr(r,'Target')]))
 const resolve=(path,to)=>new URL(to,'https://local/'+path).pathname.slice(1)
 const book='xl/workbook.xml',targets=rels(book),ss=all(xml('xl/sharedStrings.xml'),'si').map(e=>e.textContent)
 const styles=xml('xl/styles.xml'),formats=all(first(styles,'cellXfs'),'xf').map(e=>+attr(e,'numFmtId')),custom=Object.fromEntries(all(styles,'numFmt').map(e=>[attr(e,'numFmtId'),attr(e,'formatCode')]))
 const tabs=all(xml(book),'sheet').map((sheet,index)=>{
  const name=attr(sheet,'name'),path=resolve(book,targets[attr(sheet,'r:id')]),links=rels(path),d=xml(path),rows={},cells={}
  if(!d)throw Error('sheet')
  function cell(ref){
   if(!cells[ref]){
    const col=ref.replace(/\d/g,''),n=+ref.slice(col.length)
    rows[n]??={}
    cells[ref]=rows[n][col]={ref,n,col,v:''}
   }
   return cells[ref]
  }
  // Google exports repeated literal links as shared formulas, and splits long
  // URL strings at Excel's 255-character boundary. Only reuse constant links.
  const stopLinks=new Map()
  for(const c of all(d,'c')){
   const ref=attr(c,'r'),type=attr(c,'t'),fmt=formats[+attr(c,'s')],code=custom[fmt]||''
   let f=val(c,'f')
   if(name==='여행 일정'&&/^[KLM]\d+$/.test(ref)){
    f=f.replace(/"\s*&\s*"/g,'')
    const formula=first(c,'f'),si=attr(formula,'si')
    if(si&&attr(formula,'t')==='shared'){
     if(/^HYPERLINK\("https:\/\/[^"]+",\s*"[^"]*"\)$/i.test(f))stopLinks.set(si,f)
     else if(!f)f=stopLinks.get(si)||''
    }
   }
   let v=val(c,'v')
   if(type==='s')v=ss[+v]??''
   if(type==='inlineStr')v=val(c,'is')
   if(!v&&!f)continue
   const item=cell(ref),num=Number(v)
   if(type==='b'){item.checked=v==='1';v=item.checked?'선택됨':'미선택'}
   if((!type||type==='n')&&v&&Number.isFinite(num)){
    item.num=num
    const date=(fmt>=14&&fmt<=17||fmt===22||/yy|dd/i.test(code)||name.includes('날씨')&&['A','O'].includes(item.col)&&num>30000)
    const time=(fmt>=18&&fmt<=22||/h/i.test(code)||name==='여행 일정'&&['B','C'].includes(item.col)&&num>=0&&num<1||date&&num%1!==0)
    const iso=new Date(Math.round(num*1440)*60000-2209161600000)
    if((date||time)&&isFinite(iso))v=[date&&iso.toISOString().slice(0,10),time&&iso.toISOString().slice(11,16)].filter(Boolean).join(' ')
    else v=String(num)
   }
   item.v=v;item.f=f
   item.link=f.match(/HYPERLINK\(\s*"(https?:\/\/[^"]+)"/i)?.[1]||(/^https?:\/\/\S+$/.test(v)?v:'')
   item.photo=f.match(/\bIMAGE\(\s*"(https:\/\/[^"]+)"\s*[,)]/i)?.[1]
  }
  for(const h of all(d,'hyperlink')){
   const a=cell(attr(h,'ref').split(':')[0])
   a.link=links[attr(h,'r:id')]||a.link;a.loc=attr(h,'location')
  }
  for(const target of Object.values(links).filter(t=>/^(\.\.\/|\/xl\/)comments\d+.xml$/.test(t))){
   for(const c of all(xml(resolve(path,target)),'comment'))cell(attr(c,'ref')).note=val(c,'text')
  }
  for(const drawing of all(d,'drawing')){
   const file=resolve(path,links[attr(drawing,'r:id')]),rels2=rels(file)
   for(const pic of all(xml(file),'pic')){
    const from=first(pic.parentNode,'from'),target=rels2[attr(first(pic,'blip'),'r:embed')]
    if(!from||!target)continue
    const img=files[resolve(file,target)]
    if(!img)continue
    const imageCell=cell(String.fromCharCode(65+Number(val(from,'col')))+(1+Number(val(from,'row'))))
    imageCell.checksum=img.reduce((h,b)=>Math.imul(h^b,16777619),2166136261)
    imageCell.img=URL.createObjectURL(new Blob([img],{type:/png$/i.test(target)?'image/png':'image/jpeg'}))
   }
  }
  return {name,rows,cells,index,nums:Object.keys(rows).map(Number)}
 })
 if(!tabs.length||!tabs.some(t=>t.nums.length))throw Error('empty')
 return tabs
}
