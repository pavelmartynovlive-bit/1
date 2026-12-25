const title = document.querySelector('#about h1')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const previewMotion = new URLSearchParams(location.search).get('motion') === 'preview'
title.classList.toggle('preview-motion', previewMotion)
const symbols = [0, 1, 2, 3, 4, 5, 6, 7]
const lines = title.innerHTML.split('<br>')
title.setAttribute('aria-label', lines.join(' '))
const rows = lines.map((text, row) => {
  const line = document.createElement('span')
  line.className = 'line'
  line.setAttribute('aria-hidden', 'true')
  Array.from(text).forEach((char, i) => {
    if (!/[а-яё]/i.test(char)) return line.append(char)
    const letter = document.createElement('span')
    letter.className = 'letter'
    const glyph = document.createElement('span')
    glyph.className = 'glyph'
    glyph.textContent = char
    const token = document.createElement('span')
    token.className = 'token'
    token.style.setProperty('--angle', i % 2 ? '10deg' : '-10deg')
    if (!row && i === 11) {
      const photo = document.createElement('img')
      photo.src = 'assets/pavel.jpg'
      photo.alt = ''
      token.append(photo)
    } else {
      const index = symbols[(i + (row ? 6 : 1)) % symbols.length]
      const icon = document.createElement('i')
      icon.className = 'mini'
      icon.style.setProperty('--x', index % 4)
      icon.style.setProperty('--y', Math.floor(index / 4))
      token.append(icon)
    }
    letter.append(glyph, token)
    line.append(letter)
  })
  return line
})
title.replaceChildren(...rows)
// Two short waves followed by a pause with the full heading visible.
const waves = [rows[1], rows[0]].map(line => [...line.childNodes].slice(10, 13))
let timer
let inView = false
function syncTitle() {
  clearTimeout(timer)
  title.querySelectorAll('.lit').forEach(letter => letter.classList.remove('lit'))
  if (!inView || document.hidden || (motion.matches && !previewMotion)) return

  let wave = 0
  let step = 0
  function tick() {
    const letters = waves[wave]
    if (step < letters.length) letters[step].classList.add('lit')
    else letters[step - letters.length].classList.remove('lit')
    step++
    let delay = 125
    if (step === letters.length) delay = 290
    if (step === letters.length * 2) {
      step = 0
      wave = (wave + 1) % waves.length
      delay = wave ? 410 : 2110
    }
    timer = setTimeout(tick, delay)
  }
  timer = setTimeout(tick, 1250)
}
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting
  syncTitle()
}).observe(title)
document.addEventListener('visibilitychange', syncTitle)
motion.addEventListener('change', syncTitle)

const prints = document.querySelectorAll('.print')
function revealPrint(selected) {
  for (const print of prints) {
    const active = selected === print
    print.setAttribute('aria-expanded', active)
    document.getElementById(print.getAttribute('aria-controls')).hidden = !active
  }
}
for (const print of prints) {
  print.onpointerenter = e => {
    if (e.pointerType === 'mouse') revealPrint(print)
  }
  print.onpointerleave = e => {
    if (e.pointerType === 'mouse') revealPrint(null)
  }
  print.onfocus = () => {
    if (print.matches(':focus-visible')) revealPrint(print)
  }
  print.onblur = () => {
    if (print.getAttribute('aria-expanded') === 'true') revealPrint(null)
  }
  print.onclick = e => {
    if (e.pointerType === 'mouse') return revealPrint(print)
    revealPrint(print.getAttribute('aria-expanded') === 'true' ? null : print)
  }
}
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.print')) revealPrint(null)
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') revealPrint(null)
})

const topics = document.querySelectorAll('.topics button')
for (const topic of topics) {
  topic.onclick = () => {
    for (const item of topics) item.setAttribute('aria-pressed', item === topic)
    document.querySelector('.example span').replaceChildren(topic.querySelector('.mini').cloneNode(true))
    document.querySelector('.example p').textContent = topic.dataset.text
  }
}
topics[1].click()

const deck = document.querySelector('.deck')
const cards = [...deck.querySelectorAll('article')]
const dialog = document.querySelector('dialog')
const colors = ['#ffda82','#d2c4ff','#ffc1b4','#b1defc','#b2e7cb']
// Use one continuous position for both dragging and settling across the loop.
let current = 0
let position = 0
let frame
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const wrap = n => ((n % cards.length) + cards.length) % cards.length

