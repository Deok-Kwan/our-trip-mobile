'use strict'
// One-time setup. Both copies of the fresh, independent return key are
// wrapped on device. The family's existing key never leaves the browser.
;(()=>{
 const field=id=>document.getElementById(id)
 const report=(s,fail=false)=>{field('status').textContent=s;field('status').classList.toggle('bad',fail)}
 if(self!==top||!crypto.subtle){field('setup').hidden=true;report('이 페이지를 Safari나 Chrome에서 직접 열어 주세요.',true);return}
 const pub='MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEA55dWJLttajTs6rxuJwR1vc5sPiXvMJYJlpaPnfS7aUBmx1TWPjfmgZSu0oabndg4MyKRdSD8M6Xw8YW97JGmalCq3lB9aEl72BjcQ43ofjMq/7qJP6j1JAUT9amMaS8jrmAyCJ+VXq6S4wrN+eEUOkQP4QL/SE+uJaUkX2eCQN+9rOL20ZgBZi+8mZ3JCdC2OL4Q7p62Xl25MKXBv+v44HY+YRMdQU7GfdP6Jea71ZEGt301XHPEilfAAh+rSwhsGxalfNpxgwNOeSnMdPOIikitUx/5MnuQhvnBB2YR4LNnCrfJn7bDy2h+WhvczbXazsHgAC9nzqsg0IMFfTwf1DrtKPvrfY30Iuh///JpaAIP38NuxLbGKS/QLgCZIG45+65f7pOV33xnp0QVSpZp2hTukpdcIh0TiY7oymud/3z17qmfRY6JLBHZM2vZnGWvwGqU6VwOxALlKHv3l6YDu2FoE8xl/H0JjRrmoDtspuZ3dguhtKkzHvjCUJqv3dN3AgMBAAE='
 const index='e3584639aa68742041a5f1d9.bin'
 const enc=s=>new TextEncoder().encode(s)
 const saved=tripLink.parse(tripLink.get('id'))||tripLink.pending()
 const connected=!!tripLink.secret(saved)
 field('join').hidden=connected
 if(connected)field('device').textContent='이 브라우저에 연결된 가족 링크로 확인합니다.'
 const join=(...a)=>{
  const bytes=new Uint8Array(a.reduce((n,b)=>n+b.byteLength,0))
  let i=0
  for(const b of a){bytes.set(new Uint8Array(b),i);i+=b.byteLength}
  return bytes
 }
 async function make(id,token){
  const s=crypto.subtle
  const response=await fetch('./vault/'+index,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'})
  if(!response.ok)throw Error('network')
  const file=await response.arrayBuffer()
  const master=await s.importKey('raw',enc(token),'HKDF',false,['deriveKey'])
  const info=tag=>enc('trip-docs/v1/'+id+'/'+tag)
  const localKey=(salt,context,usage)=>s.deriveKey({name:'HKDF',hash:'SHA-256',salt,info:context},master,{name:'AES-GCM',length:256},false,[usage])
  // Require successful authentication of the actual existing index.
  const key=await localKey(file.slice(0,16),info('index'),'decrypt')
  const checked=await s.decrypt({name:'AES-GCM',iv:file.slice(16,28),additionalData:info('index')},key,file.slice(28))
  new Uint8Array(checked).fill(0)
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
  const wrap=await localKey(salt,info('shared-return-v1'),'wrapKey')
  const recipient=await s.importKey('spki',Uint8Array.from(atob(pub),c=>c.charCodeAt(0)),{name:'RSA-OAEP',hash:'SHA-256'},false,['wrapKey'])
  const fresh=await s.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt'])
  const family=join(salt,iv,await s.wrapKey('raw',fresh,wrap,{name:'AES-GCM',iv,additionalData:info('shared-return-v1')}))
  const sender=await s.wrapKey('raw',fresh,recipient,{name:'RSA-OAEP',label:family})
  return 'TRIP1-'+btoa(String.fromCharCode(...join(family,sender))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
 }
 field('create').onclick=async()=>{
  const {id,token}=field('join').hidden?{id:saved,token:tripLink.secret(saved)}:tripLink.split(field('entry').value)
  field('entry').value=''
  if(!token||!id){report('출국편을 볼 수 있는 기기에서 가족 설치 링크를 복사해 붙여넣으세요.',true);return}
  field('create').disabled=true
  report('기존 가족 서류를 확인하고 있어요…')
  try{
   const code=await make(id,token)
   field('setup').hidden=true;field('finish').hidden=false
   field('code').value=code
   report('가족 링크 확인 완료')
  }catch(e){
   const bad=e.name==='OperationError'
   if(bad){field('device').textContent='';field('join').hidden=false}
   report(bad?'출국편이 열리는 가족 설치 링크를 다시 확인해 주세요.':'인터넷에 연결한 뒤 Safari나 Chrome에서 다시 시도해 주세요.',true)
  }finally{field('create').disabled=false}
 }
 field('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(field('code').value);report('설정 코드를 복사했습니다. 대화에 붙여넣으세요.')}
  catch{field('code').focus();field('code').select();report('아래 코드 전체를 선택해 복사해 주세요.')}
 }
})()
