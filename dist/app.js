'use strict'
const $ = id => document.getElementById(id)
const all = selector => [...document.querySelectorAll(selector)]
const money = n => n.toLocaleString('ko-KR')+'원'
const pressed = (selector, key, value) => all(selector).forEach(el=>el.setAttribute('aria-pressed',el.dataset[key]===value))

document.addEventListener('click',e=>{if(!e.target.closest('#projects summary')) $('projects').open=false})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('projects').open){$('projects').open=false;$('projects').querySelector('summary').focus()}
})
const nav=all('nav a').map(link=>({link,section:document.querySelector(link.hash)}))
function scrollProgress(){
  const total=Math.max(1,document.documentElement.scrollHeight-innerHeight)
  $('read').style.transform='scaleX('+Math.min(1,scrollY/total)+')'
  const current=scrollY>=total-3?nav.at(-1):nav.filter(item=>item.section.getBoundingClientRect().top<innerHeight*.36).pop()
  nav.forEach(item=>item===current?item.link.setAttribute('aria-current','location'):item.link.removeAttribute('aria-current'))
}
window.addEventListener('scroll',scrollProgress,{passive:true})
window.addEventListener('resize',scrollProgress)

// Linked listings share a single route regardless of where the seller posted.
const comparisonTitle=$('probeTitle').textContent
const comparisonNote=$('probeNote').textContent
function scope(source){
  pressed('[data-source]','source',source)
  const both=source==='both'
  $('linkedRow').hidden=$('crawlRow').hidden=!both
  $('flowBars').setAttribute('aria-label',both?'자동 댓글 도입 전 세 가지 상품 경로 비교':'앱 직접 등록 상품의 거래 흐름')
  $('probeTitle').textContent=both?comparisonTitle:'앱에 직접 올린 상품은 거래까지 이어졌습니다'
  $('probeNote').textContent=both?comparisonNote:'이 범위에서는 판매자가 채팅을 보고 답장할 수 있었습니다. ‘2. 카페 상품 포함’을 눌러 놓친 경로가 있는지 확인해 보세요.'
  $('query').textContent=[
    'SELECT listing_type,',
    '       COUNT(*) AS chats,',
    '       COUNT(first_reply_at) AS replies,',
    '       COUNT(app_trade_id) AS app_trades',
    'FROM sample_chats_before_auto_comment',
    both?"WHERE listing_type IN ('app', 'linked', 'crawled')":"WHERE listing_type = 'app'",
    'GROUP BY listing_type;'].join('\n')
}
all('[data-source]').forEach(el=>el.onclick=()=>scope(el.dataset.source))
scope(location.hash==='#probe'?'both':'app')
document.querySelector('.pay-summary a[href="#probe"]').addEventListener('click',()=>scope('both'))
window.addEventListener('hashchange',()=>{if(location.hash==='#probe')scope('both')})

