'use strict'
// Apply the device's reading preferences before the first paint.
const reading=(()=>{
 const root=document.documentElement,levels=[100,115,130,150,175,200]
 const{get,set}=tripLink
 let percent=Number(get('text-size')),bold=get('text-bold')==='1'
 if(!levels.includes(percent))percent=100
 let current,limit=3
 const flag=(k,on)=>root.toggleAttribute('data-'+k,on)
 function layout(){
  const ratio=percent/100,w=Math.min(document.documentElement.clientWidth||window.innerWidth,720)
  const available=(w-(w<=375?24:Math.min(52,.09*w)))/(ratio*(bold?1.04:1))
  const enlarged=percent>100,assist=enlarged||bold
  root.style.setProperty('--reader',ratio)
  flag('bold',bold)
  flag('enlarged',enlarged)
  flag('reflow',assist&&available<348)
  flag('stack',assist&&available<269)
  flag('largest',assist&&available<208)
  flag('wrap-days',assist&&available<234)
  const next=!assist||available>=303?3:available>=212?2:1
  const days=assist?Math.max(2,Math.min(7,Math.floor((available-13)/45))):7
  root.style.setProperty('--days-visible',days===6?5:days)
  const changed=next!==limit
  limit=next
  if(changed&&window.refreshGridSize)window.refreshGridSize()
 }
 function syncControls(){
  if(!current)return
  for(const b of current.querySelectorAll('[data-size]'))b.setAttribute('aria-pressed',String(Number(b.dataset.size)===percent))
  current.querySelector('[role=switch]').setAttribute('aria-checked',String(bold))
  current.querySelector('output').textContent=percent+'%'
  current.querySelector('.saved-hint').textContent=get('text-size')===String(percent)&&get('text-bold')===(bold?'1':'0')?'이 기기에 자동으로 저장돼요.':'설정은 이 기기에만 적용돼요.'
  document.querySelectorAll('.size-value').forEach(el=>el.textContent=percent+'%')
 }
 function apply(n,b){
  if(!levels.includes(n))return
  percent=n;bold=b
  set('text-size',String(n))
  set('text-bold',b?'1':'0')
  layout()
  syncControls()
 }
 function open(){
  if(current?.open)return
  const d=current=document.createElement('dialog')
  d.className='reading-dialog'
  d.setAttribute('aria-labelledby','reading-title')
  d.innerHTML='<div class="read-title"><h2 id="reading-title">글자 크기</h2><button class="circle" aria-label="글자 설정 닫기">'+icon('close')+'</button></div>'+
  '<div class="read-preview"><div><span>미리 보기</span><output aria-live="polite"></output></div><b>공항으로 이동</b><p>오전 10시 30분 출발</p></div>'+
  '<div class="size-list" role="group" aria-label="글자 크기 비율">'+levels.map(n=>'<button type="button" data-size="'+n+'">'+n+'%</button>').join('')+'</div>'+
  '<button class="bold-toggle" role="switch" type="button"><span>굵은 글씨</span><i aria-hidden="true"></i></button>'+
  '<p class="saved-hint"></p><div class="reading-actions"><button type="button" class="reset">기본값</button><button type="button" class="done">완료</button></div>'
  document.body.append(d)
  syncControls()
  d.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>apply(Number(b.dataset.size),bold))
  d.querySelector('.bold-toggle').onclick=()=>apply(percent,!bold)
  d.querySelector('.reset').onclick=()=>apply(100,false)
  d.querySelector('.circle').onclick=d.querySelector('.done').onclick=()=>d.close()
  d.onclose=()=>{d.remove();current=null}
  d.showModal()
  d.querySelector('[aria-pressed=true]').focus({preventScroll:true})
  d.scrollTop=0
 }
 layout()
 window.addEventListener('resize',layout)
 window.addEventListener('storage',e=>{
  if(![tripLink.key+'text-size',tripLink.key+'text-bold'].includes(e.key))return
  const n=Number(get('text-size'))
  percent=levels.includes(n)?n:100;bold=get('text-bold')==='1'
  layout();syncControls()
 })
 window.addEventListener('DOMContentLoaded',()=>{
  const header=document.querySelector('header'),nav=document.querySelector('nav')
  function measure(){
   root.style.setProperty('--bar-height',Math.ceil(header.getBoundingClientRect().height)+'px')
   root.style.setProperty('--nav-height',Math.ceil(nav.getBoundingClientRect().height)+'px')
  }
  const observer=new ResizeObserver(measure)
  observer.observe(header);observer.observe(nav)
  layout();measure()
 })
 return {open,get size(){return percent},get maxColumns(){return limit}}
})()
