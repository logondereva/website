// The whole site's JavaScript. Everything here is an enhancement: without it
// the plans follow one another and the photos open as plain image files.

const root = document.documentElement
const calm = matchMedia('(prefers-reduced-motion: reduce)')

// LIGHT / DARK
// A short script in each page's <head> applies the remembered choice before
// the first paint. This keeps the button and other open pages in step.
const toggle = document.getElementById('theme-toggle')
const barColor = document.querySelector('meta[name="theme-color"]')

function applyTheme(dark) {
  root.classList.toggle('dark', dark)
  barColor?.setAttribute('content', dark ? '#1c1c1a' : '#ffffff')
  toggle.setAttribute('aria-label', dark ? 'Vklopi svetli način' : 'Vklopi temni način')
}

function savedTheme() {
  try {
    return localStorage.getItem('theme') === 'dark'
  } catch {
    return root.classList.contains('dark')
  }
}

applyTheme(root.classList.contains('dark'))
toggle.addEventListener('click', () => {
  applyTheme(!root.classList.contains('dark'))
  try {
    localStorage.setItem('theme', root.classList.contains('dark') ? 'dark' : 'light')
  } catch {}
})
addEventListener('storage', () => applyTheme(savedTheme()))
// The Back button can bring a page back as it was before the theme changed.
addEventListener('pageshow', (event) => event.persisted && applyTheme(savedTheme()))
// So can a page the browser prepared in advance.
document.addEventListener('prerenderingchange', () => applyTheme(savedTheme()))

// MOBILE MENU
const hbg = document.getElementById('hbg')
const mob = document.getElementById('mob')
const backdrop = document.getElementById('mob-backdrop')
const menuItems = [...mob.querySelectorAll('button, a')]

function setMenu(open) {
  mob.classList.toggle('open', open)
  backdrop.classList.toggle('open', open)
  hbg.setAttribute('aria-expanded', String(open))
}

function closeMenu() {
  setMenu(false)
  hbg.focus({ preventScroll: true })
}

hbg.addEventListener('click', () => {
  setMenu(true)
  menuItems[0].focus({ preventScroll: true })
})
document.getElementById('mc').addEventListener('click', closeMenu)
backdrop.addEventListener('click', closeMenu)
mob.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)))
document.addEventListener('keydown', (event) => {
  if (!mob.classList.contains('open')) return
  if (event.key === 'Escape') closeMenu()
  // Tab stays inside the open menu, also after a tap beside its links.
  if (event.key !== 'Tab') return
  event.preventDefault()
  const at = menuItems.indexOf(document.activeElement)
  const next = event.shiftKey ? at - 1 : at + 1
  menuItems.at(next < 0 ? -1 : next % menuItems.length).focus()
})
// The wide layout has no menu button, so no open menu either.
matchMedia('(min-width: 769px)').addEventListener('change', (event) => event.matches && setMenu(false))

