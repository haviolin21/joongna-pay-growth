'use strict'
const $ = id => document.getElementById(id)
const all = selector => [...document.querySelectorAll(selector)]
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

}
all('[data-source]').forEach(el=>el.onclick=()=>scope(el.dataset.source))
scope(location.hash==='#probe'?'both':'app')
document.querySelector('.pay-summary a[href="#probe"]').addEventListener('click',()=>scope('both'))
window.addEventListener('hashchange',()=>{if(location.hash==='#probe')scope('both')})

let mode=0,step=0
const stages=[
  ['구매자가 필름 카메라를 발견했습니다','카페 상품에 앱으로 구매 문의를 보내 보세요.','채팅 보내기'],
  ['카페 판매글에 자동 댓글이 달렸습니다','댓글의 링크를 따라 판매자가 앱으로 이동합니다.','앱으로 이동'],
  ['판매자가 앱을 열었습니다','카페 판매글과 앱 계정을 연결합니다.','계정 연동하기'],
  ['판매자가 채팅을 확인했습니다','연동을 마친 판매자가 구매자에게 답장을 보냅니다.','답장 보내기'],
  ['두 사람이 거래에 합의했습니다','구매자가 페이로 결제하는 상황입니다.','모의 결제하기'],
  ['결제가 완료됐습니다','구매자가 앱에서 보낸 채팅을 판매자가 카페 댓글로 확인해 거래가 이어졌습니다.','개선 전부터 다시 보기']
]
function render(){
  const stuck=!mode&&step===1
  const [title,hint,cta]=stuck?['앱 채팅에서 거래가 끊겼습니다','판매자는 문의가 온 사실을 몰라 답장하지 못했습니다. 같은 문의에 자동 댓글을 적용해 보세요.','자동 댓글 적용하기']:stages[step]
  $('mode-label').textContent=mode?'자동 댓글 적용':'댓글 없음'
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
  if(step===5)for(const id of ['buyer','seller'])$(id).innerHTML+='<strong>모의 결제 완료</strong>'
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

const deck=[
 ['background','중고나라페이 · 2023년','목표는 연간 결제액을 두 배로 늘리는 것이었습니다','저는 3인 팀에서 첫 결제 대시보드를 만들었습니다. 상품을 찾고 채팅을 거쳐 결제하기까지 어디서 거래가 끊기는지 살폈습니다.','목표 2배 · 실적 2.4배','전년 대비 페이 팀 전체의 연간 결제액'],
 ['dashboard','첫 결제 대시보드','구매자가 문의한 뒤 어디서 거래가 끊겼을까요?','일별·월별 결제액과 구매 단계를 함께 살폈습니다. 구매자가 채팅을 보냈는데도 거래가 이어지지 않는 상품이 있어 조회 범위를 넓혔습니다.','홈 · 검색 · 상품 조회 · 채팅 · 결제','판매자가 구매 문의를 확인할 수 있었는지 상품 등록 경로별로 비교했습니다.'],
 ['story','분석 범위','크롤링 상품은 앱 채팅에서 거래가 끊겼습니다','앱에 직접 등록한 상품만 봤을 때는 문제가 드러나지 않았습니다. 카페 상품까지 조회하니 양방향 연동 상품은 거래가 가능했고, 크롤링 상품만 판매자가 채팅을 볼 수 없었습니다.','자동 댓글 도입 전 앱 거래 0건','카페에서 앱으로 크롤링한 상품에 구매자가 앱 채팅을 보낸 경로입니다.'],
 ['demo','거래 연결','카페 댓글로 앱 채팅을 알렸습니다','제가 카페 원문에 앱 채팅을 알리는 자동 댓글을 제안해 개발팀과 적용했습니다. 판매자는 링크로 계정을 연동한 뒤 답장할 수 있었습니다.','3,800만 원에서 8억 4,000만 원으로','자동 댓글 도입 후 이 경로로 연동한 회원의 월 결제액 · 2023년 4월과 12월 비교'],
 ['demo','성과 집계','댓글로 유입된 회원을 별도로 추적했습니다','자동 댓글을 통해 앱으로 이동해 계정을 연동한 회원을 따로 구분했습니다. 각 회원의 연동 이후 결제액을 월별로 합산했습니다.','4월 대비 12월 약 22.1배','유입 인원 변화까지 반영된 집단의 결제액입니다.'],
 ['members','핵심 회원','거래가 잦은 회원의 요청을 혜택으로 옮겼습니다','자동 댓글 적용 후에는 매월 거래 횟수와 금액으로 핵심 회원을 선별했습니다. CS팀과 반복 문의를 검토해 일 단위 정산과 우선 응대, 페이백을 운영했습니다.','판매자와 구매자 각각 약 150명','관리 첫 3개월간 핵심 회원과 그 외 회원의 결제액 추이를 비교했습니다.'],
 ['event','월간 행사 · 중요일','페이백에서 결제 수수료 할인으로 바꿨습니다','이후 ‘중요일’을 운영하며 행사 비용과 월 전체 실적을 비교해 종일 할인과 푸시 대상을 제안했습니다. 동료와 준비한 운영안은 팀장이 승인했고 수수료율은 회사가 정했습니다.','평균 거래량 약 14% · 평균 거래액 약 40% 증가','9월 페이백 대비 10월 할인 행사 · 2023년 11월 중고나라 보도자료'],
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
  $('jump').textContent=anchor==='demo'?'거래 체험':anchor==='dashboard'?'구매 흐름 보기':'본문 보기'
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