let mode=0,step=0
const stages=[
  ['구매자가 앱에서 카메라를 발견했습니다','카페에서 크롤링한 상품입니다. 아직 계정을 연동하지 않은 판매자에게 앱 채팅을 보내 보세요.','채팅 보내기'],
  ['카페 판매글에 자동 댓글이 달렸습니다','댓글의 링크를 따라 판매자가 앱으로 이동합니다.','앱으로 이동'],
  ['판매자가 앱을 열었습니다','카페 판매글과 앱 계정을 연결합니다.','계정 연동하기'],
  ['판매자가 채팅을 확인했습니다','연동을 마친 판매자가 구매자에게 답장을 보냅니다.','답장 보내기'],
  ['두 사람이 거래에 합의했습니다','구매자가 페이로 결제하는 상황입니다.','모의 결제하기'],
  ['결제가 완료됐습니다','구매자가 앱에서 보낸 채팅을 판매자가 카페 댓글로 확인해 거래가 이어졌습니다.','기존 방식 보기']
]
function render(){
  const stuck=!mode&&step===1
  const [title,hint,cta]=stuck?['앱 채팅에서 거래가 끊겼습니다','판매자는 문의가 온 사실을 몰라 답장하지 못했습니다. 같은 문의에 자동 댓글을 적용해 보세요.','자동 댓글 적용하기']:stages[step]
  $('task').textContent=title
  $('hint').textContent=hint
  $('advance').textContent=cta
  const question='카메라 구매할 수 있을까요?',reply='네, 거래 가능해요!'
  const msg=(str,own=false)=>'<div class="msg'+(own?' mine':'')+'">'+str+'</div>'
  $('buyer').innerHTML=step?msg(question,true)+(step>=4?msg(reply):step===3?'읽음':stuck?'답장 없음 · 거래 중단':'답장 대기 중'):'아직 문의를 보내지 않았습니다.'
  $('where').textContent=step<2?'중고나라 카페':'중고나라 앱'
  $('seller').innerHTML=stuck?'카페 원문에는 앱 채팅 알림이 없어 문의를 확인하지 못했습니다.':
    step===0?'카페 원문에 새 댓글이 없습니다.':
    step===1?'<div class="msg alert">중고나라 앱에서 구매자가 채팅을 걸었어요.<br><button id="move">앱으로 이동하기</button></div>':
    step===2?'<div class="msg alert">채팅을 보려면 카페와 앱을 연동해 주세요.</div>':msg(question)+(step>=4?msg(reply,true):'')
  if($('move'))$('move').onclick=()=>{$('advance').click();$('advance').focus({preventScroll:true})}
  $('sale').textContent=step===5?'판매 완료':'판매 중'
  if(step===5)for(const id of ['buyer','seller'])$(id).innerHTML+='<strong>120,000원 결제 완료</strong>'
  $('halt').hidden=!stuck
  all('#funnel li:not(#halt)').forEach((el,i)=>{
    el.hidden=stuck&&i>1
    el.classList.toggle('active',i<=step)
    if(i===step)el.setAttribute('aria-current','step')
    else el.removeAttribute('aria-current')
  })
  pressed('[data-mode]','mode',String(mode))
}
function restart(m){mode=m;step=0;render()}
all('[data-mode]').forEach(b=>b.onclick=()=>restart(+b.dataset.mode))
$('reset').onclick=()=>restart(mode)
$('advance').onclick=()=>{if(step===5)return restart(0);if(!mode&&step)mode=1;else step++;render()}
render()

// Synthetic records. Each entry holds last month, this month and five secondary signals.
const profiles={
 sell:[
  ['필름상점',[23,440],[24,460],33,72,51,3,0],
  ['모노룸',[14,220],[8,250],11,24,22,0,0],
  ['렌즈마켓',[4,170],[14,340],19,48,30,2,0],
  ['서가',[21,268],[22,292],27,38,25,1,0],
  ['오후공방',[7,125],[6,120],12,24,16,1,0],
  ['금빛마켓',[18,395],[21,410],42,51,39,4,2]
 ],
 buy:[
  ['여름',[18,320],[17,270],1,42,36,4,0],
  ['바다',[12,220],[19,370],3,37,42,3,0],
  ['구름',[6,120],[7,530],0,8,7,0,0],
  ['모래',[26,319],[24,285],3,55,44,2,0],
  ['한강',[9,115],[13,340],5,23,26,2,1],
  ['산책',[3,97],[11,213],1,16,24,3,0]
 ]
}
let group='sell',profile=0
function inspectMember(i){
  profile=i
  const [name,[past,prev],[count,amount],listed,chats,visits,events,flags]=profiles[group][i]
  pressed('[data-profile]','profile',String(i))
  $('memberNote').innerHTML='<b>'+name+'</b> · 전월 '+past+'회 / '+prev+'만 원, 이번 달 '+count+'회 / '+amount+'만 원<br>상품 등록 '+listed+'건 · 채팅 '+chats+'건 · 앱 접속 '+visits+'회 · 행사 참여 '+events+'회 · 어뷰징 적발 '+flags+'회'
}
function evaluateMembers(){
  pressed('[data-group]','group',group)
  const minCount=+$('count').value,minAmount=+$('amount').value
  $('countOut').textContent=minCount+'회'
  $('amountOut').textContent=minAmount+'만 원'
  const qualifies=([n,total])=>n>=minCount&&total>=minAmount
  let allAmount=0,chosen=0
  const totals={'유지':0,'신규':0,'제외':0,'검토':0,'미선정':0}
  $('roster').innerHTML='<div><span>회원</span><span>거래</span><span>금액</span><span>이번 달</span></div>'+profiles[group].map(([name,prev,current,,,,,flags],i)=>{
    const [n,amount]=current
    const state=flags?'검토':qualifies(current)?qualifies(prev)?'유지':'신규':qualifies(prev)?'제외':'미선정'
    totals[state]++
    allAmount+=amount
    if(['유지','신규'].includes(state))chosen+=amount
    return '<button data-profile="'+i+'"><b>'+name+'</b><span>'+n+'회</span><span>'+amount+'만 원</span><span>'+state+'</span></button>'
  }).join('')
  $('vipStats').innerHTML='<b>선정 '+(totals.유지+totals.신규)+'명 / 6명 · 결제액 비중 '+Math.round(chosen/allAmount*100)+'%</b><span>유지 '+totals.유지+' · 신규 '+totals.신규+' · 제외 '+totals.제외+' · 별도 검토 '+totals.검토+' · 미선정 '+totals.미선정+'</span>'
  all('[data-profile]').forEach(b=>b.onclick=()=>inspectMember(+b.dataset.profile))
  inspectMember(profile)
}
all('[data-group]').forEach(b=>b.onclick=()=>{group=b.dataset.group;profile=0;evaluateMembers()})
$('count').oninput=$('amount').oninput=evaluateMembers
$('vipReset').onclick=()=>{for(const key of ['count','amount'])$(key).value=$(key).defaultValue;profile=0;evaluateMembers()}
evaluateMembers()

