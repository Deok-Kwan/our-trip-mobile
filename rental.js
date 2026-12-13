'use strict'
const rentalIcons={
 passport:'M5 3h13a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5zM16 10a4 4 0 1 1-8 0 4 4 0 1 1 8 0M8 10h8m-4-4q-3 4 0 8 3-4 0-8M9 17h6',
 card:'M3 5h18v14H3zM3 10h18M7 15h3',
 idcard:'M2 5h20v14H2zM10 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 16q3-5 6 0m3-6h5m-5 4h4',
 fuel:'M3 21h12M5 21V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v17M5 10h8m0 2h2q2 0 2 2v3a2 2 0 0 0 4 0V8l-4-4m1 2v3h3',
 receipt:'M6 21V3l3 2 3-2 3 2 3-2v18l-3-2-3 2-3-2zM9 9h6M9 13h4',
 bag:'M4 7h16v13H4zM9 7V3h6v4M8 11v5m8-5v5M7 20v2m10-2v2',
 key:'M11 10a5 5 0 1 1-2.5-5.5 5 5 0 0 1 2.5 5.5L21 20m-3-3 3-3m-6 0 2-2',
 bus:'M4 18V6q0-3 8-3t8 3v12H4zM4 12h16M7 15h1m8 0h1M6 18v3m12-3v3M10 6h4',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
 warn:'M12 3L2 21h20zM12 10v4m0 3v.5',
 check:'M5 12l4 4L19 6',
 language:'M2 5h12M8 2v3m4 0q-2 9-9 12m2-9q1 4 6 7m1 6 5-13 5 13m-8-4h6',
 route:'M3 12l18-9-9 18-1-8z',
 list:'M3 6l2 2 4-4m3 2h9M3 13l2 2 4-4m3 2h9M3 20l2 2 4-4m3 2h9'
}
function rideIcon(k){return rentalIcons[k]?'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+rentalIcons[k]+'"/></svg>':icon(k)}
function rideDetails(label,body,ico='list'){
 return '<details class="ride-more"><summary>'+rideIcon(ico)+'<b>'+esc(label)+'</b>'+icon('arrow')+'</summary><div>'+body+'</div></details>'
}
function rideLines(r,from,to,cols){
 let body=''
 for(let i=from;i<=to;i++)if(r[i]){
  const v=values(r[i],cols)
  if(v)body+='<div class="ride-line">'+v+'</div>'
 }
 return body
}
function phraseRow(r,n,col,jcol,step=0){
 if(!V(r[n],col)||!V(r[n+step],jcol))return ''
 return btn('phrase:'+n+','+col+','+jcol+','+step,icon('chat')+'<span>'+esc(V(r[n],col))+'</span>'+icon('arrow'),'phrase')
}
function staffPhrase(data){
 const [n,col,jcol,step]=data.split(','),r=tab('렌터카 수령').rows
 const jp=V(r[Number(n)+Number(step)],jcol)
 if(!jp)return toast('시트에서 일본어 문구를 확인해 주세요.')
 popup('직원에게 보여주기','<div class="staff"><small>日本語</small><div lang="ja">'+readable(jp)+'</div><p>'+esc(V(r[n],col))+'</p></div>'+btn('copy:'+jp,icon('copy')+'일본어 복사','primary'))
}
function compactContact(t){
 const {branch}=contactInfo(t)
 return '<div class="quick-contact">'+btn('hotlines',icon('headset')+'트립닷컴 한국어 상담'+icon('arrow'),'')+(branch?'<a href="tel:'+branch.replace(/-/g,'')+'" aria-label="영업소 전화 · 일본어">'+icon('phone')+'<span>영업소<small>일본어</small></span></a>':'')+'</div>'
}
function rentalMarks(){
 try{const saved=JSON.parse(get('rental-marks')||'{}');return saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{}}catch{return {}}
}
function markKey(s){
 let h=2166136261
 for(const c of id+'|'+V(trip()?.rows[1],'E')+'|'+s)h=Math.imul(h^c.charCodeAt(0),16777619)
 return (h>>>0).toString(36)
}
function rideList(titleText,items,type,extra=''){
 const done=rentalMarks()
 let total=0
 const rows=items.filter(x=>x[1]).map(([symbol,label,hint,more,source],i)=>{
  const token=markKey([type,i,label,hint,more,source].join('|')),on=!!done[token]
  if(on)total++
  return '<div class="task-row"><label><span class="task-symbol">'+rideIcon(symbol)+'</span><span><strong>'+esc(label)+'</strong>'+(hint?'<small>'+readable(hint)+'</small>':'')+'</span><input type="checkbox" data-task="'+token+'" '+(on?'checked':'')+'><i>'+rideIcon('check')+'</i></label>'+(more?'<details><summary aria-label="'+esc(label)+' 자세히">자세히 '+icon('arrow')+'</summary><p>'+esc(more)+'</p></details>':'')+'</div>'
 })
 return '<article class="ride-check"><div class="check-heading"><h3>'+esc(titleText)+'</h3><strong aria-live="polite">'+total+' / '+rows.length+'</strong></div><progress aria-label="'+esc(titleText)+' 진행률" value="'+total+'" max="'+(rows.length||1)+'"></progress>'+rows.join('')+extra+'<small class="device-only">체크 상태는 이 기기에만 저장됩니다.</small></article>'
}
document.addEventListener('change',e=>{
 const input=e.target.closest('input[data-task]')
 if(!input)return
 const done=rentalMarks()
 if(input.checked)done[input.dataset.task]=1
 else delete done[input.dataset.task]
 const json=JSON.stringify(done)
 set('rental-marks',json)
 const card=input.closest('.ride-check'),progress=card.querySelector('progress')
 progress.value=card.querySelectorAll('input:checked').length
 card.querySelector('.check-heading strong').textContent=progress.value+' / '+progress.max
 if(get('rental-marks')!==json)card.querySelector('.device-only').textContent='이 기기에 체크 상태를 저장할 수 없어요.'
})
function rideReturn(t){
 const r=t.rows,g=n=>V(r[n],'G'),times=x=>x.match(/\d{1,2}:\d{2}/g)||[]
 const [arrive,finish]=times(g(10)),checkin=times(g(8))[0],booked=times(g(2))[0],flight=times(V(r[2],'J'))[0]
 const station=g(4).split('|')[0].trim()
 const point=(k,time,name)=>'<div>'+rideIcon(k)+'<b>'+esc(time||'—')+'</b><small>'+name+'</small></div>'
 const flow='<div class="route-flow">'+point('pin',arrive,'영업소 도착')+point('car',finish,'반납 완료')+point('plane',checkin,'공항 체크인')+'</div>'
 const map=(key,label,ico,cls)=>r[7]?.[key]?.link?anchor(r[7][key].link,rideIcon(ico)+label,cls):''
 const jobs=[13,14,15,16,17].map((n,i)=>{
  const note=V(r[n],'H'),label=g(n).replace(/^\d+\s*/,'')
  const hint=[/가득/,/영수증.*사진/,/트렁크/,/ETC/,/무료 셔틀/][i].test(note)?['연료 가득 채우기','주유 영수증과 차량 사진','트렁크·좌석·수납함','차 키와 ETC 카드 반납','국제선 무료 셔틀'][i]:''
  return [['fuel','receipt','bag','key','bus'][i],label,hint,note]
 })
 const caution=/조기 반납.*추가 요금/.test(g(11))?'수령할 때 조기 반납 가능 여부와 요금 확인':g(11)
 const locationNote=/공항 터미널에 직접 반납할 수 없/.test(g(3))?'공항 터미널 반납 불가':g(3)
 return '<article class="dropoff"><div class="split-heading"><h3>반납 예약 <b>'+esc(booked||'—')+'</b></h3><span>'+icon('plane')+' 귀국편 '+esc(flight||'—')+'</span></div>'+
 '<div class="target-caption">조기 반납 시 권장 시간</div>'+flow+
 (caution?'<div class="ride-note">'+rideIcon('warn')+'<span>'+esc(caution)+'</span></div>':'')+
 '<div class="station"><div class="station-name">'+icon('pin')+'<div><h3>'+esc(station)+'</h3><small>'+esc(locationNote)+'</small></div></div><div class="ride-actions">'+map('G','길찾기','route','ride-main')+map('I','지도 보기','pin','ride-sub')+'</div></div>'+
 rideDetails('출발 시각과 영업소 정보',rideLines(r,8,11,'G')+rideLines(r,2,2,'GJ')+rideLines(r,3,6,'G')+field(r[7]?.K)+rideLines(r,23,23,'GJ'),'clock')+'</article>'+
 rideList('반납 순서',jobs,'return')+
 '<article class="phrases"><h3>'+rideIcon('language')+'직원에게 보여줄 일본어</h3>'+phraseRow(r,19,'G','G',1)+phraseRow(r,21,'G','G',1)+'</article>'
}
function ridePacking(t){
 const r=t.rows,a=n=>V(r[n],'A'),c=n=>V(r[n],'C'),papers=c(55).split(/\s*\+\s*/)
 const items=papers.map((v,i)=>[i?'idcard':'passport',v,a(55)])
 const card=c(58).match(/해외 신용카드/)?.[0],driver=c(57).split(/\s*·\s*/)
 items.push(
  ['passport',a(56),c(56).replace(/^.*협약\s+(?=종이 책자)/,''),'',c(56)],
  ['idcard',a(57),driver.slice(0,2).join(' · '),'',c(57)],
  ['card',card||a(58),card?a(58)+' · '+(c(58).includes('IC칩')?'IC칩 실물':'여권 이름 확인'):c(58),'',c(58)],
  ['ticket',a(59),c(59).split('.')[0].replace(/을 준비해요$/,''),'',c(59)]
 )
 return rideList('수령 전 확인',items,'packing',rideDetails('운전자와 서류 세부 조건',rideLines(r,54,59,'AC'),'idcard'))+
 '<article class="phrases"><h3>'+rideIcon('language')+'현장에서 쓸 일본어</h3>'+[64,65,66].map(n=>phraseRow(r,n,'A','C')).join('')+'</article>'+
 rideDetails('길을 잃거나 늦어질 때',rideLines(r,60,63,'A')+btn('section:3','지연 대응 열기','ride-main'),'clock')+
 rideDetails('시트 기준 및 참고 자료',rideLines(r,67,71,'AD'))
}
function delayGuide(i){
 const r=tab('렌터카 수령').rows,ko=V(r[81],'A')
 if(i===1)return popup('한국어 채팅 안내','<div class="help-body"><article><h3>보낼 문구</h3>'+
  (ko?'<div class="scriptbox">'+readable(ko)+'</div>'+btn('copy:'+ko,icon('copy')+'문구 복사','primary'):'')+rideLines(r,86,87,'A')+
  '</article><article><h3>채팅 연결 방법</h3>'+rideLines(r,74,80,'ACD')+'</article></div>')
 if(i===2)return popup('전화 문의 안내','<article>'+rideLines(r,88,92,'AC')+'</article><article><h3>지연 시 예약 유지 조건</h3>'+rideLines(r,62,63,'A')+'</article>')
 popup('공항 안내소에서','<article>'+rideLines(r,93,93,'A')+rideLines(r,98,100,'AD')+'</article><article>'+rideLines(r,72,73,'A')+'</article>')
}
function rideDelay(t){
 const r=t.rows,ko=V(r[81],'A'),jp=V(r[94],'A')
 const {hours,korean,support}=contactInfo(t)
 const start=(i,titleText,more)=>'<div class="step-heading"><span>'+i+'</span><h3>'+titleText+'</h3>'+btn('delay-guide:'+i,more+icon('arrow'),'guide',titleText+' '+more)+'</div>'
 return '<div class="urgent">'+rideIcon('clock')+'<b>'+esc(V(r[73],'A').split('.')[0])+'</b></div>'+
 '<article class="howto">'+start(1,'한국어 채팅','문구 보기')+
 '<div class="ride-actions">'+(ko?btn('copy:'+ko,icon('copy')+'문구 복사','ride-main'):'')+anchor(support,icon('chat')+'채팅 열기 ↗','ride-sub')+'</div>'+
 '<p>렌터카 예약을 선택하고 복사한 문구를 보내세요.</p></article>'+
 '<article class="howto">'+start(2,'답이 없으면 전화','통화 안내')+
 '<a class="ride-sub direct" href="tel:'+korean.replace(/-/g,'')+'">'+icon('phone')+'<span>한국어 상담</span>'+readable(korean)+'</a>'+
 '<small>'+esc(hours)+' · 국제전화 요금이 들 수 있어요.</small>'+
 '<p>'+readable('앱 무료 통화 · 고객센터 → 전화 문의 → 인터넷 전화')+'</p></article>'+
 '<article class="howto">'+start(3,'공항 안내소에 요청','이용법')+
 (jp?btn('phrase:98,A,A,-4',rideIcon('language')+'일본어 크게 보여주기','ride-main direct'):'')+
 '<p>연결이 안 되면 직원에게 바우처도 함께 보여주세요.</p></article>'+
 rideDetails('예약 유지와 수속 후 할 일',rideLines(r,87,87,'A')+rideLines(r,92,92,'A')+rideLines(r,99,100,'AD')+btn('section:0',icon('car')+'수령 안내 보기','wide'),'list')
}