// BEFORE / AFTER PLANS
// The line glides back and forth while a plan is on screen, until the visitor
// takes it: drag it, tap the plan, or use the arrow keys. Then it stays put.
for (const stage of document.querySelectorAll('.plan-stage')) {
  stage.insertAdjacentHTML(
    'beforeend',
    `<input class="plan-range" type="range" min="0" max="100" value="100">
    <div class="plan-line"></div>`,
  )
  const range = stage.querySelector('.plan-range')
  range.setAttribute('aria-label', stage.dataset.label)
  let frame = 0

  const move = (percent) => {
    const at = Math.min(100, Math.max(0, percent))
    stage.style.setProperty('--pos', `${at}%`)
    range.value = at
    range.setAttribute('aria-valuetext', `obstoječe ${Math.round(at)} %, novo ${100 - Math.round(at)} %`)
  }

  // One round: pause, reveal the new plan, pause, bring the old one back.
  const pause = 800
  const glide = 4000
  let played = 0
  const play = () => {
    let last = performance.now()
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
    const part = (from) => ease(Math.min(1, Math.max(0, (played - from) / glide)))
    const step = (time) => {
      // A hidden tab gets no frames: go on from where the line was.
      played = (played + Math.min(100, Math.max(0, time - last))) % (2 * (pause + glide))
      last = time
      move(100 - 100 * part(pause) + 100 * part(2 * pause + glide))
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
  }

  if (calm.matches) {
    move(50)
  } else {
    move(100)
    const seen = new IntersectionObserver(
      (entries) => {
        cancelAnimationFrame(frame)
        if (entries.at(-1).intersectionRatio >= 0.5) play()
      },
      { threshold: 0.5 },
    )
    seen.observe(stage)
    stage.stopPlay = () => {
      seen.disconnect()
      cancelAnimationFrame(frame)
    }
    // Keyboard and screen reader users get a line that holds still.
    range.addEventListener('focus', stage.stopPlay)
  }

  const follow = (event) => {
    const box = stage.getBoundingClientRect()
    move(((event.clientX - box.left) / box.width) * 100)
  }
  let dragging = false
  const grab = (event) => {
    dragging = true
    stage.stopPlay?.()
    follow(event)
  }
  // Where a finger landed. It may be about to scroll or pinch the page, so the
  // line waits for it to move sideways, or to lift again without moving.
  let landed = null
  const letGo = () => {
    dragging = false
    landed = null
  }
  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return
    if (event.pointerType === 'touch') {
      landed = event
      return
    }
    stage.setPointerCapture(event.pointerId)
    grab(event)
  })
  stage.addEventListener('pointermove', (event) => {
    if (!event.isPrimary) return
    if (dragging) return follow(event)
    if (!landed) return
    const x = Math.abs(event.clientX - landed.clientX)
    const y = Math.abs(event.clientY - landed.clientY)
    if (x > 8 && x > y) grab(event)
    else if (y > 8) letGo()
  })
  stage.addEventListener('pointerup', (event) => {
    if (event.isPrimary && (dragging || landed)) grab(event)
    letGo()
  })
  stage.addEventListener('pointercancel', letGo)
  // A second finger, anywhere, means a pinch.
  document.addEventListener('pointerdown', (event) => event.isPrimary || letGo())
  // Dragging past the edge must not select the text around the plan.
  stage.addEventListener('mousedown', (event) => event.preventDefault())
  range.addEventListener('input', () => {
    stage.stopPlay?.()
    move(Number(range.value))
  })
}

// GALLERY
// PhotoSwipe is fetched only when somebody reaches for a photo.
for (const gallery of document.querySelectorAll('.gallery')) {
  const links = [...gallery.querySelectorAll('a')]
  let viewer

  const load = () =>
    (viewer ??= (async () => {
      const css = document.createElement('link')
      css.rel = 'stylesheet'
      css.href = '/css/photoswipe.css'
      const styled = new Promise((done) => (css.onload = css.onerror = done))
      document.head.append(css)
      const [{ default: Lightbox }] = await Promise.all([
        import('/js/photoswipe-lightbox.esm.min.js'),
        import('/js/photoswipe.esm.min.js'),
        styled,
      ])
      const lightbox = new Lightbox({
        gallery,
        children: 'a',
        pswpModule: () => import('/js/photoswipe.esm.min.js'),
        wheelToZoom: true,
        bgOpacity: 1,
        showHideAnimationType: calm.matches ? 'none' : 'zoom',
        closeTitle: 'Zapri',
        zoomTitle: 'Povečaj',
        arrowPrevTitle: 'Prejšnja slika',
        arrowNextTitle: 'Naslednja slika',
        errorMsg: 'Slike ni bilo mogoče naložiti.',
      })
      lightbox.on('bindEvents', () => lightbox.pswp.element.setAttribute('aria-label', 'Fotografije projekta'))
      // A mouse click zooms in or out. The second half of a double click would
      // undo that at once, so it does nothing.
      let lastClick = -1000
      lightbox.on('imageClickAction', (event) => {
        const now = performance.now()
        if (now - lastClick < 400) event.preventDefault()
        lastClick = now
      })
      // The Back button closes the photo instead of leaving the page.
      lightbox.on('beforeOpen', () => {
        history.pushState({ photo: true }, '')
        const back = () => lightbox.pswp?.close()
        addEventListener('popstate', back, { once: true })
        lightbox.pswp.on('close', () => {
          removeEventListener('popstate', back)
          if (history.state?.photo) history.back()
        })
      })
      return lightbox
    })())

  gallery.addEventListener('pointerover', load, { once: true })
  gallery.addEventListener('click', async (event) => {
    const link = event.target.closest('a')
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    try {
      ;(await load()).loadAndOpen(links.indexOf(link), { gallery, items: links })
    } catch {
      location.href = link.href
    }
  })
}