const notices={
  repeat:['이번 중요일에도 수수료 혜택을 받으세요','지난번 참여하셨던 중요일이 돌아왔어요. 이번 달 혜택을 확인해 보세요.'],
  search:['찾아보신 카메라, 안전거래로 구매해 보세요','필름 카메라를 살펴보셨나요? 중요일에는 안전결제 수수료 부담이 줄어요.'],
  first:['중요일 혜택을 처음 만나시나요?','이번 달에는 결제할 때 바로 수수료 할인을 받을 수 있어요.']
}
function showNotice(key){
  pressed('[data-push]','push',key)
  $('pushTitle').textContent=notices[key][0]
  $('pushText').textContent=notices[key][1]
}
all('[data-push]').forEach(b=>b.onclick=()=>showNotice(b.dataset.push))
showNotice('repeat')

// Use named fields so reset values and units cannot be confused with slider steps.
const controls=[
  {id:'base',label:'할인 대상 구간의 평시 결제액',min:100,max:10000,step:100,initial:1000,unit:'만 원'},
  {id:'old',label:'평시 수수료율',min:1.5,max:5,step:0.1,initial:3.5},
  {id:'promo',label:'행사 수수료율',min:0,max:5,step:0.1,initial:1},
  {id:'lift',label:'행사 기간 결제액 증가율',min:0,max:600,step:5,initial:50},
  {id:'shift',label:'증가분 중 결제 시점만 바뀐 비율',min:0,max:100,step:5,initial:0},
  {id:'pg',label:'결제대행 비용률 가정',min:0,max:3,step:0.1,initial:0.5}
]
$('ranges').innerHTML=controls.map(({id,label,min,max,step,initial})=>
  '<label for="'+id+'">'+label+'<output id="'+id+'Out" for="'+id+'"></output></label><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+initial+'">').join('')
function compare({base,old,promo,lift,shift,pg}){
  const normal=base*10000,increase=normal*lift/100,volume=normal+increase
  const moved=increase*shift/100,newVol=increase-moved
  const discount=volume*(old-promo)/100
  const before=normal*(old-pg)/100,after=volume*(promo-pg)/100
  const delta=after-before,monthDelta=delta-moved*(old-pg)/100
  return {volume,moved,newVol,discount,before,after,delta,monthDelta,saving:1000*(old-promo)}
}
function calc(){
  $('promo').max=$('old').value
  const inputs={}
  for(const {id,unit='%'} of controls){
    const v=inputs[id]=+$(id).value
    $(id+'Out').textContent=v.toLocaleString('ko-KR')+unit
    $(id).setAttribute('aria-valuetext',$(id+'Out').textContent)
  }
  const values=compare(inputs)
  for(const [key,value] of Object.entries(values))$(key).textContent=money(Math.round(value)||0)
  const {old,promo,pg}=inputs
  $('customer').textContent=money(Math.round(old*1000))+' → '+money(Math.round(promo*1000))
  pressed('[data-rate]','rate',String(promo))
  const extra=values.newVol
  const change=Math.round(values.monthDelta)
  const result=extra?'월 결제액이 '+money(extra)+' 늘고, ':'같은 달의 결제액은 그대로이고, '
  $('interpret').textContent=result+(change?'월 수입은 '+money(Math.abs(change))+(change>0?' 늘어납니다.':' 줄어듭니다.'):'월 수입도 그대로입니다.')+(promo<=pg?' 이 조건에서는 행사 수수료가 결제대행 비용보다 작거나 같습니다.':'')
}
const blocks=[['0~6시',100],['6~12시',200],['12~18시',300],['18~24시',400]]
function applyHours(hours){
  const active=hours==='all'?blocks:blocks.slice(0,1)
  const base=active.reduce((sum,block)=>sum+block[1],0)
  $('times').innerHTML=blocks.map(block=>'<div class="'+(active.includes(block)?'discounted':'')+'"><span>'+block[0]+'</span><i style="height:'+block[1]/6+'px"></i><b>'+block[1]+'만 원</b></div>').join('')
  $('periodNotice').textContent=(hours==='all'?'종일 할인':'0~6시만 할인')+' 예시입니다. 선택한 시간대의 평시 결제액 '+money(base*10000)+'을 아래 계산에 적용했습니다.'
  $('base').value=base
  pressed('[data-hours]','hours',hours)
  calc()
}
all('[data-hours]').forEach(b=>b.onclick=()=>applyHours(b.dataset.hours))
$('ranges').oninput=e=>{
  if(e.target.id==='base'){
    pressed('[data-hours]','hours','custom')
    all('#times>div').forEach(el=>el.classList.remove('discounted'))
    $('periodNotice').textContent='직접 설정한 결제액으로 계산 중입니다. 시간대를 고르면 해당 구간의 예시 금액이 다시 적용됩니다.'
  }
  calc()
}
all('[data-rate]').forEach(b=>b.onclick=()=>{$('promo').value=b.dataset.rate;calc()})
$('defaults').onclick=()=>{$('promo').max=5;for(const {id,initial} of controls)$(id).value=initial;applyHours('all')}
applyHours('all')

const deck=[
 ['background','중고나라페이 · 2023년','목표는 연간 결제액을 두 배로 늘리는 것이었습니다','저는 3인 팀에서 첫 결제 대시보드를 만들었습니다. 상품을 찾고 채팅을 거쳐 결제하기까지 어디서 거래가 끊기는지 살폈습니다.','목표 2배 · 실적 2.4배','전년 대비 페이 팀 전체의 연간 결제액'],
 ['dashboard','본인 기여와 협업','매주 거래 흐름을 보고 매월 운영안을 제안했습니다','제가 데이터를 분석해 개선안을 제안했습니다. 개발팀과 자동 댓글을 적용하고, CS팀과 반복 문의를 분석했습니다. 동료와 준비한 행사안은 팀장이 승인했습니다.','홈 · 검색 · 상품 조회 · 채팅 · 결제','대시보드에서 함께 살펴본 다섯 단계입니다.'],
 ['story','분석 범위','크롤링 상품은 앱 채팅에서 거래가 끊겼습니다','앱에 직접 등록한 상품만 봤을 때는 문제가 드러나지 않았습니다. 카페 상품까지 조회하니 양방향 연동 상품은 거래가 가능했고, 크롤링 상품만 판매자가 채팅을 볼 수 없었습니다.','자동 댓글 도입 전 앱 거래 0건','카페에서 앱으로 크롤링한 상품에 구매자가 앱 채팅을 보낸 경로입니다.'],
 ['demo','거래 연결','카페 댓글로 앱 채팅을 알렸습니다','제가 카페 원문에 앱 채팅을 알리는 자동 댓글을 제안해 개발팀과 적용했습니다. 판매자는 링크로 계정을 연동한 뒤 답장할 수 있었습니다.','3,800만 원에서 8억 4,000만 원으로','자동 댓글 도입 후 이 경로로 연동한 회원의 월 결제액 · 2023년 4월과 12월 비교'],
 ['demo','성과 집계','댓글로 유입된 회원을 별도로 추적했습니다','자동 댓글을 통해 앱으로 이동해 계정을 연동한 회원을 따로 구분했습니다. 각 회원의 연동 이후 결제액을 월별로 합산했습니다.','4월 대비 12월 약 22.1배','유입 인원 변화까지 반영된 집단의 결제액입니다.'],
 ['members','핵심 회원','거래가 잦은 회원의 요청을 혜택으로 옮겼습니다','제가 매월 거래 횟수와 금액으로 핵심 회원을 선별했습니다. CS팀과 반복 문의를 검토해 일 단위 정산과 우선 응대, 페이백을 운영했습니다.','판매자와 구매자 각각 약 150명','관리 첫 3개월간 핵심 회원과 그 외 회원의 결제액 추이를 비교했습니다.'],
 ['event','월간 행사 · 중요일','페이백에서 결제 수수료 할인으로 바꿨습니다','저는 행사 비용과 월 전체 실적을 비교해 종일 할인과 푸시 대상을 제안했습니다. 수수료율은 회사가 정했습니다.','평균 거래량 약 14% · 평균 거래액 약 40% 증가','9월 페이백 대비 10월 할인 행사 · 2023년 11월 중고나라 보도자료'],
 ['result','팀 성과와 회고','12월에 일·월 결제액 모두 연중 최고를 기록했습니다','연간 목표였던 전년의 2배를 넘어섰습니다. 다시 운영한다면 행사에서 처음 페이를 쓴 회원이 30일 안에 정상 수수료로 재결제하는지 확인하겠습니다.','전년 대비 연간 결제액 2.4배','거래 연결, 핵심 회원 관리, 월간 행사에 함께 힘쓴 팀의 결과입니다.']
]
const slides=$('slides')
let deckOrder=[],index=0,quick=false,running=false,elapsed=0,clock=0,frame=0
const slideTime=10000
function progress(){
  $('elapsed').value=100*(index+(quick?Math.min(1,elapsed/slideTime):1))/deckOrder.length
}
function pause(){
  running=false;cancelAnimationFrame(frame);$('pause').textContent='계속 재생'
}
function showPage(){
  const [anchor,name,title,copy,fact,note]=deck[deckOrder[index]]
  $('counter').textContent=(quick?'60초 요약':'발표 모드')+'  ·  '+(index+1)+' / '+deckOrder.length
  $('topic').textContent=name
  $('headline').textContent=title
  $('explain').textContent=copy
  $('fact').innerHTML='<b>'+fact+'</b><span>'+note+'</span>'
  $('jump').href='#'+anchor
  $('jump').textContent=anchor==='demo'?'거래 체험':anchor==='dashboard'?'대시보드 보기':'본문 보기'
  $('prev').disabled=index===0
  $('forward').textContent=index===deckOrder.length-1?'완료':'다음'
  $('slideBody').hidden=false;$('toc').hidden=true;$('list').setAttribute('aria-expanded','false')
  $('slideBody').scrollTop=0
  progress()
}
function tick(t){
  if(!running)return
  elapsed+=Math.max(0,t-clock);clock=t
  if(elapsed>=slideTime){
    if(index===deckOrder.length-1){progress();pause();slides.close();return}
    elapsed-=slideTime;index++;showPage()
  }
  progress();frame=requestAnimationFrame(tick)
}
function play(){
  if(!quick||running)return
  running=true;$('pause').textContent='일시정지';clock=performance.now();frame=requestAnimationFrame(tick)
}
function jump(n){
  if(n<0)return
  pause()
  if(n>=deckOrder.length){slides.close();return}
  index=n;elapsed=0;showPage()
}
function openDeck(isQuick){
  pause();quick=isQuick;index=elapsed=0
  deckOrder=quick?[0,2,3,5,6,7]:deck.map((_,i)=>i)
  $('pause').hidden=!quick;$('full').hidden=quick
  $('toc').replaceChildren()
  for(const [i,idx] of deckOrder.entries()){
    const b=document.createElement('button')
    b.textContent=(i+1)+'. '+deck[idx][2];b.onclick=()=>{jump(i);$('list').focus()}
    $('toc').appendChild(b)
  }
  showPage();slides.showModal();if(quick)play()
}
$('present').onclick=()=>openDeck(false)
$('brief').onclick=()=>openDeck(true)
$('list').onclick=()=>{
  pause()
  if(!$('toc').hidden){showPage();return}
  $('toc').hidden=false;$('slideBody').hidden=true;$('list').setAttribute('aria-expanded','true')
  all('#toc button').forEach((b,i)=>b.setAttribute('aria-current',String(i===index)))
  $('toc').children[index].focus()
}
$('forward').onclick=()=>jump(index+1)
$('prev').onclick=()=>jump(index-1)
$('pause').onclick=()=>{if(!$('toc').hidden)showPage();running?pause():play()}
$('close').onclick=()=>slides.close()
$('full').onclick=()=>{
  const full=slides.classList.toggle('expanded')
  $('full').textContent=full?'화면 축소':'전체 화면'
}
$('jump').onclick=()=>slides.close()
slides.onclose=()=>{pause();slides.classList.remove('expanded');$('full').textContent='전체 화면'}
slides.onkeydown=e=>{
  if(e.key==='Escape'&&!$('toc').hidden){e.preventDefault();showPage();$('list').focus();return}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(index+(e.key==='ArrowRight'?1:-1))}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&slides.open)pause()})
