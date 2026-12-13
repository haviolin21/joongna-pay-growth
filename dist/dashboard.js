'use strict'

// The first two views use synthetic records only. The event comparison is static
// and explicitly credits the published percentages instead of mixing datasets.
;(() => {
  const board = document.getElementById('dashboard')
  if (!board) return
  const el = id => document.getElementById(id)
  const find = selector => Array.from(board.querySelectorAll(selector))
  const fmt = n => n.toLocaleString('ko-KR')
  const percent = (n, total) => (100 * n / total).toFixed(1) + '%'
  const fields = {
    category: ['디지털기기', '패션·잡화', '생활·가전', '취미·스포츠', '기타'],
    gender: ['남성', '여성', '미입력'],
    age: ['20대 이하', '30대', '40대', '50대 이상', '미입력'],
    link: ['앱 직접 신청', '자동 댓글', '기타 연동', '미연동'],
    member: ['핵심 회원', '그 외 회원'],
    amount: ['5만 원 미만', '5만~10만 원', '10만~30만 원', '30만 원 이상']
  }
  const names = Object.keys(fields)
  const stages = ['홈', '검색', '상품 조회', '채팅', '결제']
  const series = month => ({
    month, count: 0, value: 0, visits: stages.map(() => 0),
    slices: Object.fromEntries(names.map(key => [key, fields[key].map(() => 0)]))
  })

  // Aggregate the same example payments for every dimension and date range.
  // All amounts are in KRW 10,000 units. No identifiers or customer data.
  let seed = 97
  const sample = limit => {
    seed = Math.imul(1664525, seed) + 1013904223 >>> 0
    return Math.floor(seed / 4294967296 * limit)
  }
  const calendar = [31, 28, 31, 30, 31, 30].map((length, index) => {
    const month = series(index + 1)
    month.days = []
    for (let day = 1; day <= length; day++) {
      const row = series(month.month)
      row.day = day
      row.count = [49, 62, 74, 66, 81, 100][index] + sample(30)
      for (let i = 0; i < row.count; i++) {
        const category = sample(5)
        const value = 1 + sample([45, 17, 24, 19, 10][category])
        const positions = [
          category,
          sample(100) < 5 ? 2 : sample(2),
          [0,0,0,1,1,1,1,2,2,3,4][sample(11)],
          [0,0,0,1,1,2,3,3,3,3][sample(10)],
          sample(100) < 26 ? 0 : 1,
          value < 5 ? 0 : value < 10 ? 1 : value < 30 ? 2 : 3
        ]
        row.value += value
        names.forEach((key, j) => { row.slices[key][positions[j]] += value })
      }
      // Only some purchases follow this specific five-step search journey.
      row.visits[4] = Math.floor(row.count * (55 + sample(16)) / 100)
      for (let i = 3; i >= 0; i--) {
        row.visits[i] = Math.round(row.visits[i+1] * ([1.6,1.2,2.6,3.1][i] + sample(35)/100))
      }
      month.days.push(row)
      month.count += row.count
      month.value += row.value
      names.forEach(key => row.slices[key].forEach((val, i) => { month.slices[key][i] += val }))
      row.visits.forEach((val, i) => { month.visits[i] += val })
    }
    return month
  })

  let cycle = 'month', monthIndex = calendar.length - 1
  let dayIndex = calendar[monthIndex].days.length - 1
  let start = 0, view = 'payments'
  const rows = () => cycle === 'month' ? calendar : calendar[monthIndex].days
  const index = () => cycle === 'month' ? monthIndex : dayIndex
  const label = row => row.month + '월' + (row.day ? ' ' + row.day + '일' : '')
  const short = row => row.day ? row.day + '일' : label(row)
  const setButtons = (key, value) => {
    find('[data-' + key + ']').forEach(b => b.setAttribute('aria-pressed', String(b.dataset[key] === value)))
  }
  el('dbMonth').replaceChildren(...calendar.map((row, i) => new Option(label(row), i)))
  function datesInMonth() {
    const days = calendar[monthIndex].days
    dayIndex = Math.min(dayIndex, days.length - 1)
    el('dbDay').replaceChildren(...days.map((row, i) => new Option(short(row), i)))
  }
  function updateChoices() {
    // Show a seven-day comparison around the selected date, within the same month.
    start = cycle === 'month' ? 0 : Math.max(0, Math.min(dayIndex - 3, rows().length - 7))
    const items = rows().slice(start, start + 7)
    const peak = Math.max(...items.map(row => row.value))
    const bars = items.map((row, i) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-label', label(row) + ' 결제액 ' + fmt(row.value) + '만 원')
      button.style.setProperty('--height', row.value / peak * 100 + '%')
      button.innerHTML = '<span>' + fmt(row.value) + '</span><i></i><b>' + short(row) + '</b>'
      button.addEventListener('click', () => selectDate(start + i))
      return button
    })
    el('dbPlot').replaceChildren(...bars)
  }
  function selectDate(i) {
    if (cycle === 'month') {
      monthIndex = i
      datesInMonth()
    } else {
      dayIndex = i
      if (i < start || i >= start + 7) updateChoices()
    }
    draw()
  }
  function breakdown(row) {
    const key = el('dbDimension').value
    const values = row.slices[key]
    el('dbSummary').textContent = short(row) + ' 결제액 비중'
    const ranks = fields[key].map((name, i) => {
      const item = document.createElement('li')
      item.innerHTML = '<span>' + name + '</span><i aria-hidden="true" style="--share:' +
        (100 * values[i] / row.value) + '%"></i><b>' + percent(values[i], row.value) + '</b>'
      return item
    })
    el('dbRanks').replaceChildren(...ranks)
    const max = Math.max(...values)
    const leaders = fields[key].filter((name, i) => values[i] === max)
    const top = leaders.join(' · ') + ' 결제액 ' + fmt(max) + '만 원'
    el('dbSlice').textContent = key === 'amount' ? '금액 구간은 하한을 포함하고 상한은 제외합니다.' :
      key === 'link' ? '회원의 계정 연동 경로입니다. 상품이 앱에 노출된 경로는 별도로 살폈습니다.' : '비중 1위 · ' + top
    return top
  }
  function drawPayments(row, prev) {
    el('dbDate').textContent = short(row) + ' 결제액'
    el('dbAmount').textContent = fmt(row.value) + '만 원'
    el('dbCount').textContent = fmt(row.count) + '건'
    el('dbAverage').textContent = fmt(Math.round(row.value * 10000 / row.count)) + '원'
    find('#dbPlot button').forEach((b, i) => b.setAttribute('aria-pressed', String(i + start === index())))
    const delta = prev && row.value - prev.value
    const change = !prev ? '조회 기간의 시작점' : !delta ? '직전 기간과 동일' :
      label(prev) + ' 대비 ' + percent(Math.abs(delta), prev.value) + (delta > 0 ? ' 증가' : ' 감소')
    el('dbCompare').textContent = change + ' · 단위 만 원'
    const leader = breakdown(row)
    const key = el('dbDimension').value
    const isMember = key === 'member'
    el('dbTip').textContent = isMember ?
      '핵심 회원의 거래 이력을 뽑고 CS팀과 함께 이들이 반복해서 겪는 불편을 살폈습니다.' :
      '카테고리, 성별, 연령대, 연동 경로, 핵심 회원 여부, 결제 금액대별로 결제액을 나눠 봤습니다.'
    const link = el('dbNext')
    link.href = isMember ? '#members' : '#dashboard-funnel'
    link.textContent = isMember ? '핵심 회원 선정 기준 보기' : '구매 퍼널 보기'
    el('dbStatus').textContent = '가상 데이터. ' + label(row) + ' 결제액 ' + el('dbAmount').textContent +
      ', ' + el('dbCount').textContent + ', ' + change + '. ' + leader
  }
  function drawJourney(row) {
    const v = row.visits
    el('dbFlowTitle').textContent = label(row) + ' 구매 퍼널'
    el('dbSteps').replaceChildren(...stages.map((name, i) => {
      const item = document.createElement('li')
      item.innerHTML = '<span>' + name + '</span><span><i aria-hidden="true" style="--share:' +
        (100 * v[i] / v[0]) + '%"></i><b>' + fmt(v[i]) + '</b></span><b>' +
        (i ? percent(v[i], v[i-1]) : '기준') + '</b>'
      return item
    }))
    el('dbConversion').textContent = percent(v[4], v[0])
    const note = '채팅까지 진행한 ' + fmt(v[3]) + '건 중 ' + fmt(v[3] - v[4]) + '건은 결제로 이어지지 않았습니다.'
    el('dbLoss').textContent = note
    el('dbTip').textContent = '실제 분석에서는 앱 직접 등록 상품만 보다가 카페 상품을 포함하면서 거래가 끊긴 경로를 발견했습니다.'
    el('dbNext').href = '#probe'
    el('dbNext').textContent = '상품 경로별 결과 보기'
    el('dbStatus').textContent = '가상 데이터. ' + label(row) + ' 홈에서 결제까지 전환율 ' + el('dbConversion').textContent + '. ' + note
  }
  function draw() {
    const promo = view === 'promotion'
    el('dbTime').hidden = promo
    el('dbPayments').hidden = view !== 'payments'
    el('dbJourney').hidden = view !== 'journey'
    el('dbPromotion').hidden = !promo
    el('dbBasis').textContent = promo ? '2023년 공개 자료 · 지수 환산' : '가상 데이터 · 화면 재구성'
    setButtons('view', view)
    setButtons('cycle', cycle)
    const selected = index(), choices = rows()
    el('dbMonth').value = String(monthIndex)
    el('dbDay').hidden = cycle === 'month'
    el('dbDay').value = String(dayIndex)
    const prev = choices[selected - 1] ?? (cycle === 'day' ? calendar[monthIndex - 1]?.days.at(-1) : null)
    if (view === 'payments') drawPayments(choices[selected], prev)
    else if (view === 'journey') drawJourney(choices[selected])
    else {
      el('dbTip').textContent = '구매자와 판매자가 거래에 합의한 시점에 바로 혜택을 받도록 하루 종일 수수료를 할인하는 안을 제안했습니다.'
      el('dbNext').href = '#report'
      el('dbNext').textContent = '월간 보고 사례 보기'
      el('dbStatus').textContent = el('dbBasis').textContent + '. 9월 대비 10월 평균 거래량 약 14% 증가, 평균 거래액 약 40% 증가.'
    }
  }
  const targets = new Map([['#dashboard','payments'],['#dashboard-funnel','journey'],['#dashboard-events','promotion']])
  function follow(hash) {
    if (!targets.has(hash)) return
    view = targets.get(hash)
    draw()
  }
  // Keep the viewport anchored on the dashboard for shared or in-page links.
  find('[data-cycle]').forEach(button => button.addEventListener('click', () => {
    if (cycle === button.dataset.cycle) return
    cycle = button.dataset.cycle
    updateChoices()
    draw()
  }))
  find('[data-view]').forEach(button => button.addEventListener('click', () => {
    view = button.dataset.view
    draw()
    if (targets.has(location.hash)) {
      const [target] = Array.from(targets).find(([, value]) => value === view)
      history.replaceState(null, '', target)
    }
  }))
  el('dbMonth').addEventListener('change', e => {
    monthIndex = Number(e.target.value)
    datesInMonth()
    if (cycle === 'day') updateChoices()
    draw()
  })
  el('dbDay').addEventListener('change', e => selectDate(Number(e.target.value)))
  el('dbDimension').addEventListener('change', draw)
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#dashboard"]')
    if (a && a.hash === location.hash && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) follow(a.hash)
  })
  window.addEventListener('hashchange', () => follow(location.hash))
  datesInMonth()
  updateChoices()
  view = targets.get(location.hash) || view
  draw()
})()
