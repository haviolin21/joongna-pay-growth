// Show the same operating decisions in the article and in shared links.
;(() => {
  const group = document.querySelector('.pay-switch')
  if (!group) return
  const buttons = [...group.querySelectorAll('[data-insight]')]
  const panels = buttons.map(b => document.getElementById(b.dataset.insight))
  function activate(i) {
    buttons.forEach((b,j) => {
      b.setAttribute('aria-pressed',String(i===j))
      panels[j].hidden = j!==i
    })
  }
  function matchFragment() {
    const i = panels.findIndex(p => p.id===location.hash.slice(1))
    if (i>=0) {
      activate(i)
      group.scrollIntoView({block:'start',behavior:'instant'})
    }
    return i
  }
  buttons.forEach((b,i) => b.addEventListener('click',() => {
    activate(i)
    history.replaceState(history.state,'','#'+panels[i].id)
  }))
  group.hidden = false
  if (matchFragment()<0) activate(0)
  window.addEventListener('hashchange',matchFragment)
})()