scrollProgress()

// Keep the section list accessible on small screens, including in landscape.
;(() => {
  const menu = document.getElementById('menu')
  const chapters = document.getElementById('chapters')
  const toggle = open => {
    chapters.classList.toggle('open',open)
    menu.setAttribute('aria-expanded',String(open))
    menu.textContent = open ? '닫기' : '목차'
  }
  menu.addEventListener('click',()=>toggle(!chapters.classList.contains('open')))
  document.addEventListener('click',event=>{
    if(chapters.classList.contains('open') && !menu.contains(event.target)) toggle(false)
  })
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && chapters.classList.contains('open')){
      toggle(false)
      menu.focus()
    }
  })
})()

;(() => {
  const chapters = document.getElementById('chapters')
  const control = document.getElementById('menu')
  control.addEventListener('click',()=>{
    if(chapters.classList.contains('open')) chapters.querySelector('a').focus({preventScroll:true})
  })
  document.addEventListener('focusin',e=>{
    if(!e.target.closest('#projects')) document.getElementById('projects').open=false
    if(e.target!==control && !chapters.contains(e.target) && chapters.classList.contains('open')){
      chapters.classList.remove('open')
      control.setAttribute('aria-expanded','false')
      control.textContent='목차'
    }
  })
})()

// Keep shared links aligned while web fonts and interactive panels settle.
document.addEventListener('toggle',scrollProgress,true)

