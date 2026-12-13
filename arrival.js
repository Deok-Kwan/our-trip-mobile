'use strict'
// Original vector scenery. Everything is drawn locally, including the night sky.
function arrivalLandscape(){
 let seed=146
 const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const rnd=n=>Math.floor(random()*n)
 const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const P=(d,f,e='')=>'<path d="'+d+'" fill="'+f+'" '+e+'/>'
 const stroke=(d,c,w,e='')=>P(d,'none','stroke="'+c+'" stroke-width="'+w+'" '+e)
 const C=(x,y,r,c,e='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" '+e+'/>'
 const R=(x,y,w,h,c,e='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" '+e+'/>'
 const G=(body,trans='',ext='')=>'<g '+(trans?'transform="'+trans+'" ':'')+ext+'>'+body+'</g>'
 const place=(id,x,y,s=1)=>'<use href="#aw-'+id+'" xlink:href="#aw-'+id+'" transform="translate('+x+' '+y+') scale('+s+')"/>'
 const paint=k=>'url(#aw-'+k+')'
 const stops=arr=>arr.map(([o,c,a])=>'<stop offset="'+o+'" stop-color="'+c+'" stop-opacity="'+(a??1)+'"/>').join('')
 const grad=(id,arr,v='x2="0" y2="1"')=>'<linearGradient id="aw-'+id+'" '+v+'>'+stops(arr)+'</linearGradient>'
 const glow=(id,c,a)=>'<radialGradient id="aw-'+id+'">'+stops([[0,c,a],[.32,c,a*.47],[1,c,0]])+'</radialGradient>'
 const item=(id,e)=>'<g id="aw-'+id+'">'+e+'</g>'
 const gold='#ffc675',snow='#ecfaff'
 let defs=grad('sky',[[0,'#071932'],[.19,'#0c2e5d'],[.37,'#225993'],[.485,'#649bce'],[.576,'#f7b499'],[.674,'#ffc78d'],[1,'#3c6688']])+
  grad('sun',[[0,'#fff9d4'],[1,'#ffbd67']])+glow('glow','#ffc37f',.75)+glow('lampglow','#ffaf57',.75)+glow('frost','#dccaff',.28)+
  grad('aurora',[[0,'#7ef9df',0],[.32,'#4de8cf',.39],[.52,'#a4d8ff',.12],[.79,'#8f80f0',.23],[1,'#89afff',0]],'x2="1" y2=".3"')+
  grad('peaks',[[0,'#fef9f5'],[1,'#acd4f3']])+grad('pines',[[0,'#255579'],[1,'#10294b']])+
  grad('road',[[0,'#f5f6ff'],[.38,'#accef0'],[1,'#618dc6']])+grad('edge',[[0,'#10284c',0],[.35,'#0d2850',.74],[.72,'#081d40',.99],[1,'#061a38']])+
  grad('metal',[[0,'#84294c'],[.42,'#dd4951'],[.7,'#ff714f'],[1,'#ffac5c']],'x2="1" y2="0"')+
  grad('light',[[0,'#fffdd9'],[1,'#ffba56']])+
  grad('wood',[[0,'#965a6c'],[1,'#443653']])+
  grad('shadow',[[0,'#234979',.54],[.74,'#21477a',.12],[1,'#183e6e',0]])+
  grad('scarf',[[0,'#e55755'],[.32,'#fe7954'],[1,'#ffb256']],'x2="1" y2=".15"')+
  item('star',P('M0-8Q.8-.7 6 0Q.8 1 0 8Q-.7 1-6 0Q-.7-1 0-8',snow))+
  item('tree',R(-2,-23,4,26,'#182e4d')+P('M0-85L11-58L7-59L16-39L11-40L23-20L17-21L28-3L6-8L2-4L-23-1L-15-16L-23-14L-12-36L-17-34L-7-55L-12-52Z',paint('pines'))+
   P('M0-85L9-62L2-66L0-60L-3-64L-12-52ZM-5-55L-2-50L-4-47L3-49L-2-43L-16-36ZM8-54L16-39L5-43L9-44L2-49ZM-11-35L-4-33L-8-31L4-35L-6-26L-10-27L-22-15ZM8-34L19-22L9-26L11-27L3-29ZM-14-16L-5-15L7-21L-1-13L-8-13L-22-3ZM8-19L19-15L27-4L15-10L18-11L7-13Z','#a5cfee')+
   P('M0-85L3-70L-1-71L-8-61ZM-9-48L-4-47L2-49L-12-42ZM-12-34L-4-33L-13-30L-17-25ZM10-32L15-26L11-27L3-30ZM-12-16L-6-15L5-20L-4-14L-14-12L-21-5Z',snow))+
  item('lamp',R(-1.5,-81,3,82,'#132e50')+P('M-3 1L-2-17H2L4 1ZM-7-92L0-101L7-92L5-77H-5Z','#123054')+P('M-5-91H5L3-80H-3Z',paint('light'))+C(0,-86,24,paint('lampglow'))+C(0,-86,8,paint('glow'))+C(0,-101,1.8,gold)+P('M-8-92L0-101L7-95L-1-97Z',snow))
 const sky=R(-965,-5,2410,980,paint('sky'))+C(250,355,380,paint('frost'))+
  P('M-220 400Q70 447 384 118Q522-25 800-100V480H-220Z',paint('aurora'),'opacity=".4"')+
  P('M-540 325Q-8 563 355 335Q541 216 782 276Q617 181 424 280Q22 467-540 238Z','#65d7d6','opacity=".11"')
 const stars=times(135,()=>C(-93+rnd(675),rnd(502),[.55,.75,1,1.5][rnd(4)],snow,'opacity=".'+(2+rnd(7))+'"'))+
  times(85,()=>C(-840+rnd(2200),rnd(472),.9,snow,'opacity=".54"'))
 const gleams=[[61,108,.8],[364,114,1.05],[402,261,.73],[85,310,.66],[47,383,1.12],[267,61,.86],[147,402,.61],[187,91,.46],[405,431,.5],[293,282,.6],[37,238,.44],[556,362,.92],[-12,322,.8]].map(([x,y,k])=>place('star',x,y,k)).join('')
 const sun=C(130,534,169,paint('glow'))+C(130,534,67,paint('sun'))+C(130,534,73,'none','stroke="#fffdd8" stroke-width=".7" opacity=".55"')
 const cloud=(x,y,s)=>G(P('M-107 0Q-76-3-59-4Q-54-13-26-10Q-15-21 8-18Q35-18 43-9Q54-10 58-5Q84-4 108 0Z',snow,'opacity=".32"')+P('M-46 5H72L31 7H-16Z',snow,'opacity=".34"'),'translate('+x+' '+y+') scale('+s+')')
 const clouds=cloud(10,492,.86)+cloud(211,525,.67)+cloud(442,454,1)+cloud(298,472,.45)+cloud(-195,515,1.2)+cloud(606,490,1.1)
 const distant=P('M-970 600V533L-478 461L-280 558L-129 497L-72 529L65 558L109 514L126 525L164 504L176 507L195 488L226 513L239 507L295 545L358 507L401 532L478 496L582 552L725 448L972 538L1450 508V800H-970Z','#96b9df')+
  P('M-378 522L-183 461L-88 539L3 476L76 547L109 514L124 523L164 504L176 507L195 488L224 514L239 507L290 550L358 507L398 536L478 496L574 557L691 475L738 500L920 428L1040 542L1320 442L1450 481V790H-968Z',paint('peaks'))+
  P('M73 555L109 514L96 534L105 530L102 542L126 523L154 510L145 526L157 522L141 549L182 515L195 488L186 522L194 516L192 530L212 519L222 533L239 507L236 524L244 519L261 539L251 538L284 552L358 507L337 533L349 530L334 547L381 536L359 554L439 521L478 496L457 527L484 518L460 541L486 531L505 583L70 592Z','#789acc')
 const hills=P('M-960 550Q-154 462 144 562L203 524L222 536L248 505L258 504L269 492L320 552L394 565L451 514L511 568Q837 446 1444 517V805H-960Z','#5079ae')+
  P('M130 573L205 522L222 536L247 505L257 504L269 492L260 515L251 516L231 549L241 545L215 567L203 548L197 548L192 541Z',snow)+
  P('M-162 447L-81 468L-35 501L-17 496L23 521L36 518L103 565L137 555L168 569L180 566L271 626L-80 652Z','#5784bc')+
  P('M-45 492L-20 497L23 521L36 518L107 568L70 550L48 544L34 532L38 527L24 533L18 525L0 524Z','#daeafa')+
  P('M358 566L451 514L510 566L451 537L438 545L446 528L420 550L417 545L402 560L402 551Z','#d8e9ff')+
  P('M-961 578Q-187 458 16 554Q192 617 291 568T531 533T1440 536V834H-961Z','#3d669c')
 const layers=(n,offset,style)=>times(n,i=>{
  const x=offset+18*i,w=14+rnd(24),y=553+rnd(58)+style*33
  return R(x,y,w,142,['#315785','#274575','#375786','#426293','#4d6996'][rnd(5)])+
  R(x+w-6,y,6,142,'#152e59','opacity=".3"')+R(x-1,y-2,w+2,3,'#a4c3ed')+R(x+3,y-4,6,3,'#325078')+
  times(4,()=>R(x+3+rnd(3)*5,y+6+rnd(8)*7,3+rnd(2),3,[gold,'#ffdcb0','#83a5d3','#e7c6a7'][rnd(4)]))
 })
 const skyline=R(-960,626,2402,132,'#223e72')+layers(56,-230,0)+layers(47,-171,1)


 // A floodlit observation deck and a tapering lattice with a snow-covered truss.
 const truss=(y1,y2,a,b)=>{
  const sides='M-'+a+' '+y1+'L-'+b+' '+y2+'H'+b+'L'+a+' '+y1
  return stroke('M-'+a+' '+y1+'L'+b+' '+y2+'M'+a+' '+y1+'L-'+b+' '+y2,'#fc914d',1.65)+
   stroke(sides,'#963651',4)+stroke(sides,'#ff7550',2.3)+stroke('M-'+b+' '+(y2-1.2)+'H'+b,'#ffcb6a',1.3)
 }
 const section=[ [388,420,1,3],[420,440,3,5],[440,454,5,7],[454,471,7,9],[497,515,11,12],[515,534,12,15],[534,554,15,16],[554,575,16,19],[575,599,19,25],[599,621,25,33],[621,648,33,47],[648,672,47,61] ]
 const deck=P('M-19 469H19L25 476L22 493L14 501H-14L-22 493L-25 476Z',paint('metal'))+
  R(-23,478,46,11,'#4b395c')+times(9,i=>R(i*5-21.5,479,3,7,i%3===1?'#fff7c5':gold))+
  R(-26,475,52,3,snow,'rx="1"')+R(-23,489,46,2,gold)+R(-17,497,34,2,'#ffc666')+
  R(-13,463,26,7,'#b63b4d')+R(-10,464,20,2,gold)+R(-19,468,38,3,snow,'rx="1"')
 const tower=G(stroke('M0 357V454','#b34155',2.3)+R(-1,363,2,10,snow)+C(0,356,11,paint('lampglow'))+C(0,356,2,'#ffce73')+
  R(-2,373,4,5,'#e14d55')+R(-2,382,4,6,snow)+section.map(pair=>truss(...pair)).join('')+
  R(-6,417,12,3,snow)+R(-9,438,18,3,'#f36951')+R(-10,452,20,2,snow)+deck+R(-23,557,46,20,'#a73954')+
  R(-24,558,48,14,'#2d3253')+R(-24,555,48,3,snow)+stroke('M-17 561H-13V569H-17ZM-9 561H-5V565H-9ZM-5 565V569H-9M5 561H9V569H5ZM13 561H17V569H13Z',gold,1.45)+C(0,563,1,gold)+C(0,567,1,gold)+
  R(-35,611,70,10,'#f26948')+R(-36,610,72,3,'#fff4cd')+
  P('M-66 688L-37 624L-24 613H24L37 624L66 688H47Q0 574-47 688Z',paint('metal'))+
  stroke('M-57 688Q0 556 57 688','#ffd485',2.4)+R(-44,658,88,35,'#942e50')+
  C(0,483,49,paint('lampglow'))+C(0,564,38,paint('lampglow'))+C(0,624,37,paint('glow')),'translate(326 0)')
 const chalet=(x,y,w,n,c)=>{
  const h=w*.43
  return G(R(-w/2,0,w,95,c)+R(-w/2,0,w,9,'#342d52','opacity=".39"')+
   P('M-'+(w/2+5)+' 2L-12 -'+h+'H'+(w*.31)+'L'+(w/2+5)+' 2Z','#364475')+
   R(w*.25,-h-8,7,19,c)+R(w*.25-1,-h-9,9,3,snow)+
   P('M-'+(w/2+5)+' 0L-12 -'+(h+3)+'H'+(w*.31)+'L'+(w/2+5)+' 0L5 -3L0 0Z','#cfe3fa')+
   P('M-'+(w/2+4)+' 0L-12 -'+h+'L13 0Z',c)+
   stroke('M-'+(w/2+6)+' 1L-12 -'+(h+1)+'L15 1',snow,5,'stroke-linecap="round"')+
   R(-16,-h/2,9,10,paint('light'),'rx="2"')+
   times(n,i=>{const k=-w/2+7+i*(w-10)/n;return R(k,14,9,18,paint('light'),'rx="1"')+R(k+4,14,1,18,c)+R(k,19,9,1,c)+R(k-1,32,11,2,snow)+C(k+4,22,16,paint('lampglow'))})+
   times(n*2,i=>C(4-w/2+i*(w-3)/(2*n),5+3*Math.sin(i/2),1.35,gold)),'translate('+x+' '+y+')')
 }
 const outskirts=times(12,i=>{
  const x=i<6?-810+i*128:620+(i-6)*125
  return place('tree',x,697,1.1+i%2*.52)+place('tree',x+22,691,1.18)+place('tree',x+53,698,1.65)+place('tree',x+96,697,.95)
 })
 const roofs=outskirts+times(30,i=>place('tree',-186+i*32,704,.49+random()*.45))+
  chalet(-83,613,83,4,'#895270')+chalet(29,621,73,4,'#5c537f')+chalet(102,646,90,4,'#a75054')+
  chalet(166,665,55,3,'#4b506f')+chalet(272,663,61,3,'#514867')+
  chalet(392,634,87,4,'#8f4659')+chalet(491,608,86,5,'#385381')+
  times(6,i=>place('tree',189+i*15,696,.41+random()*.33))
 const ground=P('M-970 664Q-75 637 75 679Q148 697 271 681Q407 663 508 672Q1047 694 1445 636V980H-965Z',paint('road'))+
  P('M-380 655Q-13 615 176 686L123 700L238 691L90 738L-198 790ZM240 698L361 664L685 655L771 799L405 749L291 726L393 705Z','#c2d5ee')+
  P('M-384 721Q12 635 145 688L74 684L28 699L148 707L31 741L78 750L-132 775ZM324 685Q408 645 620 668V758L393 740L332 721L437 720L492 703Z',snow)+
  times(8,i=>{const k=i%2?-9:8;return G(R(-3,-5,6,11,'#7aa6d0','rx="3" opacity=".56"'),'translate('+(213-i*7+k)+' '+(923-i*16)+') rotate(-27)')+G(R(-3,-5,6,11,'#7298c7','rx="3" opacity=".6"'),'translate('+(255+i*8+k)+' '+(928-i*16)+') rotate(21)')})
 const trees=place('tree',-75,731,2.62)+place('tree',-3,751,2.15)+place('tree',42,701,1.55)+place('tree',79,702,.76)+
  place('tree',412,681,1.1)+place('tree',476,729,2.17)+place('tree',428,726,1.49)+place('tree',507,784,2.37)+
  place('lamp',181,701,.51)+place('lamp',298,701,.5)+place('lamp',87,737,1.03)+place('lamp',390,745,1.26)+
  place('lamp',-38,762,1.6)+place('lamp',556,763,1.6)+
  P('M-770 700Q-128 642 160 732L109 735L20 725L-80 784L-963 842ZM313 729Q454 714 681 646L1410 657L1420 797L632 789L471 754L414 761L358 740L415 738Z',snow)+
  place('tree',-52,879,2.84)+place('tree',525,882,2.7)+
  times(8,i=>{const x=i<4?-706+i*166:673+(i-4)*175
   return place('tree',x,772,2.2)+place('tree',x+45,783,1.75)+place('lamp',x+91,807,1.18)})


 const suitcase=(x,y,c)=>G(stroke('M-4-25V-45H5V-25','#162e49',2.2)+
  R(-10,-30,20,28,c,'rx="4"')+R(-9,-27,3,24,snow,'rx="1" opacity=".42"')+
  R(-2,-27,2,22,'#132d4d','rx="1" opacity=".27"')+R(4,-27,2,22,'#132d4d','rx="1" opacity=".27"')+
  C(5,-21,3,snow)+C(6,-2,2,'#11284b')+C(-6,-2,2,'#11284b'),'translate('+x+' '+y+') rotate(-6)')
 const walker=(x,y,s,c,shade,hat,scarf,pack,step)=>{
  const boot=()=>R(-5,-35,10,35,'#192a4d','rx="3"')+R(-5,-12,10,7,'#805168')+R(-6,-7,13,8,'#12263e','rx="3"')+R(-6,0,13,1.4,'#d7e2ed')
  const arms=stroke('M-11-63Q-19-57-23-38M11-63Q21-52 23-38',shade,12,'stroke-linecap="round"')+C(-23,-35,4.7,'#172a43')+C(23,-35,4.7,'#172a43')
  return G(P('M-16-3Q-12-7 12-6L61 59L34 63L11 30L-9 4Z',paint('shadow'))+
   G(boot(),'translate(-8 '+(step?-3:0)+') rotate(4)')+G(boot(),'translate(8 '+(step?0:-4)+') rotate(-4)')+arms+
   P('M-19-27L-16-61Q-16-71-2-71H6Q18-70 17-55L19-26Q1-21-19-27Z',shade)+
   P('M-19-32L-17-60Q-17-71-3-71H7Q15-70 15-57L15-32Q1-26-19-32Z',c)+
   stroke('M-17-49Q0-42 15-49M-17-40Q1-33 15-40',shade,1.1,'opacity=".56"')+
   P('M-14-67Q-13-76-8-77H8Q16-73 14-61Q1-50-14-67Z',shade)+
   C(0,-79,12,'#362841')+
   (pack?R(-11,-61,22,27,pack,'rx="7"')+R(-9,-47,18,11,'#132749','rx="4" opacity=".5"')+
    R(-3,-57,6,5,gold,'rx="1"')+R(-7,-45,14,1,'#fdf3c6'):'')+
   P('M-11-70Q0-67 11-71L14-65Q0-58-13-65Z',scarf)+
   P('M-9-65Q-12-54-17-52L-14-48Q-5-53-3-65Z',scarf)+
   P('M-12-80Q-12-95 0-95Q13-94 12-79Z',hat)+R(-13,-84,26,6,hat,'rx="2"')+
   R(-12,-80,24,2,'#5c3859','opacity=".26"')+C(0,-96,4.6,hat)+
   C(-2,-98,1.65,snow,'opacity=".6"')+stroke('M-10-85L-8-89M-5-85L-4-91',snow,1.3,'opacity=".36"'),
   'translate('+x+' '+y+') scale('+s+')')
 }
 const people=suitcase(121,799,'#e9964b')+walker(150,789,.93,'#f56a46','#b94140','#fff3cc','#ffc53e','',false)+
  walker(208,801,1.06,'#23518a','#1b3664','#fbab4d','#ff624c','#718db7',true)+
  walker(269,793,.96,'#46a99d','#11606e','#f46249','#fff2d1','',false)+
  walker(327,802,1.06,'#ffb233','#d67138','#1b4677','#368989','#30507c',true)+
  suitcase(364,808,'#d44d4d')
 const edge=R(-962,779,2410,197,paint('edge'))
 const trail=stroke('M39 413Q196 335 266 344T447 296','#f5ffff',1.65,'stroke-linecap="round" stroke-dasharray="3 8" opacity=".76"')
 const plane=P('M-23-2L-29-11L-25-11L-15-4H-4L-14-24L-9-24L6-4H15Q28-4 28 0Q28 4 15 4H6L-9 24H-14L-4 4H-15L-25 10H-29L-23 2Z',snow)+
  P('M-14 24L-4 4H6L-9 24ZM-23 2L-29 10H-25L-15 4Z','#a0cfef')+P('M17-3Q24-2 24 0H20Z','#206590')
 const snowflakes=(n,near)=>times(n,i=>C(i<n*.75?rnd(624)-72:rnd(2150)-800,rnd(1110)-150,near?rnd(23)/10+1.2:rnd(16)/10+.6,snow,'opacity=".'+(near?3+rnd(5):2+rnd(6))+'"'))
 const far=snowflakes(112,false),near=snowflakes(56,true)
 return {defs,layers:{sky,stars,gleams,sun,clouds,trail,plane,distant,hills,skyline,tower,roofs,ground,trees,far,people,near,edge}}
}


function showArrival(){
 const node=document.getElementById('arrival')
 if(!node)return
 const start=performance.now(),motion=matchMedia('(prefers-reduced-motion: reduce)')
 const quiet=()=>motion.matches||tripLink.get('still')==='1'
 const text=node.querySelector('.arrival-status')
 const next=node.querySelector('.arrival-go')
 const content=Array.from(document.querySelectorAll('body > header, body > main, body > nav'))
 let ready=false,closed=false,auto,slow,safety
 function finish(instant=false){
  if(closed)return
  closed=true
  clearTimeout(slow);clearTimeout(auto);clearTimeout(safety)
  motion.removeEventListener?.('change',update)
  document.removeEventListener('keydown',key)
  window.removeEventListener('pagehide',hide)
  document.documentElement.classList.remove('arriving')
  for(const el of content)el.inert=false
  if(instant||quiet()){node.remove();return}
  node.setAttribute('aria-hidden','true')
  node.inert=true
  node.classList.add('leaving')
  setTimeout(()=>node.remove(),325)
 }
 function update(){
  node.classList.toggle('calm',quiet())
  if(quiet()&&ready)finish(true)
 }
 function key(e){
  if(ready&&['Escape','Enter',' '].includes(e.key)){e.preventDefault();finish(true)}
 }
 function hide(){finish(true)}
 safety=setTimeout(hide,31500)
 update()
 if(!quiet()){
  document.addEventListener('keydown',key)
  motion.addEventListener?.('change',update)
 }
 window.addEventListener('pagehide',hide)
 const {defs,layers}=arrivalLandscape()
 const clip='<clipPath id="aw-flight"><rect class="aw-reveal" x="-25" y="298" width="370" height="160"/></clipPath>'
 const scene=Object.entries(layers).map(([k,v])=>'<g class="aw-'+k+'"'+(k==='trail'?' clip-path="url(#aw-flight)"':'')+'>'+v+'</g>').join('')
 node.querySelector('.arrival-art').innerHTML='<svg viewBox="-960 0 2400 960" preserveAspectRatio="xMidYMid slice" focusable="false" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><defs>'+defs+clip+'</defs>'+scene+'</svg>'
 document.documentElement.classList.add('arriving')
 for(const el of content)el.inert=true
 node.hidden=false
 next.addEventListener('click',()=>{if(ready)finish()})
 slow=setTimeout(()=>{text.textContent='가족 일정을 불러오고 있어요'},3500)
 node.addEventListener('trip-ready',event=>{
  if(closed||ready)return
  ready=true
  clearTimeout(slow)
  if(quiet()||event.detail.failed){finish(true);return}
  next.disabled=false
  node.classList.add('ready')
  text.textContent='여행을 시작해요'
  auto=setTimeout(()=>finish(),Math.max(0,1450-(performance.now()-start)))
 },{once:true})
}
showArrival()
