import { bindLanguageMenu, languageMenu, t, type Language } from './language'

const polishScenes = [
  { label: '25 listopada · 23:17 · Archiwum miejskie', title: 'Dziewięć minut',
    text: 'Gasną światła. Dziewięć minut później wraca zasilanie. O 23:34 techniczka wzywa ochronę. Sejf jest otwarty. Brakuje jednej teczki.', portrait: 'guard' },
  { label: 'Trzy dni do głosowania', title: 'Most Północny',
    text: 'Od miesięcy mieszkańcy jeżdżą objazdem. W niedzielę rada zdecyduje o otwarciu mostu. Ma się oprzeć na raporcie MR-041. To właśnie on zniknął.', portrait: 'both' },
  { label: '26 listopada · 02:04 · Wydział Dochodzeń', title: 'Nocny telefon',
    text: 'Masz nocny dyżur przy analizie dowodów cyfrowych. Dzwoni inspektorka Lena Wysocka. „Mamy plik. Ale członkini komisji twierdzi, że podpisała inne zalecenie. Sprawdź najpierw, jaki status ma MR-041 w katalogu”.', portrait: 'inspector' },
]
const englishScenes = [
  { label: '25 November · 23:17 · City Archive', title: 'Nine minutes',
    text: 'The lights go out. Nine minutes later the power returns. At 23:34 a technician calls security. The safe is open. One file is missing.', portrait: 'guard' },
  { label: 'Three days until the vote', title: 'North Bridge',
    text: 'Residents have taken a detour for months. On Sunday the council votes on reopening the bridge. Its decision rests on report MR-041. That’s the missing file.', portrait: 'both' },
  { label: '26 November · 02:04 · Investigations Department', title: 'Night call',
    text: 'You’re on night duty analysing digital evidence. Inspector Lena Wysocka calls. “We have the file. But a committee member remembers signing a different recommendation. First check the catalogue status of MR-041.”', portrait: 'inspector' },
]

export function playIntro(app: HTMLElement, done: () => void, onLanguage: (language: Language) => void) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  app.innerHTML = `
    <main class="intro" tabindex="-1" aria-labelledby="intro-title">
      <div class="intro-visual intro-inspector" aria-hidden="true"></div>
      <div class="intro-visual intro-guard" aria-hidden="true"></div>
      <div class="intro-top"><span id="intro-brand"></span><div class="intro-buttons">${languageMenu()}<button class="button secondary" id="intro-skip"></button></div></div>
      <section class="intro-scene">
        <p class="eyebrow" id="intro-label"></p>
        <h1 id="intro-title"></h1>
        <p class="intro-text" id="intro-letters" aria-hidden="true"></p>
        <p class="visually-hidden" id="intro-transcript" aria-live="polite"></p>
      </section>
      <div class="intro-controls">
        <div class="intro-steps" id="intro-steps"></div>
        <div class="intro-buttons">
          <button class="button secondary" id="intro-reveal">Pokaż cały tekst</button>
          <button class="button primary" id="intro-next">Przejdź dalej</button>
        </div>
      </div>
    </main>`
  const frame = app.querySelector<HTMLElement>('.intro')!
  const label = frame.querySelector('#intro-label')!
  const title = frame.querySelector('#intro-title')!
  const letters = frame.querySelector('#intro-letters')!
  const transcript = frame.querySelector('#intro-transcript')!
  const next = frame.querySelector<HTMLButtonElement>('#intro-next')!
  const reveal = frame.querySelector<HTMLButtonElement>('#intro-reveal')!
  let scenes = t(polishScenes, englishScenes)
  let index = 0
  let shown = 0
  let ticker: number | undefined

  function updateText() {
    const text = scenes[index].text
    const isTyping = shown < text.length
    letters.textContent = text.slice(0, shown)
    letters.classList.toggle('typing', isTyping)
    reveal.setAttribute('aria-disabled', String(!isTyping))
    if (!isTyping) window.clearInterval(ticker)
  }

  function render() {
    window.clearInterval(ticker)
    const scene = scenes[index]
    frame.dataset.portrait = scene.portrait
    label.textContent = scene.label
    title.textContent = scene.title
    transcript.textContent = scene.text
    frame.querySelector('#intro-brand')!.textContent = t('OSTATNI REKORD', 'THE LAST RECORD')
    frame.querySelector('#intro-skip')!.textContent = t('Pomiń intro', 'Skip intro')
    frame.querySelector('.language-menu span')!.textContent = t('Język gry', 'Game language')
    reveal.textContent = t('Pokaż cały tekst', 'Show full text')
    shown = reducedMotion ? scene.text.length : 0
    updateText()
    frame.querySelector('#intro-steps')!.innerHTML = scenes.map((_, step) =>
      `<span ${step === index ? 'class="current"' : ''}></span>`).join('')
    frame.querySelector('#intro-steps')!.setAttribute('aria-label',
      t(`Scena ${index + 1} z ${scenes.length}`, `Scene ${index + 1} of ${scenes.length}`))
    frame.querySelector('#intro-steps')!.setAttribute('role', 'img')
    next.textContent = index === scenes.length - 1
      ? t('Otwórz akta sprawy', 'Open the case file')
      : t('Przejdź dalej', 'Continue')
    reveal.hidden = reducedMotion
    if (!reducedMotion) {
      ticker = window.setInterval(() => {
        if (document.hidden) return
        shown++
        updateText()
      }, 55)
    }
  }

  function finish() {
    window.clearInterval(ticker)
    done()
  }

  function advance() {
    if (index === scenes.length - 1) return finish()
    index++
    render()
  }

  render()
  bindLanguageMenu(frame, language => {
    onLanguage(language)
    scenes = t(polishScenes, englishScenes)
    render()
  })
  next.addEventListener('click', advance)
  reveal.addEventListener('click', () => {
    if (shown >= scenes[index].text.length) return
    shown = scenes[index].text.length
    updateText()
  })
  frame.querySelector('#intro-skip')!.addEventListener('click', finish)
  frame.addEventListener('keydown', event => {
    if (event.key === 'Escape') finish()
  })
  frame.focus()
  return () => window.clearInterval(ticker)
}