// Shared links may point to a closed section, a nested control or a heading.
;(() => {
  function reveal(hash) {
    if (!hash || hash === '#') return
    let node
    try { node = document.getElementById(decodeURIComponent(hash.slice(1))) } catch { return }
    if (!node?.closest('main')) return
    if (['dashboard', 'dashboard-events', 'dashboard-funnel'].includes(node.id)) {
      document.getElementById('dashboard-data').open = true
    }
    for (let parent = node; parent; parent = parent.parentElement) {
      if (parent.matches('details')) parent.open = true
    }
  }
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return
    const link = event.target.closest('a[href^="#"]')
    if (link) reveal(link.hash)
  })
  window.addEventListener('hashchange', () => reveal(location.hash))
  reveal(location.hash)
})()
if (location.hash && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
  const target = document.getElementById(location.hash.slice(1))
  if (target) {
    const pending = new AbortController()
    const root = document.documentElement
    root.classList.add('opening-anchor')
    function align() {
      if (!pending.signal.aborted) target.scrollIntoView({block:'start',behavior:'instant'})
    }
    const layout = new ResizeObserver(align)
    function finish() {
      pending.abort()
      layout.disconnect()
      root.classList.remove('opening-anchor')
    }
    for (const event of ['pointerdown','wheel','keydown','touchstart','hashchange']) {
      window.addEventListener(event,finish,{once:true,passive:true,signal:pending.signal})
    }
    layout.observe(document.body)
    window.addEventListener('load',async () => {
      await document.fonts.ready
      requestAnimationFrame(align)
      setTimeout(() => { align(); finish() },350)
    },{once:true,signal:pending.signal})
  }
}
