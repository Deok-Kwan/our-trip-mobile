'use strict'
;(()=>{
 const {apple,android,standalone,current,link}=tripLink
 if(standalone){location.replace(link(tripLink.installedId()));return}
 const ua=navigator.userAgent
 const embedded=/kakaotalk|naver\(|naverapp|instagram|fbav|fban|line\/|daumapps|; wv\)/i.test(ua)
 const other=apple&&/crios|fxios|edgios|opios/i.test(ua)
 const here=link(current,true),$=s=>document.querySelector(s)
 let offer=null,ready=false,choice=android?'android':'ios',finished=false,timer
 if(!embedded)tripLink.stage()
 function status(text){
  $('#message').textContent=text
  clearTimeout(timer)
  timer=setTimeout(()=>$('#message').textContent='',3800)
 }
 function update(){
  if(!ready)return
  $('#ios').hidden=choice!=='ios'
  $('#android').hidden=choice!=='android'
  for(const b of document.querySelectorAll('[data-device]'))b.setAttribute('aria-pressed',String(b.dataset.device===choice))
  $('#tip').textContent=choice==='ios'?'‘홈 화면에 추가’가 없다면 공유 목록 아래 ‘동작 편집’에서 추가할 수 있어요.':'설치 메뉴가 없다면 Chrome의 일반 탭에서 다시 열고 앱 목록에 ‘삿포로 여행’이 있는지도 확인해 주세요.'
  const show=android&&!embedded&&!finished&&(!!offer||typeof navigator.install==='function')
  $('#prompt').hidden=$('#alternative').hidden=!show
  $('#prompt span').textContent=offer?'앱 설치하기':'앱 설치 또는 열기'
 }
 window.addEventListener('beforeinstallprompt',e=>{
  if(!android||embedded)return
  e.preventDefault()
  offer=e
  update()
 })
 function installed(){
  finished=true;offer=null;update()
  if(!ready)return
  $('#done').hidden=false
  $('#done').textContent='휴대폰에서 ‘삿포로 여행’ 아이콘을 눌러 일정을 확인하세요.'
 }
 window.addEventListener('appinstalled',installed)
 async function promptUser(){
  const button=$('#prompt')
  button.disabled=true
  try{
   if(offer){
    const event=offer
    offer=null
    const result=await event.prompt()
    if((result||await event.userChoice)?.outcome==='accepted')installed()
    else status('설치를 취소했어요. Chrome 메뉴에서도 설치할 수 있어요.')
   }else if(typeof navigator.install==='function'){
    await navigator.install()
    installed()
   }
  }catch{status('Chrome의 더보기 메뉴에서 설치할 수 있어요.')}
  finally{button.disabled=false;update()}
 }
 async function copyLink(){
  try{
   await navigator.clipboard.writeText(here)
   status('설치 링크를 복사했어요.')
  }catch{
   $('#copy-help').hidden=false
   $('#copy-value').value=here
   $('#copy-value').focus()
   $('#copy-value').select()
  }
 }
 document.addEventListener('DOMContentLoaded',()=>{
  ready=true
  $('#open').href=link(current)
  if(current&&tripLink.split(here).token)$('#private').textContent='탑승권과 예약 서류를 열고 일정과 장소를 편집할 수 있어요. 가족끼리만 공유하세요.'
  if(!current){
   $('#open span').textContent='여행 시트 연결하기'
   $('#private').textContent='시트 연결 정보가 없는 기본 설치 링크입니다.'
  }
  if(embedded||other||/SamsungBrowser/i.test(ua)){
   const target=apple?'Safari':'Chrome'
   $('#embedded').hidden=false
   $('#external-heading').textContent=target+'에서 열어 주세요'
   $('#external-help').textContent='아래 링크를 복사한 뒤 '+target+' 주소창에 붙여넣으세요.'
  }
  for(const b of document.querySelectorAll('[data-device]'))b.onclick=()=>{choice=b.dataset.device;update()}
  for(const b of document.querySelectorAll('[data-copy]'))b.onclick=copyLink
  $('#prompt').onclick=promptUser
  if(navigator.share){
   $('#share').hidden=false
   $('#share').onclick=async()=>{
    try{await navigator.share({title:'삿포로 여행 설치하기',url:here})}catch(e){if(e.name!=='AbortError')await copyLink()}
   }
  }
  if(!apple&&!android){
   const qr=document.createElement('script')
   qr.src='qr.js'
   qr.onload=()=>LocalQR.toCanvas($('#scan canvas'),here,{errorCorrectionLevel:'M',margin:4,scale:7,color:{dark:'#112e44'}}).then(()=>$('#scan').hidden=false).catch(()=>{})
   document.head.append(qr)
  }
  if(navigator.serviceWorker)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})
  update()
 })
})()