function render() {
  cards.forEach((card, i) => {
    const offset = wrap(i - position + cards.length / 2) - cards.length / 2
    const distance = Math.abs(offset)
    card.hidden = distance >= 2
    if (card.hidden) return
    const depth = Math.min(1, distance)
    card.style.transform = 'translateX(' + offset * 65 + '%) rotate(' + offset * 8 + 'deg) scale(' + (1 - depth * .14) + ')'
    card.style.opacity = (1 - depth * .32) * Math.min(1, 2 - distance)
    card.style.filter = 'blur(' + depth * 2 + 'px)'
    card.style.zIndex = Math.round(100 - distance * 50)
  })
}

function show(index) {
  cancelAnimationFrame(frame)
  current = index
  const active = wrap(current)
  cards.forEach((card, i) => {
    card.classList.toggle('active', i === active)
    card.setAttribute('aria-hidden', i !== active)
    card.querySelector('button').tabIndex = i === active ? 0 : -1
  })
  document.querySelector('output').textContent = (active + 1) + ' / ' + cards.length
  const from = position
  const start = performance.now()
  function settle(now) {
    const t = reduced.matches || from === current ? 1 : Math.min(1, (now - start) / 280)
    position = current + (from - current) * (1 - t) ** 3
    render()
    if (t < 1) frame = requestAnimationFrame(settle)
  }
  settle(start)
}

cards.forEach((card, i) => {
  const author = card.lastElementChild
  const [name, ...details] = author.textContent.split(', ')
  author.remove()
  const full = card.innerHTML
  const text = [...card.children].map(p => p.innerHTML).join(' ')
  card.style.setProperty('--color', colors[i % colors.length])
  card.innerHTML = '<h3></h3><small></small><div class="quote"></div><button>Читать целиком ↗</button>'
  card.querySelector('h3').textContent = name
  card.querySelector('small').textContent = details.join(' · ')
  card.querySelector('.quote').innerHTML = text
  card.onclick = event => {
    if (i !== wrap(current)) {
      const delta = wrap(i - current + cards.length / 2) - cards.length / 2
      return show(current + delta)
    }
    if (!event.target.closest('button')) return
    const body = dialog.querySelector('div')
    body.innerHTML = full
    body.prepend(author)
    dialog.showModal()
    dialog.scrollTop = 0
  }
})
dialog.querySelector('button').onclick = () => dialog.close()
document.querySelector('.controls button').onclick = () => show(current - 1)
document.querySelector('.controls button:last-child').onclick = () => show(current + 1)
let gesture
deck.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || !event.target.closest('article')) return
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY,
    step: cards[wrap(current)].offsetWidth * .65 }
})
deck.addEventListener('pointermove', event => {
  if (gesture?.id !== event.pointerId) return
  const dx = event.clientX - gesture.x
  if (!gesture.dragging) {
    if (Math.abs(dx) < 6) return
    if (Math.abs(event.clientY - gesture.y) > Math.abs(dx)) {
      gesture = null
      return
    }
    cancelAnimationFrame(frame)
    gesture.from = position
    gesture.dragging = true
    deck.setPointerCapture(event.pointerId)
    deck.classList.add('dragging')
  }
  position = Math.max(current - 1, Math.min(current + 1, gesture.from - dx / gesture.step))
  render()
})
function finishGesture(event) {
  if (gesture?.id !== event.pointerId) return
  const drag = gesture
  gesture = null
  if (!drag.dragging) return
  deck.classList.remove('dragging')
  const dx = event.clientX - drag.x
  const commit = event.type === 'pointerup' && Math.abs(dx) >= drag.step * .22
  show(commit ? current - Math.sign(dx) : current)
}
deck.addEventListener('pointerup', finishGesture)
deck.addEventListener('pointercancel', finishGesture)
deck.addEventListener('lostpointercapture', event => {
  if (event.target === deck) finishGesture(event)
})
deck.addEventListener('pointerleave', event => {
  if (!gesture?.dragging) finishGesture(event)
})

// Group trackpad momentum events into one horizontal swipe.
let distance = 0
let resetWheel
deck.addEventListener('wheel', event => {
  if (gesture || event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
  event.preventDefault()
  clearTimeout(resetWheel)
  resetWheel = setTimeout(() => { distance = 0 }, 180)
  if (distance === null) return
  distance += event.deltaX
  if (Math.abs(distance) >= 55) {
    show(current + Math.sign(distance))
    distance = null
  }
}, { passive: false })
show(0)
