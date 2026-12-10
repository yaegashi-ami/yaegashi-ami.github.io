const topLink = document.querySelector('.back-top')
function showTop() { topLink.hidden = scrollY < 150 }
addEventListener('scroll', showTop, {passive:true})
showTop()

const dialog = document.querySelector('dialog')
const viewer = dialog.querySelector('.viewer')
const image = viewer.querySelector('img')
const [prev,next,closeButton] = dialog.querySelectorAll('button')
const items = [...document.querySelectorAll('.art')]
let current = 0
function show(index) {
  current = (index + items.length) % items.length
  const item = items[current]
  image.alt = item.querySelector('img').alt
  image.src = item.href
  image.onload = () => {
    viewer.scrollTop = 0
  }
  dialog.querySelector('output').textContent = (current + 1) + ' / ' + items.length
  prev.hidden = next.hidden = items.length < 2
}
items.forEach((item,index) => item.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  show(index)
  dialog.showModal()
}))
prev.onclick = () => show(current - 1)
next.onclick = () => show(current + 1)
closeButton.onclick = viewer.onclick = () => dialog.close()
dialog.onkeydown = e => {
  if (e.key === 'ArrowLeft') prev.click()
  if (e.key === 'ArrowRight') next.click()
}

// Keep the full-size links as a fallback when scripts are unavailable.
const previews = [...document.querySelectorAll('.long .art')]
if (previews.length === 5) {
  const comp = previews.pop()
  previews.forEach((link, i) => {
    const phone = document.createElement('div')
    phone.className = 'phone'
    phone.innerHTML = '<div class="phone-frame"><div class="phone-screen" tabindex="0" role="region"></div><div class="phone-track" aria-hidden="true"><i></i></div></div><div class="phone-tools"></div>'
    link.before(phone)
    const screen = phone.querySelector('.phone-screen')
    const track = phone.querySelector('.phone-track')
    const thumb = track.firstElementChild
    function updateThumb() {
      const range = screen.scrollHeight - screen.clientHeight
      const height = Math.min(track.clientHeight, Math.max(20, track.clientHeight * screen.clientHeight / screen.scrollHeight))
      thumb.hidden = range <= 0
      thumb.style.height = height + 'px'
      thumb.style.transform = 'translateY(' + (range > 0 ? screen.scrollTop / range * (track.clientHeight - height) : 0) + 'px)'
    }
    screen.addEventListener('scroll', updateThumb, {passive:true})
    new ResizeObserver(updateThumb).observe(screen)
    thumb.addEventListener('pointerdown', event => {
      if (event.button !== 0) return
      const startY = event.clientY
      const initialScroll = screen.scrollTop
      const travel = track.clientHeight - thumb.offsetHeight
      if (travel <= 0) return
      thumb.setPointerCapture(event.pointerId)
      thumb.onpointermove = move => {
        screen.scrollTop = initialScroll + (move.clientY - startY) * (screen.scrollHeight - screen.clientHeight) / travel
      }
      thumb.onlostpointercapture = () => { thumb.onpointermove = null }
    })
    const tools = phone.lastChild
    const choices = i === 0 ? [link,comp] : [link]
    const tabs = choices.map((item,j) => {
      const button = document.createElement('button')
      button.textContent = j ? 'カンプ' : 'LP'
      button.onclick = () => {
        const img = item.querySelector('img').cloneNode()
        img.hidden = false
        img.addEventListener('load', updateThumb, {once:true})
        img.loading = 'eager'
        screen.replaceChildren(img)
        screen.scrollTop = 0
        updateThumb()
        screen.ariaLabel = img.alt
        choices.forEach((a,k) => {
          a.hidden = k !== j
          tabs[k].setAttribute('aria-pressed',k === j)
        })
      }
      if (choices.length > 1) tools.append(button)
      return button
    })
    choices.forEach(a => {
      a.querySelector('img').hidden = true
      a.append('拡大 ↗')
      tools.append(a)
    })
    tabs[0].click()
  })
}

const book = document.querySelector('.book')
if (book && window.St) {
  const pages = [...book.querySelectorAll('.art')]
  const ratio = pages.length === 16 ? 1.414 : 1
  const reader = document.createElement('div')
  reader.className = 'reader'
  reader.style.setProperty('--page-ratio',ratio)
  reader.innerHTML = '<div class="sheets"></div><div class="reader-tools"><button aria-label="前のページ">←</button><output aria-live="polite"></output><button aria-label="次のページ">→</button><button>拡大 ↗</button></div>'
  book.before(reader)
  const sheets = reader.firstChild
  const [back,forward,zoom] = reader.querySelectorAll('button')
  const counter = reader.querySelector('output')
  const leaves = pages.map(a => {
    const leaf = document.createElement('div')
    leaf.className = 'leaf'
    const img = a.querySelector('img').cloneNode()
    img.loading = 'eager'
    leaf.append(img)
    sheets.append(leaf)
    return leaf
  })
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  const flip = new St.PageFlip(sheets,{
    width:500,height:Math.round(500*ratio),size:'stretch',
    minWidth:210,minHeight:Math.round(210*ratio),maxWidth:540,maxHeight:Math.round(540*ratio),
    showCover:true,usePortrait:true,flippingTime:650,drawShadow:false,mobileScrollSupport:false
  })
  function sync() {
    const pos = flip.getCurrentPageIndex()
    const last = pages.length-1
    const pair = flip.getOrientation()==='landscape' && pos>0 && pos<last
    const first = pair && pos%2===0 ? pos-1 : pos
    counter.textContent = (first+1)+(pair?' – '+(first+2):'')+' / '+pages.length
    back.disabled = first===0
    forward.disabled = first===last
  }
  flip.on('init',sync)
  flip.on('flip',sync)
  flip.on('changeOrientation',()=>requestAnimationFrame(sync))
  flip.loadFromHTML(leaves)
  book.hidden = true
  back.onclick = () => reduced.matches ? flip.turnToPrevPage() : flip.flipPrev()
  forward.onclick = () => reduced.matches ? flip.turnToNextPage() : flip.flipNext()
  zoom.onclick = () => pages[flip.getCurrentPageIndex()].click()
}
