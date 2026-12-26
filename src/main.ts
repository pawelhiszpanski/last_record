import { explore, trace, remember, historyDialog } from './lab'
import { formatSql } from './querySteps'
import { hearing, playScene, scenes } from './story'
import { basicSetup, EditorView } from 'codemirror'
import { editorKeys } from './editorKeys'
import { bindLayout, layout, saveLayout } from './layout'
import { sql, SQLite } from '@codemirror/lang-sql'
import { setDiagnostics } from '@codemirror/lint'
import { chapters, missions, tables, type Cell, type Mission, type Medal } from './case'
import { available, completed, formatTime, load, recordTime, save, type Draft } from './progress'
import { practices, practiceTables } from './practice'
import { briefingGoals } from './briefings'
import { micro, modes as studyModes, record, suggest, type Mode as StudyMode } from './learning'
import { drills } from './drills'
import { diagnose } from './diagnostics'
import { notesFor } from './solutions'
import { lessons } from './lessons'
import { playIntro } from './intro'
import { chapterTitles, missionCopy } from './case.en'
import { englishLessons } from './lessons.en'
import { bindLanguageMenu, languageMenu, setLanguage, t, type Language } from './language'
import { createCloud } from './cloud'
import SqlWorker from './sql.worker?worker'
import './style.css'

type QueryResult = {
  columns: string[]
  rows: Cell[][]
  difference: 'columns' | 'rows' | 'order' | 'values' | 'variant' | null
  checks:boolean[]
  firstMismatch:number
  marks:('ok'|'extra'|'duplicate'|'order')[]
  repeated:boolean
  expectedColumns: number
  expectedRows: number
  swapped?: boolean
  extra?: number
  missing?: number
}
type Reply = QueryResult | { error: string }
type Attempt = Draft & {
  lastReply?: Reply
  mission: Mission
  started: number | null
  complete: boolean
}

const app = document.querySelector<HTMLDivElement>('#app')!
let progress = load()
setLanguage(progress.language ?? (navigator.language.toLowerCase().startsWith('pl') ? 'pl' : 'en'))
const esc = (value: unknown) => String(value).replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)
const locate = (id: string) => missions.find(mission => mission.id === id)
const copyOf = (mission: Mission) => t(mission, { ...mission, ...missionCopy[mission.id] })
const chapterName = (chapter: (typeof chapters)[number]) => t(chapter.title, chapterTitles[chapter.number] ?? chapter.title)
const talkToIga = () => t('Porozmawiaj z Igą', 'Talk to Iga')
const backToMap = () => t('Wróć na mapę', 'Back to map')
const core = missions.filter(mission => !mission.id.startsWith('T'))
let editor: EditorView | undefined
let attempt: Attempt | undefined
let clock: number | undefined
let worker: Worker | undefined
let requestTimeout: number | undefined
let stopIntro: (() => void) | undefined
let accountDialog: HTMLDialogElement | undefined
let storedLocally = true
let guestSnapshot = progress

const cloud = createCloud({
  current: () => progress,
  checkpoint,
  replace: replaceProgress,
  replaceGuest: () => replaceProgress(guestSnapshot),
  changed: refreshAccount,
})

function replaceProgress(next: typeof progress) {
  const onHome = Boolean(app.querySelector('main.home, main.intro'))
  attempt = undefined
  progress = next
  setLanguage(progress.language ?? (navigator.language.toLowerCase().startsWith('pl') ? 'pl' : 'en'))
  if (onHome) showHome()
  else showMap()
}

function persist() {
  if (cloud.active) storedLocally = cloud.stage(progress)
  else {
    guestSnapshot = progress
    storedLocally = save(progress)
  }
  refreshSaveLabel()
}

function changeLanguage(language: Language) {
  progress.language = language
  setLanguage(language)
  persist()
}

function clearWorker() {
  worker?.terminate()
  worker = undefined
  window.clearTimeout(requestTimeout)
}

let releaseLayout:(()=>void)|undefined
function clearScreen() {
  releaseLayout?.()
  releaseLayout=undefined
  checkpoint()
  stopIntro?.()
  stopIntro = undefined
  editor?.destroy()
  editor = undefined
  attempt = undefined
  clearWorker()
  window.clearInterval(clock)
}

function navigationTips(){
  const descriptions:Record<string,[string,string]>={
    'map-nav':['Wybierz misję i sprawdź, dokąd prowadzi kolejny trop.','Choose a mission and see where the next lead takes you.'],
    academy:['Wybierz dowolną lekcję SQL lub przejdź prosto do ćwiczeń.','Choose any SQL lesson or jump straight to practice.'],
    sandbox:['Testuj własne zapytania bez ocen i limitu czasu.','Try your own queries without grades or a timer.'],
    skills:['Sprawdź postępy i wybierz powtórkę dopasowaną do Twoich prób.','Check your progress and find a review based on your attempts.'],
    'replay-scenes':['Odtwórz poznane już rozmowy z bohaterami.','Replay conversations you have unlocked.'],
    'case-board':['Przejrzyj zebrane dowody i sprawdź swoje hipotezy.','Review collected evidence and test your theories.'],
    notebook:['Zajrzyj do ściągawki SQL lub zapisz własne notatki.','Look up SQL examples or save your own notes.'],
    recap:['Przypomnij sobie ostatnie odkrycie i kolejny cel.','Recall the latest discovery and your next goal.'],
    lesson:['Poznaj polecenia SQL przydatne w tym rozdziale.','Learn the SQL commands used in this chapter.'],
    'open-route':['Prześledź drogę koperty na podstawie odkrytych dowodów.','Trace the envelope using the evidence collected so far.'],
    bonus:['Sprawdź SQL w osobnym śledztwie. Trzy zapytania i jeden werdykt.','Test your SQL in a separate case with three queries and a verdict.'],
    lead:['Przejdź do następnego kroku głównego śledztwa.','Go to the next step of the main investigation.']
  }
  const tip=document.createElement('div')
  tip.className='nav-tip'
  tip.hidden=true
  tip.setAttribute('aria-hidden','true')
  app.append(tip)
  let timer=0
  const hide=()=>{clearTimeout(timer);tip.hidden=true}
  const events=new AbortController()
  const options={signal:events.signal}
  window.addEventListener('resize',hide,options)
  window.addEventListener('scroll',hide,options)
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()},options)
  document.addEventListener('pointerdown',hide,options)
  app.querySelectorAll<HTMLButtonElement>('button').forEach(b=>{
    const pair=descriptions[b.hasAttribute('data-lesson')?'lesson':b.id]
    if(!pair)return
    const text=t(...pair)
    b.setAttribute('aria-description',text)
    const show=()=>{
      hide()
      timer=window.setTimeout(()=>{
        if(!b.isConnected||app.querySelector('dialog[open]'))return
        const r=b.getBoundingClientRect()
        tip.textContent=text
        tip.hidden=false
        const w=tip.offsetWidth,h=tip.offsetHeight
        tip.style.left=Math.max(8,Math.min(innerWidth-w-12,r.left+(r.width-w)/2))+'px'
        tip.style.top=(r.top>=h+10?r.top-h-8:r.bottom+8)+'px'
      },300)
    }
    b.onpointerenter=e=>{if(e.pointerType!=='touch')show()}
    b.onpointerleave=hide
    b.onfocus=()=>{if(b.matches(':focus-visible'))show()}
    b.onblur=hide
    b.addEventListener('click',hide)
  })
  return ()=>{hide();events.abort()}
}
let clearTips:(()=>void)|undefined

function shell(view: string, html: string) {
  clearScreen()
  app.innerHTML = `
    <header class="topbar">
      <button class="brand" id="home" aria-label="${t('Ostatni rekord — ekran startowy', 'The Last Record — home')}"><span class="brand-mark" aria-hidden="true">▤</span> ${t('Ostatni rekord', 'The Last Record')}</button>
      <button class="nav-button" id="map-nav" ${view === 'map' ? 'aria-current="page"' : ''}>${t('Mapa śledztwa', 'Investigation Map')}</button>
      <div class="header-settings"><span class="save-status" id="save-status" role="status"></span><button class="nav-button" id="account"></button>${languageMenu()}</div>
    </header>
    ${html}
    <footer class="footer"><span>${t('MIEJSKI WYDZIAŁ DOCHODZEŃ', 'CITY INVESTIGATIONS DEPARTMENT')}</span><span>${t('SPRAWA MR-041', 'CASE MR-041')}</span></footer>`
  document.querySelector('#home')!.addEventListener('click', showHome)
  document.querySelector('#map-nav')!.addEventListener('click', showMap)
  document.querySelector('#account')!.addEventListener('click', showAccount)
  clearTips?.()
  clearTips=navigationTips()
  bindLanguageMenu(app, language => {
    changeLanguage(language)
    if (view === 'mission' && attempt) {
      const snapshot = { ...attempt, sql: editor?.state.doc.toString() ?? attempt.sql, elapsed: elapsed(attempt) }
      showMission(attempt.mission, snapshot)
    } else if (view === 'map') showMap()
    else showHome()
    app.querySelector<HTMLSelectElement>('[data-language]')?.focus({ preventScroll: true })
  })
  persist()
  cloud.start()
  window.scrollTo(0, 0)
  document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
}

function showHome() {
  const begun = completed(progress, 'P01')
  shell('home', `
    <main class="home wrap" tabindex="-1">
      <section class="hero">
        <div class="hero-copy">
          <p class="eyebrow"><span class="live-dot"></span> ${t('AKTA SPRAWY MR-041', 'CASE FILE MR-041')}</p>
          <h1>${t('Ostatni', 'The Last')}<br><em>${t('rekord.', 'Record.')}</em></h1>
          <p class="hero-summary">${t('Z archiwum znika raport o stanie mostu. Cyfrowa kopia jest na miejscu. Za trzy dni rada zdecyduje, czy otworzyć most.', 'A bridge safety report goes missing from the archive. The digital copy is still there. In three days the council votes on reopening the bridge.')}</p>
          <p class="hero-pitch">${t('Przeszukaj miejskie rejestry za pomocą SQL. Odnajdź oryginał i sprawdź, co zmieniło się w cyfrowej wersji.', 'Search city records with SQL. Trace the original and find out what changed in the digital version.')}</p>
          <div class="home-actions">
            <button class="button primary" id="start">${begun ? t('Kontynuuj śledztwo', 'Continue Investigation') : t('Rozpocznij śledztwo', 'Start Investigation')}</button>
            <button class="button secondary" id="replay-intro">${t('Obejrzyj intro', 'Watch Intro')}</button>
          </div>
        </div>
        <div class="case-illustration" aria-hidden="true">
          <div class="folder">
            <div class="folder-tab">${t('ARCHIWUM', 'ARCHIVE')}</div>
            <div class="case-paper">
              <div class="paper-head"><span>${t('WYDZIAŁ DOCHODZEŃ', 'INVESTIGATIONS DEPARTMENT')}</span><span>MR-041</span></div>
              <span class="paper-title">${t('Raport techniczny', 'Technical Report')}</span>
              <span class="paper-subtitle">${t('Most Północny', 'North Bridge')}</span>
              <div class="redactions"><i></i><i></i><i></i><i></i></div>
              <span class="stamp">${t('ZAGINIONY', 'MISSING')}</span>
              <div class="paper-foot">${t('25.11.2026', '25 NOV 2026')} <span>23:17</span></div>
            </div>
          </div>
        </div>
      </section>
    </main>`)
  document.querySelector('#start')!.addEventListener('click', () => {
    showMap()
    if (!begun) openLevel(core[0])
  })
  document.querySelector('#replay-intro')!.addEventListener('click', showIntro)
}

function showIntro() {
  clearScreen()
  window.scrollTo(0, 0)
  stopIntro = playIntro(app, () => {
    progress.introSeen = true
    showHome()
  }, changeLanguage)
}

function timeDetails(id: string) {
  return (['gold', 'silver'] as const).map(medal => {
    const record = progress.times[id]?.[medal]
    const details = record ? formatTime(record.latest) + t(' · rekord ', ' · best ') + formatTime(record.best) : t('brak zaliczenia', 'not completed')
    const label = medal === 'gold' ? t('Bez podpowiedzi', 'Without hints') : t('Z podpowiedzią', 'With help')
    return label + ': ' + details
  })
}

function levelCard(id: string) {
  const mission = locate(id)
  const unlocked = mission && available(progress, mission)
  const gold = Boolean(progress.times[id]?.gold)
  const silver = Boolean(progress.times[id]?.silver)
  const label = unlocked ? esc(copyOf(mission).title) : mission ? t('Zablokowana misja', 'Locked Mission') : t('W przygotowaniu', 'In Development')
  const required = id === 'T07' && progress.approach === 'official' || id === 'T02' && progress.approach === 'wait'
  const tag = gold ? t('Złoto', 'Gold') : silver ? t('Srebro', 'Silver') : required ? t('Wymagany w tej ścieżce','Required on your path') : id.startsWith('T') ? t('Trop opcjonalny', 'Optional Lead') : t('Dostępna', 'Available')
  const detail = progress.drafts[id] ? ' · ' + t('Wznów próbę', 'Resume attempt') : ''
  const info = timeDetails(id)
  return `<li class="level-wrap">
    <button class="level ${unlocked ? '' : 'locked'} ${gold ? 'gold' : silver ? 'silver' : ''}" ${unlocked ? `data-mission="${id}"` : 'disabled'} ${gold || silver ? `aria-describedby="time-${id}"` : ''}>
      <span class="level-code">${id}</span><span class="level-main"><strong>${label}</strong><small>${unlocked ? tag + (gold || silver ? ' · ' + formatTime(progress.times[id][gold ? 'gold' : 'silver']!.latest) : '') + detail : mission ? t('Najpierw ukończ wcześniejszą misję', 'Complete the preceding mission first') : t('Kolejny etap kampanii', 'Later in the campaign')}</small></span>
      <span class="level-icon" aria-hidden="true">${gold || silver ? '◆' : unlocked ? '○' : '🔒'}</span>
    </button>
    ${gold || silver ? `<div class="time-tip" role="tooltip" id="time-${id}"><strong>${t('Czasy zaliczenia', 'Completion Times')}</strong><span>${info[0]}</span><span>${info[1]}</span></div>
      <details class="touch-times"><summary>${t('Czasy zaliczenia', 'Completion Times')}</summary><p>${info[0]}<br>${info[1]}</p></details>` : ''}
  </li>`
}

function plate(n:string){
  return `<div aria-hidden="true" class="plate"><i style="--row:${Math.floor(Number(n)/3)};left:-${Number(n)%3*100}%;top:-${Math.floor(Number(n)/3)*100}%"></i></div>`
}

function academy(){
  const course=t(lessons,englishLessons)
  const box=dialog(`<p class="eyebrow">${t('NAUKA WE WŁASNYM TEMPIE','SELF-PACED LEARNING')}</p>
    <h2 id="dialog-title">${t('Akademia SQL','SQL Academy')}</h2>
    <p>${t('Zacznij od 00 lub wybierz temat. Każda lekcja zawiera przykład i cztery opcjonalne ćwiczenia.','Start at 00 or pick a topic. Each lesson includes an example and four optional exercises.')}</p>
    <div class="pins">${chapters.map(({number:n})=>`<div class="academy-unit"><button data-unit="${n}">${plate(n)}<span>${n} · ${esc(course[n].title)}</span><b>${studyModes.filter(m=>progress.study[n+'/'+m]?.done).length}/4</b></button><button class="button secondary" data-practise="${n}" aria-label="${t('Ćwiczenia','Practice')} · ${esc(course[n].title)}">${t('Ćwiczenia','Practice')}</button></div>`).join('')}</div>
    <button class="button secondary" id="free">${t('Otwórz laboratorium','Open laboratory')} →</button>`)
  box.classList.add('board')
  box.querySelectorAll<HTMLButtonElement>('[data-unit]').forEach(b=>b.onclick=()=>{
    box.close()
    showLesson(b.dataset.unit!,undefined,undefined,true)
  })
  box.querySelector('#free')!.addEventListener('click',()=>{box.close();workbench()})
  box.querySelectorAll<HTMLButtonElement>('[data-practise]').forEach(b=>b.onclick=()=>{
    box.close()
    showLesson(b.dataset.practise!,undefined,'solo',true)
  })
}

let labDraft='SELECT title, year FROM books ORDER BY year DESC'
function workbench(stage?:number){
  const free=stage===undefined
  const id=free?'lab':'B'+(stage+1)
  const task=practices[id]
  const names=free?Object.keys(practiceTables):task?.tables??[]
  const title=free?t('Laboratorium SQL','SQL Laboratory'):t('Ślad w katalogu','The catalogue trail')
  const box=dialog(`<p class="eyebrow">${free?t('TRYB SWOBODNY','FREE MODE'):'B-12 · '+Math.min(4,stage+1)+' / 4'}</p><h2 id="dialog-title">${title}</h2>`)
  box.classList.add('lab','lesson-practice')
  if(!free)box.addEventListener('close',()=>{
    clearWorker()
    const link=document.querySelector('#bonus')
    if(link&&progress.library)link.textContent=(progress.library===4?t('✓ Rozwiązane','✓ Solved'):t('Wznów sprawę','Resume case'))+' →'
  },{once:true})
  function advance(n:number){
    progress.library=Math.max(progress.library??0,n)
    persist()
    box.close()
    workbench(n)
  }
  if(!free&&stage>=3){
    box.insertAdjacentHTML('beforeend',`<p>${t('W rejestrze East brakuje daty zwrotu „Deep Water”. Tego dnia skaner przestał działać.','The East register has no return date for Deep Water. The scanner failed that day.')}</p>
      ${stage===3?`<h3>${t('Co wpiszesz do raportu?', 'What goes in your report?')}</h3>
      <div class="actions"><button class="button secondary" id="guess">${t('Czytelnik zatrzymał książkę','The reader kept the book')}</button>
      <button class="button secondary" id="fact">${t('Zwrot wymaga weryfikacji','The return needs verification')}</button></div><p role="status"></p>`:
      `<h3>${t('✓ Sprawa rozwiązana','✓ Case solved')}</h3><p>${t('Bibliotekarka znalazła książkę w skrzynce zwrotów. Brak daty oznaczał lukę w rejestrze. Twoja ostrożność uchroniła czytelnika przed niesłuszną karą.','The librarian found the book in the return bin. The missing date was a gap in the records. Your caution spared the reader an unfair fine.')}</p>
      <div class="actions"><button class="button primary" id="back">${backToMap()}</button><button class="button secondary" id="again">${t('Rozegraj ponownie','Play again')}</button></div>`}`)
    box.querySelector('#guess')?.addEventListener('click',()=>box.querySelector('[role=status]')!.textContent=t('NULL mówi tylko, że brakuje wpisu. Spróbuj jeszcze raz.','NULL tells us only that an entry is missing. Try again.'))
    box.querySelector('#fact')?.addEventListener('click',()=>advance(4))
    box.querySelector('#again')?.addEventListener('click',()=>{box.close();workbench(0)})
    box.querySelector('#back')?.addEventListener('click',()=>box.close())
    return
  }
  box.insertAdjacentHTML('beforeend',`<p>${free?t('Zmieniaj zapytania bez ocen i licznika. Wybierz etap, aby zobaczyć, jak powstał wynik.','Experiment without scores or a timer. Choose a step to see how the result was built.'):esc(t(...task.objective))}</p>
    <details class="debrief"><summary>${t('Tabele','Tables')} · ${names.join(' / ')}</summary>${names.map(n=>`<p><code>${n} (${practiceTables[n as keyof typeof practiceTables].columns.join(', ')})</code></p>`).join('')}</details>
    <label for="bench">SQL</label><textarea id="bench" rows="4" spellcheck="false"></textarea>
    <div class="actions"><button class="button primary" id="execute">${free?t('Uruchom','Run'):t('Sprawdź','Check')}</button></div>
    <div class="feedback" role="status"></div><div class="trace"></div>`)
  const input=box.querySelector('textarea')!,bar=box.querySelector<HTMLElement>('.actions')!
  const run=box.querySelector<HTMLButtonElement>('#execute')!,out=box.querySelector<HTMLElement>('.trace')!,note=box.querySelector<HTMLElement>('.feedback')!
  const source={id,practice:true}
  labTools(id,source,names,input,bar,false)
  if(free){input.value=labDraft;input.oninput=()=>labDraft=input.value}
  run.onclick=()=>{
    const sql=input.value.trim()
    if(!sql){input.focus();return}
    run.disabled=input.readOnly=true
    note.replaceChildren()
    out.replaceChildren()
    const finish=(count?:number)=>{
      remember(id,{sql,count})
      run.disabled=input.readOnly=false
    }
    if(free)return void trace(box,out,source,sql,e=>queryError(e,sql).text,finish,true)
    runQuery({...source,sql},reply=>{
      if(!box.open)return
      finish('error' in reply?undefined:reply.rows.length)
      if('error' in reply){note.textContent=queryError(reply.error,sql).text;return}
      showResults(out,reply)
      note.textContent=resultFeedback(reply,sql,task.answer)
      if(reply.difference)return
      progress.library=Math.max(progress.library??0,stage+1)
      persist()
      input.readOnly=true
      bar.replaceChildren()
      const next=document.createElement('button')
      next.className='button primary'
      next.textContent=stage===2?t('Wydaj werdykt →','Give verdict →'):t('Następny trop →','Next lead →')
      next.onclick=()=>advance(stage+1)
      bar.append(next)
      next.focus()
    })
  }
  bindRunShortcut(box,()=>{if(run.isConnected&&!run.disabled)run.click()})
}

function showMap() {
  checkpoint()
  const count = core.filter(mission => completed(progress, mission.id)).length
  const latest = [...core].reverse().find(mission => completed(progress, mission.id))
  const next = nextLead()
  const active=chapters.find(c=>next&&c.levels.includes(next.id))
  const decision=completed(progress,'06')&&!progress.approach
  const archive = Object.keys(scenes(progress)).filter(id => progress.seen?.includes(id) || completed(progress,id))
    .sort((a,b) => core.indexOf(locate(a)!) - core.indexOf(locate(b)!))
  shell('map', `
    <main class="wrap map" tabindex="-1">
      <div class="map-heading"><div><p class="eyebrow">${t('SPRAWA MR-041', 'CASE MR-041')}</p><h1>${t('Mapa śledztwa', 'Investigation Map')}</h1></div>
      <div class="progress"><strong>${count} / ${core.length}</strong><span>${t('misji obowiązkowych w tej wersji', 'required missions in this version')}</span><progress max="${core.length}" value="${count}" aria-label="${t('Postęp śledztwa', 'Investigation progress')}"></progress></div></div>
      ${active&&next?`<section class="lead">${plate(active.number)}<div><p class="eyebrow">${t('BIEŻĄCY TROP','CURRENT LEAD')} · ${active.number} / ${esc(chapterName(active))}</p>
        <h2>${decision?talkToIga():esc(copyOf(next).title)}</h2></div>
        <button class="button primary" id="lead">${decision?t('Podejmij decyzję','Make a decision'):progress.drafts[next.id]?t('Wznów','Resume'):t('Przejdź do misji','Open mission')} →</button></section>`:''}
      <div class="map-extras">
        <button class="button secondary" id="academy">${t('Akademia SQL','SQL Academy')}</button>
        <button class="button secondary" id="sandbox">${t('Laboratorium','Laboratory')}</button>
        <button class="button secondary" id="skills">${t('Moje umiejętności','My skills')}</button>
        ${archive.length ? `<button class="button secondary" id="replay-scenes">${t('Rozmowy', 'Conversations')}</button>` : ''}
        <button class="button secondary" id="case-board">${t('Tablica dowodów', 'Evidence Board')}</button>
        <button class="button secondary" id="notebook">${t('Notatnik SQL', 'SQL Notebook')}</button>
        ${latest ? `<button class="button secondary" id="recap">${t('Poprzednio w śledztwie', 'Previously in the Investigation')}</button>` : ''}
      </div>
      <div class="chapters">${chapters.map(chapter => {
        const open=chapter.levels.some(id=>available(progress,locate(id)!))
        const done=chapter.levels.filter(id=>completed(progress,id)).length
        return `<section class="chapter ${active===chapter?'current':open?'':'sealed'}">
        <div class="cover">${plate(chapter.number)}<span class="file-status">${active===chapter?t('W toku','Active'):open?done+' / '+chapter.levels.length:t('Zablokowany','Locked')}</span>
        <h2><span>${chapter.number}</span>${esc(chapterName(chapter))}</h2></div>
        <button class="chapter-lesson" data-lesson="${chapter.number}" aria-label="${t('Wprowadzenie do SQL', 'SQL Introduction')}: ${esc(chapterName(chapter))}">${t('Wprowadzenie do SQL', 'SQL Introduction')}</button>
        ${chapter.number === '03' && completed(progress, '07') ? `<button class="chapter-lesson route-link" id="open-route">${t('Trasa koperty', 'Envelope Route')}</button>` : ''}
        ${open?`<details ${active===chapter?'open':''}><summary>${t('Misje i tropy','Missions and leads')} · ${done}/${chapter.levels.length}</summary><ul>${chapter.levels.map(levelCard).join('')}</ul></details>`:`<p class="muted">${t('Odblokujesz po ukończeniu poprzedniego rozdziału.','Complete the previous chapter to unlock.')}</p>`}
      </section>`}).join('')}</div>
      <section class="lead bonus">${plate('02')}<div><p class="eyebrow">${t('DODATKOWE ŚLEDZTWO · B-12','BONUS CASE · B-12')}</p><h2>${t('Ślad w katalogu','The catalogue trail')}</h2>
        <small>${t('Po lekcji 03 · trzy zapytania i jeden werdykt','Recommended after lesson 03 · three queries and a verdict')}</small></div>
        <button class="button secondary" id="bonus">${progress.library===4?t('✓ Rozwiązane','✓ Solved'):progress.library?t('Wznów sprawę','Resume case'):t('Otwórz akta','Open file')} →</button></section>
    </main>`)
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-mission]')) {
    button.addEventListener('click', () => openLevel(locate(button.dataset.mission!)!))
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-lesson]')) {
    button.addEventListener('click', () => showLesson(button.dataset.lesson!))
  }
  document.querySelector('#replay-scenes')?.addEventListener('click', () => {
    const list = scenes(progress)
    const box = dialog(`<h2 id="dialog-title">${t('Rozmowy','Conversations')}</h2><div class="actions"></div>`)
    for (const id of archive) {
      const scene = list[id]
      if (!scene || !locate(id)) continue
      const button = document.createElement('button')
      button.className = 'button secondary'
      button.textContent = scene[0] + ' · ' + copyOf(locate(id)!).title
      button.onclick = () => playScene(dialog,scene,()=>button.focus())
      box.querySelector('.actions')!.append(button)
    }
  })
  document.querySelector('#lead')?.addEventListener('click',()=>decision?showDecision():next&&openLevel(next))
  document.querySelector('#academy')!.addEventListener('click',academy)
  document.querySelector('#sandbox')!.addEventListener('click',()=>workbench())
  document.querySelector('#bonus')!.addEventListener('click',()=>workbench(progress.library??0))
  document.querySelector('#open-route')?.addEventListener('click', () => {
    dialog(`<h2 id="dialog-title">${t('Trasa koperty', 'Envelope Route')} · KOP-041</h2>${envelopeRoute()}`)
  })
  document.querySelector('#notebook')!.addEventListener('click', showNotebook)
  document.querySelector('#skills')!.addEventListener('click', showSkills)
  document.querySelector('#case-board')!.addEventListener('click', () => {
    const checks: [string,string,number,string][] = [
      ['03',t('Czy Paweł był w archiwum o 23:11?', 'Was Paweł in the archive at 23:11?'),2,t('Rejestr wskazuje opiekuna karty. Sprawdź wypożyczenia i trop T01.', 'The register identifies the custodian. Check the loans and lead T01.')],
      ['D01',t('Czy Sowa dostała oryginał?', 'Did Sowa get the original?'),0,t('D01 łączy numer druku i plombę z protokołem odbioru.', 'D01 matches both serial and seal to the receipt.')],
      ['12',t('Czy zmienił się pomiar między 412 i 413?', 'Did the measurement change between 412 and 413?'),1,t('Misja 11 pokazuje dwukrotnie 18 mm.', 'Mission 11 shows 18 mm twice.')],
      ['15',t('Czy sam czas edycji wskazuje Marka?', 'Does the time alone identify Marek?'),1,t('Sesje nakładały się. Liczy się także terminal. Sprawdź T04.', 'Sessions overlapped. The terminal matters too. Check T04.')],
      ['20',t('Czy Iga celowo wykorzystała przerwę?', 'Did Iga deliberately exploit the outage?'),2,t('Harmonogram dokumentuje plan serwisu. Nawet potwierdzenie odczytu w T08 nie rozstrzyga zamiaru.', 'The schedule documents maintenance plans. Even a read receipt in T08 cannot establish intent.')],
    ]
    const visible = checks.filter(([id]) => completed(progress,id))
    const board = dialog(`<h2 id="dialog-title">${t('Tablica dowodów', 'Evidence Board')}</h2>
      ${visible.length ? `<h3>${t('Sprawdź hipotezy','Test your theories')}</h3>` : ''}
      ${visible.map(([,question],i)=>`<details class="debrief"><summary>${question}</summary><div class="actions">
        ${[t('Tak','Yes'),t('Nie','No'),t('Za mało danych','Inconclusive')].map((label,j)=>`<button class="button secondary" data-check="${i}" value="${j}">${label}</button>`).join('')}
        </div><p role="status"></p></details>`).join('')}
      <h3>${t('Zebrane dowody','Collected evidence')}</h3>
      ${latest?`<div class="pins">${chapters.map(c=>{
        const ids=c.levels.filter(id=>completed(progress,id))
        return ids.length?`<details ${ids.includes(latest.id)?'open':''}><summary>${plate(c.number)}<span>${c.number} · ${esc(chapterName(c))}</span><b>${ids.length}</b></summary>
          ${ids.map(id=>{const m=copyOf(locate(id)!);return `<article><strong>${id} · ${esc(m.evidence)}</strong><p>${esc(m.finding)}</p></article>`}).join('')}</details>`:''
      }).join('')}</div>${evidence(true,false,true)}`:evidence(true)}`)
    board.classList.add('board')
    board.querySelectorAll<HTMLButtonElement>('[data-check]').forEach(button => button.onclick = () => {
      const [,,correct,note] = visible[Number(button.dataset.check)]
      button.closest('details')!.querySelector('p')!.textContent =
        (Number(button.value) === correct ? t('Trafnie. ','Correct. ') : t('Sprawdź ponownie. ','Check again. ')) + note
    })
  })
  document.querySelector('#recap')?.addEventListener('click', () => {
    if (!latest) return
    const nextText = next ? copyOf(next).title : t('Kampania ukończona. Możesz wrócić do misji i tropów z mapy.', 'Campaign complete. You can revisit missions and leads from the map.')
    dialog(`<h2 id="dialog-title">${t('Poprzednio w śledztwie', 'Previously in the Investigation')}</h2>
      <h3>${t('Ostatnie odkrycie', 'Latest Discovery')}</h3><p>${esc(copyOf(latest).finding)}</p>
      <h3>${t('Co dalej?', 'What’s Next?')}</h3><p>${esc(nextText)}</p>`)
  })
}

let dialogSequence = 0
function dialog(html: string) {
  const element = document.createElement('dialog')
  const titleId = 'dialog-title-' + ++dialogSequence
  html = html.replace('id="dialog-title"', `id="${titleId}"`)
  element.setAttribute('aria-labelledby', titleId)
  element.innerHTML = `<form method="dialog"><button class="close" aria-label="${t('Zamknij', 'Close')}">×</button></form>${html}`
  app.append(element)
  element.addEventListener('close', () => element.remove(), { once: true })
  element.showModal()
  return element
}

function refreshSaveLabel() {
  const label = app.querySelector('#save-status')
  if (!label) return
  switch (cloud.status) {
    case 'loading': label.textContent = t('Wczytywanie zapisu', 'Loading save'); break
    case 'saving': label.textContent = t('Synchronizowanie', 'Syncing'); break
    case 'saved': label.textContent = t('Zapis w chmurze', 'Saved to cloud'); break
    case 'choice': label.textContent = t('Wybierz zapis w menu konta', 'Choose a save in the account menu'); break
    case 'offline':
      label.textContent = storedLocally ? t('Synchronizacja wstrzymana', 'Cloud sync paused')
        : t('Nie można zapisać postępu', 'Unable to save progress')
      break
    default: label.textContent = storedLocally ? t('Zapis lokalny', 'Saved locally') : t('Zapis lokalny niedostępny', 'Local saving unavailable')
  }
  const account = app.querySelector('#account')
  if (account) account.textContent = cloud.user ? t('Konto', 'Account') : t('Zaloguj się', 'Sign In')
}

function refreshAccount() {
  refreshSaveLabel()
  if (accountDialog?.open && cloud.user) renderAccount(accountDialog)
}

function showAccount() {
  checkpoint()
  accountDialog = dialog(`<h2 id="dialog-title">${t('Konto i postęp', 'Account and Progress')}</h2><div id="account-content"></div>`)
  renderAccount(accountDialog)
}

function renderAccount(element: HTMLDialogElement) {
  const content = element.querySelector<HTMLElement>('#account-content')!
  if (!cloud.configured) {
    content.textContent = t('Logowanie jest dostępne po skonfigurowaniu zapisu w chmurze. Możesz grać bez konta z zapisem w tej przeglądarce.',
      'Sign-in becomes available after cloud saves are configured. You can play as a guest and save in this browser.')
    return
  }
  const user = cloud.user
  if (!user) {
    renderSignIn(content)
    return
  }
  const choice = cloud.choice
  const summary = (copy: typeof progress) =>
    `${t('Misje', 'Missions')}: ${missions.filter(item => completed(copy, item.id)).length}/${missions.length} ·
    ${t('Rozpoczęte', 'In progress')}: ${Object.keys(copy.drafts).length}`
  content.innerHTML = `<p class="account-email">${esc(user.email ?? '')}</p>
    ${choice ? `<p>${choice.remote
      ? t('Zapis na tym urządzeniu różni się od zapisu konta. Wybierz wersję, z którą chcesz grać.',
        'This device and your account have different saves. Choose which one to continue with.')
      : t('Na koncie nie ma jeszcze zapisu. Możesz skopiować obecny postęp gościa lub zacząć nowe śledztwo na koncie.',
        'This account has no save yet. Copy your guest progress or start a new investigation on the account.')}</p>
      <div class="mode-grid">
        <button class="mode" id="keep-local"><strong>${choice.remote ? t('Użyj lokalnego zapisu', 'Use local save') : t('Skopiuj zapis gościa', 'Copy guest save')}</strong><span>${summary(progress)}</span></button>
        <button class="mode" id="keep-cloud"><strong>${choice.remote ? t('Użyj zapisu konta', 'Use account save') : t('Zacznij od początku', 'Start fresh')}</strong>${choice.remote ? `<span>${summary(choice.remote.progress)}</span>` : ''}</button>
      </div>`
      : `<p>${cloud.status === 'offline' ? t('Nie udało się połączyć z zapisem w chmurze.', 'Could not reach the cloud save.')
        : cloud.status === 'loading' ? t('Pobieranie zapisu konta…', 'Loading your account save…')
        : t('Postęp kampanii, medale, czasy, decyzje, szkice i notatki synchronizują się z kontem.',
          'Campaign progress, medals, times, choices, drafts and notes sync to your account.')}</p>`}
    <div class="actions">
      ${cloud.status === 'offline' ? `<button class="button primary" id="retry-cloud">${t('Ponów synchronizację', 'Retry Sync')}</button>` : ''}
      <button class="button secondary" id="sign-out">${t('Wyloguj się', 'Sign Out')}</button>
    </div><p class="feedback" role="status" id="account-message"></p>`
  content.querySelector('#keep-local')?.addEventListener('click', () => cloud.choose(true))
  content.querySelector('#keep-cloud')?.addEventListener('click', () => cloud.choose(false))
  content.querySelector('#retry-cloud')?.addEventListener('click', () => cloud.retry())
  const signOut = content.querySelector<HTMLButtonElement>('#sign-out')!
  signOut.addEventListener('click', async () => {
    signOut.disabled = true
    try {
      await cloud.signOut()
      element.close()
    } catch {
      signOut.disabled = false
      const message = content.querySelector('#account-message')
      if (message) message.textContent = t('Nie udało się wylogować. Spróbuj ponownie.', 'Could not sign out. Try again.')
    }
  })
}

function renderSignIn(content: HTMLElement, sentTo = '') {
  const verifying = Boolean(sentTo)
  content.innerHTML = `
    <p>${verifying ? t('Wpisz jednorazowy kod wysłany na', 'Enter the one-time code sent to') + ' ' + esc(sentTo)
      : t('Zaloguj się kodem z e-maila, żeby synchronizować grę między urządzeniami.',
        'Sign in with an email code to sync your game across devices.')}</p>
    <form class="account-form">
      <label for="auth-input">${verifying ? t('Kod logowania', 'Sign-in code') : t('Adres e-mail', 'Email address')}</label>
      ${verifying ? '<input id="auth-input" name="value" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" required>'
        : '<input id="auth-input" name="value" type="email" autocomplete="email" maxlength="254" required>'}
      <div class="actions">
        <button class="button primary">${verifying ? t('Zaloguj się', 'Sign In') : t('Wyślij kod', 'Send Code')}</button>
        ${verifying ? `<button type="button" class="button secondary" id="edit-email">${t('Zmień adres lub wyślij kod ponownie', 'Change Email or Resend Code')}</button>` : ''}
      </div>
    </form><p class="feedback" role="status" id="account-message"></p>`
  const form = content.querySelector('form')!
  const input = form.querySelector<HTMLInputElement>('input')!
  const submit = form.querySelector<HTMLButtonElement>('button')!
  const edit = content.querySelector<HTMLButtonElement>('#edit-email')
  edit?.addEventListener('click', () => {
    renderSignIn(content)
    const emailField = content.querySelector<HTMLInputElement>('input')!
    emailField.value = sentTo
    emailField.focus()
  })
  form.addEventListener('submit', async event => {
    event.preventDefault()
    submit.disabled = true
    if (edit) edit.disabled = true
    const message = content.querySelector('#account-message')!
    message.textContent = verifying ? t('Sprawdzanie kodu…', 'Checking code…') : t('Wysyłanie kodu…', 'Sending code…')
    try {
      if (verifying) await cloud.verify(sentTo, input.value.trim())
      else {
        const email = input.value.trim()
        await cloud.sendCode(email)
        if (!content.isConnected) return
        renderSignIn(content, email)
        content.querySelector('input')?.focus()
      }
    } catch {
      message.textContent = verifying ? t('Nie udało się potwierdzić kodu. Sprawdź kod lub poproś o nowy.',
        'Could not verify the code. Check it or request a new one.') : t('Nie udało się wysłać kodu. Spróbuj ponownie za chwilę.',
        'Could not send a code. Try again in a moment.')
    } finally {
      submit.disabled = false
      if (edit) edit.disabled = false
    }
  })
}

function showNotebook() {
  const pages = chapters.filter(chapter => progress.lessons[chapter.number])
  const element = dialog(`<h2 id="dialog-title">${t('Notatnik SQL', 'SQL Notebook')}</h2>
    ${pages.length ? pages.map(chapter => {
      const lesson = t(lessons, englishLessons)[chapter.number]
      return `<details class="debrief"><summary>${esc(lesson.title)}</summary><pre><code>${esc(lesson.example)}</code></pre><p>${esc(lesson.result)}</p></details>`
    }).join('') : `<p>${t('Po ukończeniu lekcji pojawią się tutaj jej przykłady.', 'Finish a lesson to add its examples here.')}</p>`}
    <label for="personal-note">${t('Moje notatki', 'My Notes')}</label>
    <textarea id="personal-note" rows="5"></textarea>`)
  const note = element.querySelector<HTMLTextAreaElement>('#personal-note')!
  note.value = progress.notebook ?? ''
  note.addEventListener('input', () => { progress.notebook = note.value; persist() })
}

function editorText(input:HTMLTextAreaElement, value:string, insert=false) {
  if (input.readOnly) return
  if (insert) input.setRangeText(value,input.selectionStart,input.selectionEnd,'end')
  else input.value=value
  input.dispatchEvent(new Event('input'))
  input.focus()
}

function labTools(key:string,source:{id:string;practice?:boolean},names:string[],input:HTMLTextAreaElement,bar:HTMLElement,steps=true){
  const add=(label:string,action:()=>void)=>{
    const b=document.createElement('button')
    b.className='text-button'
    b.textContent=label
    b.onclick=action
    bar.append(b)
  }
  add(t('Dane i relacje','Data & relations'),()=>explore(dialog,source,names,s=>editorText(input,s,true),names[0]))
  add(t('Formatuj','Format'),()=>editorText(input,formatSql(input.value)))
  add(t('Historia','History'),()=>historyDialog(dialog,key,s=>editorText(input,s)))
  if(steps)add(t('Krok po kroku','Step by step'),()=>showTrace(source,input.value))
}

function showTrace(source:{id:string;practice?:boolean},sql:string) {
  const box=dialog(`<h2 id="dialog-title">${t('Krok po kroku','Step by step')}</h2>
    <p>${t('Etapy logiczne. Ten podgląd nie zalicza zadania.','Logical steps. This preview does not submit your answer.')}</p><div class="trace"></div>`)
  box.classList.add('lab')
  trace(box,box.querySelector<HTMLElement>('.trace')!,source,sql,s=>queryError(s,sql).text)
}

interface ChapterQuestion { prompt: string; answers: string[]; correct: number; proof: string }

function chapterQuestions(): Record<string, ChapterQuestion> {
  return {
    P01: { prompt: t('Co oznacza status raportu w katalogu?', 'What does the catalogue status establish?'),
      answers: [t('Most można otworzyć.', 'The bridge can reopen.'), t('Urząd oznaczył raport jako zatwierdzony.', 'The city marked the report as approved.')], correct: 1, proof: 'P01' },
    '03': { prompt: t('Co możesz powiedzieć o Pawle na podstawie rejestru kart?', 'What does the card register establish about Paweł?'),
      answers: [t('Przypisano mu rezerwową kartę K-017.', 'The spare card K-017 was assigned to him.'), t('Osobiście otworzył sejf.', 'He personally opened the safe.')], correct: 0, proof: '03' },
    '06': { prompt: t('Co można już ustalić o Idze o 23:11?', 'What can you establish about Iga at 23:11?'),
      answers: [t('Zmieniła treść raportu.', 'She edited the report.'), t('Miała wtedy wypożyczoną kartę K-017.', 'She had K-017 on loan at that time.')], correct: 1, proof: '06' },
    D01: { prompt: t('Co potwierdza, że Sowa dostała oryginał MR-041?', 'What shows that Sowa received the original MR-041?'),
      answers: [t('Samo nazwisko adresatki w zleceniu.', 'Just the addressee on the booking.'), t('Zgodność numeru druku i plomby z protokołem odbioru.', 'Both the serial and seal match the receipt.')], correct: 1, proof: 'D01' },
    '12': { prompt: t('Co odróżnia wersję 413 od podpisanej wersji?', 'What distinguishes version 413 from the signed version?'),
      answers: [t('Zmieniono zalecenie bez zmiany pomiaru.', 'The recommendation changed while the measurement stayed the same.'), t('Lepszy pomiar uzasadnił otwarcie.', 'A better measurement justified reopening.')], correct: 0, proof: '11' },
    '15': { prompt: t('Co pozwala odróżnić sesję edycji od równoległej sesji Igi?', 'What distinguishes the edit session from Iga’s overlapping session?'),
      answers: [t('Sama godzina edycji.', 'The timestamp alone.'), t('Zgodność terminala i czasu z wpisem audytu.', 'Matching both terminal and time to the audit entry.')], correct: 1, proof: '15' },
    '18': { prompt: t('Co dokumentuje bilans z dnia podpisu?', 'What does the sign-off summary document?'),
      answers: [t('W dniu odbioru wszystkie usterki były zamknięte.', 'All defects were resolved on the sign-off date.'), t('Otwarte były usterki w dwóch kategoriach.', 'Defects remained open in two categories.')], correct: 1, proof: '18' },
    '21': { prompt: t('Co możesz stwierdzić o przerwie w zasilaniu?', 'What can you establish about the outage?'),
      answers: [t('Wyłączenie zaplanowano przed nocą zdarzenia.', 'The shutdown was scheduled before the night in question.'), t('Godzina wyłączenia dowodzi sabotażu.', 'The time of the shutdown proves sabotage.')], correct: 0, proof: '20' },
  }
}

function showQuestion(mission: Mission, quiz: ChapterQuestion, proceed: () => void) {
  const element = dialog(`<h2 id="dialog-title">${esc(quiz.prompt)}</h2><form id="deduction">
    <fieldset><legend>${t('Wybierz wniosek', 'Choose a Conclusion')}</legend>
    ${quiz.answers.map((answer, index) => `<label><input required type="radio" name="answer" value="${index}"> ${esc(answer)}</label>`).join('')}</fieldset>
    <button class="button primary">${t('Sprawdź wniosek', 'Check Conclusion')}</button></form><div role="status" id="deduction-result"></div>`)
  const form = element.querySelector<HTMLFormElement>('#deduction')!
  const result = element.querySelector('#deduction-result')!
  form.addEventListener('submit', event => {
    event.preventDefault()
    if (new FormData(form).get('answer') !== String(quiz.correct)) {
      result.textContent = t('Pomyśl, co dokładnie wynika z danych, i spróbuj jeszcze raz.', 'Think about what the data directly establishes and try again.')
      return
    }
    form.hidden = true
    const proof = copyOf(locate(quiz.proof) ?? mission)
    result.innerHTML = `<h3>${t('Dobry wniosek', 'Correct Conclusion')}</h3>
      <p><strong>${esc(proof.evidence)}</strong></p><p>${esc(proof.finding)}</p>
      ${quiz.proof !== mission.id ? `<p>${esc(copyOf(mission).finding)}</p>` : ''}
      <button class="button primary">${t('Dalej', 'Continue')}</button>`
    const button = result.querySelector('button')!
    button.focus()
    button.addEventListener('click', () => { element.close(); proceed() })
  })
}

function openLevel(mission: Mission) {
  if (mission.id === '07' && !progress.approach) return showDecision()
  if (mission.id === '13' && !progress.councilNotice) return showCouncilNotice(mission)
  const scene = scenes(progress)[mission.id]
  if (scene && !progress.seen?.includes(mission.id) && !completed(progress,mission.id) && !progress.drafts[mission.id]) {
    playScene(dialog, scene, () => {
      progress.seen = [...(progress.seen ?? []), mission.id]
      persist()
      openLevel(mission)
    })
    return
  }
  if (mission.id === 'F01') {
    showFinalReport(mission)
    return
  }
  const chapter = chapters.find(item => item.levels.includes(mission.id))
  if (chapter && !progress.lessons[chapter.number]) {
    showLesson(chapter.number, mission)
  } else {
    showMission(mission)
  }
}

function showCouncilNotice(next: Mission) {
  const element = dialog(`<h2 id="dialog-title">${t('Kiedy powiadomisz radę?', 'When Will You Notify the Council?')}</h2>
    <p>${completed(progress,'T03')
      ? t('Podpis wersji 412 został już potwierdzony. Możesz wysłać wniosek teraz lub dołączyć potwierdzenie do pełnego raportu. Obie drogi pozwalają odroczyć głosowanie.', 'The signature on 412 is verified. Request a deferral now or include the verification in the full report. Either route can defer the vote.')
      : t('Termin wniosku mija 27 listopada w południe. Możemy już zgłosić rozbieżność. Jeśli poczekamy na pełny raport, do odroczenia będzie potrzebna niezależna weryfikacja podpisu (T03).', 'The deadline is noon on 27 November. We can report the discrepancy now. Waiting for the full report requires independent signature verification (T03) to defer the vote.')}</p>
    <div class="mode-grid">
      <button class="mode" value="early">${t('Zgłoś teraz i poproś o odroczenie', 'Notify now and request a deferral')}</button>
      <button class="mode" value="late">${t('Poczekaj na pełny raport', 'Wait for the full report')}</button>
    </div>
    ${completed(progress,'T03') ? '' : `<button class="button secondary" id="verify-first">${t('Najpierw sprawdź podpis · T03','Check the signature first · T03')}</button>`}`)
  element.querySelector('#verify-first')?.addEventListener('click', () => {
    element.close()
    openLevel(locate('T03')!)
  })
  for (const button of element.querySelectorAll<HTMLButtonElement>('.mode')) {
    button.addEventListener('click', () => {
      progress.councilNotice = button.value === 'early' ? 'early' : 'late'
      persist()
      element.addEventListener('close', () => openLevel(next), { once: true })
      element.close()
    })
  }
}

function showFinalReport(mission: Mission) {
  const copy = copyOf(mission)
  if (progress.disposition) {
    const source = progress.approach === 'official' ? t('Zeznanie Igi uzupełnia zapis otwarcia sejfu o 23:15.', 'The safe log at 23:15 corroborates Iga’s testimony.')
      : progress.approach === 'wait' ? t('Po okazaniu skanu z 10:46 Iga potwierdziła nadanie przesyłki.', 'After seeing the 10:46 handoff record, Iga confirmed sending the parcel.')
      : t('Iga potwierdziła w zeznaniu to, co wcześniej powiedziała Wysockiej w cztery oczy.', 'Iga confirmed on record what she had told Wysocka in private.')
    const deferred = progress.voteDeferred ?? (progress.councilNotice === 'early' || completed(progress, 'T03'))
    const iga = progress.disposition === 'public'
      ? t('Raport wymienia Igę. Komisja prosi ją o publiczne wyjaśnienie, dlaczego wyniosła teczkę.', 'The report names Iga. She is asked to explain publicly why she removed the file.')
      : progress.disposition === 'private'
        ? t('Dane Igi pozostają w poufnym załączniku Wysockiej.', 'Iga’s details stay in Wysocka’s confidential attachment.')
        : t('Publiczny raport opiera się na niezależnie potwierdzonym podpisie. Nie wymienia Igi.', 'The public report relies on the independently verified signature and leaves Iga unnamed.')
    const element = dialog(`<h2 id="dialog-title">${t('Śledztwo zakończone', 'Investigation Complete')}</h2>
      <p>${deferred ? t('Rada odroczyła głosowanie i skierowała raport do ponownej oceny.', 'The council deferred the vote and sent the report for review.')
        : t('Rada zagłosowała za otwarciem. Po otrzymaniu oryginału urząd wstrzymał wykonanie decyzji do czasu kontroli.', 'The council voted to reopen. After receiving the original, the city suspended implementation pending a review.')}</p>
      <details class="debrief"><summary>${t('Dalsze losy Marka i Igi','What happened to Marek and Iga')}</summary>
      <p>${t('Wysocka przekazała do dalszego postępowania zapis edycji powiązany z sesją Marka Lisa.', 'Wysocka referred the edit linked to Marek Lis’s session for further investigation.')}</p>
      <p>${progress.corroborated ? t('Kontrole usterek i porównanie sesji trafiły do komisji. Marek ma wyjaśnić także podpisanie odbioru przed zakończeniem prac.', 'Inspection records and the session comparison reached the committee. Marek must also explain the early sign-off.') : t('Komisja poprosiła o dodatkową kontrolę protokołu odbioru.', 'The committee requested a separate review of the sign-off.')}</p>
      <p>${t('Sowa zabezpieczyła oryginał.', 'Sowa secured the original.')} ${progress.approach ? source : ''}</p>
      <p>${iga}</p></details><h3>${t('Kurs SQL ukończony', 'SQL Course Complete')}</h3>
      <p>${t('Od filtrowania wierszy przeszliśmy do łączenia tabel, agregacji, podzapytań i składania osi czasu z kilku rejestrów.',
        'You went from filtering rows to joining tables, aggregating data, using subqueries and building a timeline from multiple records.')}</p>
      <button class="button primary" id="final-map">${backToMap()}</button>
      <button class="button secondary" id="replay-vote">${t('Obejrzyj posiedzenie','Replay hearing')}</button>`)
    const replay = element.querySelector<HTMLButtonElement>('#replay-vote')!
    replay.onclick = () => playScene(dialog,hearing(progress),()=>replay.focus(),true)
    element.querySelector('#final-map')!.addEventListener('click', () => element.close())
    return
  }
  const claims = [
    { id: 'D01', text: t('Oryginał MR-041 odnaleziono u Marty Sowy.', 'The original MR-041 was recovered at Marta Sowa’s office.') },
    { id: '18', text: t('W chwili odbioru pozostały otwarte usterki w dwóch kategoriach.', 'Two categories of defects were still open at sign-off.') },
    { id: '09', text: t('Kopertę zaadresowano do niezależnej inspektorki.', 'The envelope was addressed to an independent inspector.') },
    { id: '23', text: t('Podpisana wersja zalecała zamknięcie, a wersja dla rady otwarcie.', 'The signed version recommended closure, while the council version recommended reopening.') },
    { id: '24', text: t('Zmiana wersji przekazanej radzie odpowiada sesji Marka Lisa.', 'The edit to the council version matches Marek Lis’s session.') },
    { id: '20', text: t('Próba zasilania była zaplanowana przed nocą zdarzenia.', 'The power test was scheduled before the night in question.') },
  ]
  const groups = [
    ['07','08','09','T02','T07','D01'], ['15','16','17','18','T05'],
    ['06','07','08','09','T02'], ['10','11','12','T03','22','23'],
    ['13','14','15','T04','22','24'], ['19','20','21','T06','T08']
  ]
  const options = (index: number) => missions.filter(item => groups[index].includes(item.id) && completed(progress, item.id))
    .map(item => `<option value="${item.id}">${esc(copyOf(item).evidence)}</option>`).join('')
  const element = dialog(`<h2 id="dialog-title">${esc(copy.title)}</h2><p>${esc(copy.scene)}</p>
    <form id="deduction">
      ${claims.map((claim, i) => `<label for="claim-${i}">${esc(claim.text)}</label>
        <select class="report-select" id="claim-${i}" name="claim-${i}" required><option value="">${t('Wybierz dowód', 'Choose evidence')}</option>${options(i)}</select><small role="status" id="error-${i}"></small>`).join('')}
      <fieldset><legend>${t('Czy wiadomo, kto fizycznie używał klawiatury?', 'Do we know who physically used the keyboard?')}</legend>
      <label><input type="radio" name="certainty" value="yes" required> ${t('Tak, wystarczy nazwisko przy sesji.', 'Yes, the name on the session is enough.')}</label>
      <label><input type="radio" name="certainty" value="no" required> ${t('Nie. Znamy sesję, ale nie wiemy, kto siedział przy komputerze.', 'No. The session is known, the person still needs corroboration.')}</label></fieldset>
      <fieldset><legend>${t('Kto pozna rolę Igi?', 'Who will learn about Iga’s role?')}</legend>
      <label><input type="radio" name="disposition" value="public" required> ${t('Ujawnij w raporcie publicznym', 'Disclose it in the public report')}</label>
      <label><input type="radio" name="disposition" value="private" required> ${t('Przekaż tylko Wysockiej', 'Disclose it only to Wysocka')}</label>
      <label><input type="radio" name="disposition" value="verified" required ${completed(progress, 'T03') ? '' : 'disabled'}> ${t('Oprzyj raport na zweryfikowanym podpisie (trop T03)', 'Use the independently verified signature (lead T03)')}</label></fieldset>
      <button class="button secondary" id="report-hint" type="button">${t('Pokaż podpowiedź', 'Reveal Hint')}</button>
      <button class="button primary">${t('Złóż raport', 'Submit Report')}</button>
    </form><p role="status" id="deduction-result"></p>`)
  const form = element.querySelector<HTMLFormElement>('form#deduction')!
  const result = element.querySelector('#deduction-result')!
  const start = performance.now()
  let usedHint = false
  element.querySelector('#report-hint')!.addEventListener('click', () => {
    usedHint = true
    result.textContent = t('Sprawdź plombę i bilans usterek. Szukaj zlecenia z nazwiskiem odbiorcy, zestawienia dwóch zaleceń, pełnego łańcucha edycji i wpisu próby w grafiku.',
      'Check the seal and defect totals. Look for the booking that names the recipient, the comparison of both recommendations, the complete edit chain and the scheduled test entry.')
  })
  form.addEventListener('submit', event => {
    event.preventDefault()
    const data = new FormData(form)
    if (data.get('certainty') !== 'no') {
      result.textContent = t('Sesja identyfikuje zalogowane konto. Co wyklucza użycie niezablokowanego terminala przez inną osobę?', 'A session identifies a login. What rules out someone else using an unlocked terminal?')
      return
    }
    let first: HTMLSelectElement | undefined
    claims.forEach((claim, i) => {
      const field = form.querySelector<HTMLSelectElement>('#claim-' + i)!
      const wrong = field.value !== claim.id
      field.setAttribute('aria-invalid', String(wrong))
      field.setAttribute('aria-describedby', 'error-' + i)
      form.querySelector('#error-' + i)!.textContent = wrong
        ? t('Ten dowód nie wystarcza do potwierdzenia wniosku.','This record alone does not establish this claim.') : ''
      if (wrong && !first) first = field
    })
    if (first) {
      result.textContent = t('Popraw oznaczone wnioski. Pozostałe odpowiedzi zachowaliśmy.', 'Review the marked claims. Your other choices have been kept.')
      first.focus()
      return
    }
    progress.corroborated = completed(progress,'T04') && completed(progress,'T05')
    progress.disposition = data.get('disposition') as NonNullable<typeof progress.disposition>
    progress.voteDeferred = progress.councilNotice === 'early' || completed(progress, 'T03')
    recordTime(progress, mission.id, usedHint ? 'silver' : 'gold', performance.now() - start)
    persist()
    element.addEventListener('close', () => {
      showMap()
      playScene(dialog, hearing(progress), () => showFinalReport(mission), true)
    }, { once: true })
    element.close()
  })
}

function mini(parent:Element,n:string,sql:string,error=''){
  const m=micro(n,sql,error)
  const detail=document.createElement('details')
  detail.className='debrief'
  detail.innerHTML=`<summary>${t('Krótka lekcja','Quick lesson')} · ${esc(m.title)}</summary><p>${esc(m.body)}</p><pre>${esc(m.example)}</pre>`
  parent.append(detail)
}

function showSkills(){
  const study=progress.study
  const next=suggest(study)
  const topics=t(['Filtrowanie','Sortowanie','Łączenie tabel','Grupowanie','Porównanie wersji','Brak dopasowania','Podzapytania','Łączenie wyników','Weryfikacja dowodu'],
    ['Filters','Sorting','Joins','Grouping','Comparing versions','Unmatched rows','Subqueries','Combining results','Evidence checks'])
  const reason=t(['Spróbuj ponownie','Przećwicz temat z misji','Czas na powtórkę','Dokończ zapisane ćwiczenie','Kolejny krok','Zacznij tutaj'],
    ['Retry a challenge','Practise a mission topic','Time to review','Resume your draft','Next step','Start here'])[next.rank]
  const labels=t(['Przewidź','Uzupełnij','Napraw','Napisz samodzielnie'],['Predict','Fill in','Debug','Write SQL'])
  const box=dialog(`<h2 id="dialog-title">${t('Moje umiejętności','My skills')}</h2>
    ${next.rank<5||!Object.keys(study).length?`<p>${reason} · ${topics[+next.n]}</p>
    <button class="button primary" id="review">${labels[studyModes.indexOf(next.mode)]} →</button>`:
    `<p>${t('Nie masz zaległych powtórek.','No reviews due.')}</p>`}
    <p class="muted">${t('Pasek pokazuje ukończone ćwiczenia. Powtórki są dobrowolne i nie zmieniają medali.','Bars show completed exercises. Reviews are optional and do not affect medals.')}</p>
    ${chapters.map(({number:n,levels})=>{
      const count=studyModes.filter(m=>study[n+'/'+m]?.done).length
      const won=levels.filter(id=>progress.times[id]?.gold||progress.times[id]?.silver).length
      return `<button class="skill-row" data-study="${n}"><span>${n} · ${topics[+n]}<small>${t('Zaliczone misje','Solved missions')} · ${won}</small></span><progress max="4" value="${count}"></progress>${count}/4</button>`
    }).join('')}`)
  const open=(n:string,m:StudyMode)=>{box.close();showLesson(n,undefined,m)}
  box.querySelector('#review')?.addEventListener('click',()=>open(next.n,next.mode))
  box.querySelectorAll<HTMLButtonElement>('[data-study]').forEach(b=>b.onclick=()=>{
    const n=b.dataset.study!
    open(n,studyModes.find(m=>study[n+'/'+m]?.retry)??studyModes.find(m=>!study[n+'/'+m]?.done)??'solo')
  })
}

function showLesson(chapterNumber: string, mission?: Mission,review?:StudyMode,fromAcademy=false) {
  const lesson = t(lessons, englishLessons)[chapterNumber]
  const chapter = chapters.find(item => item.number === chapterNumber)
  if (!lesson || !chapter) return
  const exercise = practices[chapterNumber]
  const element = dialog(`<p class="eyebrow">${esc(chapterName(chapter).toUpperCase())} · ${t('LEKCJA SQL', 'SQL LESSON')}</p>
    <h2 id="dialog-title">${esc(lesson.title)}</h2>
    <div class="lab-nav lesson-nav"></div>
    <section class="lesson-page"><p>${esc(lesson.intro)}</p>
      <div class="lesson-example"><h3>${t('Przykład z biblioteki','Library example')}</h3><pre><code>${esc(lesson.example)}</code></pre></div>
      <p>${esc(lesson.result)}</p></section>
    <section class="lesson-page"><ol class="lesson-steps">${lesson.steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ol>
      <pre class="syntax-example">${esc(lesson.example)}</pre></section>
    <section class="lesson-page lesson-practice">
      <label for="example-sql">${t('Zmień przykład i sprawdź, jak zmienią się dane.', 'Edit the example and see how the data changes.')}</label>
      <textarea id="example-sql" rows="6" spellcheck="false">${esc(lesson.example)}</textarea>
      <div class="actions"><button class="button primary" id="example-run">${t('Uruchom krok po kroku','Run step by step')}</button>
      <button class="button secondary" id="example-reset">${t('Przywróć przykład','Restore example')}</button></div>
      <div class="actions" id="example-tools"></div><div class="trace"></div>
    </section>
    ${exercise ? `<section class="lesson-page lesson-practice">
      <h3>${t('Spróbuj samodzielnie', 'Try It Yourself')}</h3>
      <div class="drill-modes"></div>
      <div id="prediction"></div>
      <div id="writing">
      <p id="practice-goal"></p>
      <p class="muted">${t('Ćwiczenie jest opcjonalne. Nie ma licznika i nie wpływa na medale.', 'Optional practice. There is no timer and it does not affect medals.')}</p>
      <ul class="practice-schema">${exercise.tables.map(name =>
        `<li><code>${name} (${practiceTables[name].columns.join(', ')})</code></li>`).join('')}</ul>
      <label for="practice-sql">${t('Zapytanie SQL', 'SQL Query')}</label>
      <textarea id="practice-sql" rows="4" spellcheck="false" autocapitalize="off"></textarea>
      <div class="actions"><button class="button secondary" id="practice-run">${t('Sprawdź zapytanie', 'Check Query')}</button>
        <button class="button secondary" id="practice-reset">${t('Przywróć przykład', 'Restore starter')}</button></div>
      <div class="actions" id="practice-tools"></div>
      <div class="feedback" id="practice-feedback" role="status"></div>
      <div id="practice-results"></div>
      </div>
    </section>` : ''}
    <div class="actions lesson-footer"><button class="button secondary" id="lesson-back">${t('Wstecz','Back')}</button>
    <button class="button primary" id="lesson-forward">${t('Dalej','Next')}</button>
    <button class="button secondary" id="lesson-next">${mission ? t('Rozpocznij misję', 'Start Mission') : backToMap()}</button></div>`)
  element.classList.add('lesson-dialog')
  const pages=Array.from(element.querySelectorAll<HTMLElement>('.lesson-page'))
  const nav=element.querySelector('.lesson-nav')!
  const back=element.querySelector<HTMLButtonElement>('#lesson-back')!
  const forward=element.querySelector<HTMLButtonElement>('#lesson-forward')!
  const example=element.querySelector<HTMLTextAreaElement>('#example-sql')!
  const output=element.querySelector<HTMLElement>('.trace')!
  const source={id:chapterNumber,practice:true}
  const key='example'+chapterNumber
  let cancel:(()=>void)|undefined
  const runExample=()=>{
    cancel?.()
    const sql=example.value
    cancel=trace(element,output,source,sql,s=>queryError(s,sql).text,count=>remember(key,{sql,count}))
  }
  example.oninput=()=>{ cancel?.(); output.replaceChildren() }
  element.querySelector<HTMLButtonElement>('#example-run')!.onclick=runExample
  element.querySelector<HTMLButtonElement>('#example-reset')!.onclick=()=>{example.value=lesson.example;runExample()}
  labTools(key,source,exercise.tables,example,element.querySelector('#example-tools')!,false)
  let page=0
  function select(index:number){
    page=index
    pages.forEach((section,j)=>{section.hidden=j!==index;nav.children[j].setAttribute('aria-pressed',String(j===index))})
    back.disabled=index===0
    forward.hidden=index===pages.length-1
    element.scrollTop=0
    if(index===2&&!output.childElementCount)runExample()
  }
  t(['Cel','Składnia','Eksperyment','Ćwiczenia'],['Goal','Syntax','Experiment','Practice']).forEach((label,i)=>{
    const b=document.createElement('button')
    b.className='button secondary'
    b.textContent=(i+1)+' · '+label
    b.onclick=()=>select(i)
    nav.append(b)
  })
  back.onclick=()=>select(page-1)
  forward.onclick=()=>select(page+1)
  select(review?3:0)
  if (exercise) bindPractice(element, chapterNumber,review)
  if(fromAcademy)element.querySelector('#lesson-next')!.textContent=t('Wróć do akademii','Back to academy')
  element.querySelector('#lesson-next')!.addEventListener('click', () => {
    progress.lessons[chapterNumber] = true
    persist()
    if (mission) element.addEventListener('close', () => showMission(mission), { once: true })
    if(fromAcademy)element.addEventListener('close',academy,{once:true})
    element.close()
  })
}

function showDecision() {
  const element = dialog(`<p class="eyebrow">${t('PO ROZMOWIE Z OCHRONIARZEM', 'AFTER SPEAKING TO THE GUARD')}</p><h2 id="dialog-title">${t('Jak podejdziesz do Igi?', 'How Will You Approach Iga?')}</h2>
    <p>${t('Jej nazwisko pojawiło się w rejestrze wypożyczeń. Wybierz, jak zaczniesz rozmowę.', 'Her name came up in the loan register. Decide how to start the conversation.')}</p>
    <div class="mode-grid">
      <button class="mode" data-choice="private"><strong>${t('W cztery oczy', 'Speak Privately')}</strong><span>${t('Zapytaj o kopertę bez formalnego wezwania.', 'Ask about the envelope informally.')}</span></button>
      <button class="mode" data-choice="official"><strong>${t('Oficjalne wezwanie', 'Formal Interview')}</strong><span>${t('Zdobądź zeznanie i sprawdź dziennik sejfu w T07.', 'Get a signed statement and check the safe log in T07.')}</span></button>
      <button class="mode" data-choice="wait"><strong>${t('Najpierw dowody','Evidence first')}</strong><span>${t('Przed rozmową potwierdź przekazanie koperty w T02.','Confirm the handoff in T02 before interviewing her.')}</span></button>
    </div><div id="decision-result" aria-live="polite"></div>`)
  for (const button of element.querySelectorAll<HTMLButtonElement>('[data-choice]')) {
    button.addEventListener('click', () => {
      progress.approach = button.dataset.choice as NonNullable<typeof progress.approach>
      persist()
      for (const button of element.querySelectorAll<HTMLButtonElement>('[data-choice]')) button.disabled = true
      const result = progress.approach === 'wait' ? t('Wrócimy do Igi ze skanem przekazania.','We’ll return with the handoff scan.') : progress.approach === 'private'
        ? t('Iga zgadza się porozmawiać bez protokołu.',
          'Iga agrees to speak off the record.')
        : t('Iga potwierdza, że nadała przesyłkę KOP-041. W aktach zapisano podpisane zeznanie.',
          'Iga confirms she sent parcel KOP-041. You add her signed statement to the file.')
      const outcome = element.querySelector('#decision-result')!
      const next = locate('07')
      outcome.innerHTML = `<p>${esc(result)}</p>${next ? `<button class="button primary">${t('Podejmij trop koperty', 'Follow the Envelope')}</button>` : ''}`
      let proceed = showMap
      outcome.querySelector('button')?.addEventListener('click', () => {
        if (next) proceed = () => openLevel(next)
        element.close()
      })
      element.addEventListener('close', () => proceed(), { once: true })
    })
  }
}

function envelopeRoute() {
  const stops: [string, string, string][] = [
    ['07', '25.11 · 23:46', t('Archiwum · zarejestrowano zlecenie', 'Archive · booking created')],
    ['08', '26.11 · 08:05', t('Sortownia · przyjęcie koperty', 'Sorting depot · arrival')],
    ['08', '26.11 · 08:52', t('Sortownia · wydanie koperty', 'Sorting depot · release')],
    ['T02', '26.11 · 10:46', t('Biuro · odnotowano przekazanie', 'Office · handoff recorded')],
  ]
  return `<ol class="parcel-route">${stops.filter(([id]) => completed(progress, id))
    .map(([, time, label]) => `<li><small>${time}</small><span>${label}</span></li>`).join('')}</ol>
    ${completed(progress, '09') ? `<p class="muted">${t('Adresatka w zleceniu', 'Named recipient')}: Marta Sowa</p>` : ''}`
}

function evidence(detailed = false, showRoute = false,extraOnly=false) {
  const items = missions.filter(mission => completed(progress, mission.id))
  const extra = progress.approach === 'private' ? t('Prywatna notatka Igi', 'Note from Iga’s private interview') :
    progress.approach === 'wait' ? (completed(progress,'10') ? t('Iga potwierdza nadanie po okazaniu skanu','Iga confirms dispatch after seeing the scan') : t('Rozmowa po sprawdzeniu przesyłki','Interview after checking shipment')) :
    progress.approach ? t('Podpisane zeznanie Igi', 'Iga’s signed statement') : ''
  if(extraOnly)return extra?`<p class="eyebrow">${extra}</p>`:''
  return items.length ? `<ul class="evidence-list">${items.map(item => {
    const copy = copyOf(item)
    return detailed
      ? `<li><strong>${esc(copy.evidence)}</strong><p>${esc(copy.finding)}</p></li>`
      : `<li>${esc(copy.evidence)}</li>`
  }).join('')}${extra ? `<li>${extra}</li>` : ''}</ul>${showRoute && completed(progress, '07') ? `<h3>${t('Trasa koperty', 'Envelope Route')}</h3>${envelopeRoute()}` : ''}` :
    `<p class="muted">${t('Pierwszy dowód pojawi się tu po zaliczeniu misji.', 'Your first piece of evidence will appear here after you complete a mission.')}</p>`
}

const editorTheme = EditorView.theme({
  '&': { height:'100%', backgroundColor: '#151813', color: '#f3edde' },
  '.cm-content': { fontFamily: 'Consolas, monospace', padding: '14px 0', caretColor: '#f2c881' },
  '.cm-gutters': { backgroundColor: '#181b16', color: '#a7a795', border: 'none' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: '#22261e' },
  '&.cm-focused': { outline: '2px solid #e5be83', outlineOffset: '-2px' },
}, { dark: true })

function elapsed(current: Attempt) {
  return current.elapsed + (current.started === null ? 0 : performance.now() - current.started)
}

function checkpoint() {
  if (!attempt || attempt.complete) return
  const { mission, sql, hints, solution } = attempt
  progress.drafts[mission.id] = { sql, hints, solution, elapsed: elapsed(attempt) }
  persist()
}

function updateClock() {
  const display = document.querySelector('#timer')
  if (display && attempt) display.textContent = formatTime(elapsed(attempt))
}

document.addEventListener('visibilitychange', () => {
  if (!attempt || attempt.complete) return
  if (document.hidden) {
    attempt.elapsed = elapsed(attempt)
    attempt.started = null
    checkpoint()
  } else if (attempt.started === null && !app.querySelector('.brief-card[open]')) {
    attempt.started = performance.now()
  }
  updateClock()
})
window.addEventListener('pagehide', checkpoint)

let evidenceExpanded = layout.files
const evidenceToggleLabel = () => evidenceExpanded ? t('Schowaj akta', 'Hide case file') : t('Pokaż akta', 'Show case file')

function storyTime(id: string) {
  const chapter = chapters.find(item => item.levels.includes(id))?.number
  if (['08','09','T02'].includes(id)) return '26 XI · 11:10'
  if (id === 'D01') return '26 XI · 11:18'
  if (id === 'T07') return '26 XI · 11:12'
  if (id === 'T03') return '26 XI · 12:45'
  if (id === '12') return '26 XI · 12:30'
  return ['26 XI · 02:04','26 XI · 02:18','26 XI · 03:10','26 XI · 07:34','26 XI · 11:42',
    '26 XI · 14:15','26 XI · 16:40','26 XI · 19:10','27 XI · 09:00'][Number(chapter)]
}

const investigationGoals: Record<string,[string,string]> = {
  '16':['Co zgłoszono na moście BR-01 przed podpisaniem protokołu 81? Podaj numer, kategorię i datę wykrycia każdej usterki.', 'What was reported on bridge BR-01 before sign-off 81? List each defect ID, category and discovery date.'],
  '17':['Które usterki pozostawały otwarte w chwili podpisania protokołu 81? Do numeru i kategorii dodaj datę zamknięcia.', 'Which defects were open at sign-off 81? Give the ID, category and resolution date.'],
  '18':['Ile usterek każdego rodzaju było otwartych przy odbiorze 81? Ułóż kategorie alfabetycznie i podaj liczby.', 'How many defects of each kind were open at sign-off 81? List categories alphabetically with counts.'],
  '21':['Ułóż oś czasu od wejścia K-017 do archiwum 25 XI o 23:11 (ENTRY) przez oba zdarzenia zasilania z planu 31 po odbiór i doręczenie koperty 41 (pickup, handoff). Pokaż czas i typ, w tej kolejności.', 'Build a timeline from the 25 November 23:11 archive entry by K-017 (ENTRY), through both power events on schedule 31, to pickup and handoff of envelope 41. Show time and event type, in that order.'],
  '22':['Co przeczytają radni o moście BR-01? Ustal identyfikator dokumentu z agendy, numer wersji i zalecenie.', 'What will the council read about bridge BR-01? Find the agenda document ID, version number and recommendation.'],
  '23':['Porównaj zalecenia wersji 412 i 413. Przy każdym podaj najpierw identyfikator wersji.', 'Compare recommendations for 412 and 413. Put the version ID first in each row.'],
  '24':['Połącz załącznik BR-01 z osobą przypisaną do sesji edycji. Pokaż kolejno numery wersji z agendy, wpisu edycji i sesji oraz imię i nazwisko.', 'Trace the BR-01 attachment to the employee assigned to the editing session. Show the version, edit and session IDs, then the full name.']
}

function showBriefing(current:Attempt,first:boolean){
  const {mission}=current
  const copy=copyOf(mission)
  const chapter=chapters.find(c=>c.levels.includes(mission.id))!
  current.elapsed=elapsed(current)
  current.started=null
  updateClock()
  const box=dialog(`<div class="brief-art">${plate(chapter.number)}</div>
    <div class="brief-body">
      <p class="eyebrow">${t('AKTA SPRAWY','CASE FILE')} MR-041 · ${mission.id.startsWith('T')?t('TROP','LEAD'):t('MISJA','MISSION')} ${mission.id}</p>
      <h2 id="dialog-title">${esc(copy.title)}</h2>
      <p>${esc(copy.scene)}</p>
      <div class="brief-target"><strong>${t('Twój cel','Your goal')}</strong>
        <p>${esc(t(...briefingGoals[mission.id]))}</p></div>
      <button class="button primary" autofocus>${first?t('Rozpocznij analizę','Start analysis'):t('Wróć do misji','Back to mission')} →</button>
    </div>`)
  box.classList.add('brief-card')
  const start=box.querySelector<HTMLButtonElement>('.primary')!
  start.onclick=()=>box.close()
  box.addEventListener('close',()=>{
    if(attempt!==current || current.complete)return
    current.started=document.hidden?null:performance.now()
    if(first)checkpoint()
    editor?.focus()
  },{once:true})
}

function showMission(mission: Mission, snapshot?: Attempt, restarting=false) {
  const first=!restarting&&!snapshot&&!progress.drafts[mission.id]&&!completed(progress,mission.id)
  const copy = copyOf(mission)
  const goal = investigationGoals[mission.id]
  shell('mission', `
    <main class="wrap mission" tabindex="-1">
      <div class="mission-heading">${plate(chapters.find(c=>c.levels.includes(mission.id))!.number)}<div><p class="eyebrow">${storyTime(mission.id)} · ${t('MISJA', 'MISSION')} ${mission.id}</p><h1>${esc(copy.title)}</h1></div>
      <div class="mission-tools">
      <button class="button secondary" id="focus-mode" aria-pressed="false">${t('Tryb skupienia','Focus mode')}</button>
      <div class="clock"><span>${t('Czas próby', 'Elapsed Time')}</span><time id="timer">00:00</time></div></div></div>
      <div class="workspace" data-file-open="${evidenceExpanded}">
        <div class="stack">
          <section class="panel brief"><div class="brief-head"><h2>${t('Odprawa', 'Briefing')}</h2><button class="text-button" id="read-brief">${t('Otwórz kartę','Open briefing')}</button></div><p>${esc(copy.scene)}</p><h3>${t('Zadanie', 'Objective')}</h3><p>${esc(goal ? t(...goal) : copy.objective)}</p>
            ${goal ? `<details class="debrief"><summary>${t('Dokładne polecenie SQL · bez utraty złota','SQL instructions · keep your gold')}</summary>
              <p>${esc(copy.objective)}</p></details>` : ''}
            <details class="hint-panel" id="help">
              <summary>💡 ${t('Podpowiedzi', 'Hints')}</summary>
              <p class="muted" id="hint-status" role="status"></p>
              <ol class="hint-list" id="hints" aria-live="polite"></ol>
              <button class="button secondary hint-button" id="hint">${t('Odsłoń podpowiedź', 'Reveal Hint')} <span></span></button>
              <button class="button secondary hint-button" id="solution" hidden>${t('Pokaż rozwiązanie z wyjaśnieniem', 'Show Explained Solution')}</button>
              <div id="solution-notes" hidden>
                <pre tabindex="0"><code>${esc(mission.answer.replace(/ (FROM|JOIN|WHERE|ORDER BY|LIMIT) /g, '\n$1 '))}</code></pre>
                <ul>${notesFor(mission.id).map(note => `<li>${esc(note)}</li>`).join('')}</ul>
                <button class="button secondary hint-button" id="load-solution">${t('Wstaw do edytora', 'Load into Editor')}</button>
                <button class="button secondary" id="trace-solution">${t('Rozwiązanie krok po kroku', 'Solution step by step')}</button>
              </div>
            </details>
          </section>
          <section class="panel schema"><h2>${t('Tabele', 'Tables')}</h2>
            ${t('', '<p class="muted">Some values in the city’s database are in Polish. Use the original values in your SQL.</p>')}
            ${mission.tables.map(name => `<button class="schema-link" data-preview="${name}">${name}</button>`).join('')}
            <div class="actions"><button class="button secondary" id="relations">${t('Mapa powiązań', 'Table Relationships')}</button>
            <button class="button secondary" id="notebook">${t('Notatnik SQL', 'SQL Notebook')}</button></div>
          </section>
        </div>
        <div class="stack">
          <section class="panel console"><div class="editor-heading"><h2>${t('Edytor SQL', 'SQL Editor')}</h2><small>${t('↑ ↓ wybór · Tab uzupełnia','↑ ↓ select · Tab completes')}</small></div><div id="editor"></div>
            <div class="actions"><button class="button primary" id="run" aria-keyshortcuts="Control+Enter Meta+Enter">${t('Uruchom SQL', 'Run SQL')}</button><kbd>Ctrl / ⌘ + Enter</kbd>
              <button class="text-button" id="restart">${t('Zacznij próbę od nowa', 'Restart Attempt')}</button></div>
            <div class="actions sql-tools"><button class="text-button" id="steps">${t('Krok po kroku','Step by step')}</button>
              <button class="text-button" id="format">${t('Formatuj SQL','Format SQL')}</button>
              <button class="text-button" id="history">${t('Historia','History')}</button></div>
          </section>
          <section class="panel results"><h2>${t('Wynik zapytania', 'Query Results')}</h2><div id="feedback" class="feedback" role="status"></div><div id="results"><p class="muted">${t('Uruchom zapytanie, aby zobaczyć dane.', 'Run a query to see the data.')}</p></div></section>
        </div>
        <div class="file-slot">
          <button class="file-toggle" id="toggle-evidence" type="button" aria-label="${evidenceToggleLabel()}" title="${evidenceToggleLabel()}" aria-expanded="${evidenceExpanded}" aria-controls="file-content"><span aria-hidden="true">▤</span></button>
          <div class="file-clip" id="file-content" ${evidenceExpanded ? '' : 'inert'}><section class="panel evidence"><h2>${t('Akta sprawy', 'Case File')}</h2>
          <div id="evidence">${evidence(false, parcelMission(mission.id))}</div></section></div>
        </div>
      </div>
    </main>`)
  attempt = { ...(snapshot ?? progress.drafts[mission.id] ?? { sql: '', elapsed: 0, hints: 0, solution: false }),
    mission, started: first || document.hidden || snapshot?.complete ? null : performance.now(), complete: snapshot?.complete ?? false }
  const workspace=document.querySelector<HTMLElement>('.workspace')!
  const focusMode=document.querySelector<HTMLButtonElement>('#focus-mode')!
  releaseLayout=bindLayout(workspace)
  focusMode.onclick=()=>{
    const active=workspace.classList.toggle('focused')
    focusMode.setAttribute('aria-pressed',String(active))
    focusMode.textContent=active?t('Pokaż panele','Show panels'):t('Tryb skupienia','Focus mode')
    editor?.focus()
  }
  if(layout.focus)focusMode.click()
  focusMode.addEventListener('click',()=>{layout.focus=workspace.classList.contains('focused');saveLayout()})
  const toggle = document.querySelector<HTMLButtonElement>('#toggle-evidence')!
  toggle.addEventListener('click', () => {
    evidenceExpanded = !evidenceExpanded
    layout.files=evidenceExpanded
    saveLayout()
    toggle.setAttribute('aria-expanded', String(evidenceExpanded))
    toggle.setAttribute('aria-label', evidenceToggleLabel())
    toggle.title = evidenceToggleLabel()
    document.querySelector<HTMLElement>('.workspace')!.dataset.fileOpen = String(evidenceExpanded)
    document.querySelector<HTMLElement>('#file-content')!.inert = !evidenceExpanded
  })
  updateClock()
  if (!attempt.complete) clock = window.setInterval(updateClock, 200)
  editor = new EditorView({
    parent: document.querySelector('#editor')!,
    doc: attempt.sql,
    extensions: [
      basicSetup, editorTheme, EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': t('Zapytanie SQL', 'SQL query'), spellcheck: 'false' }),
      sql({ dialect: SQLite, schema: Object.fromEntries(mission.tables.map(name => [name, tables[name].columns])) }),
      editorKeys(),
      EditorView.updateListener.of(update => {
        if (!update.docChanged || !attempt || attempt.complete) return
        attempt.sql = update.state.doc.toString()
        checkpoint()
        // Stale diagnostic ranges are not helpful after an edit.
        queueMicrotask(() => {
          if (editor === update.view && !attempt?.complete) editor.dispatch(setDiagnostics(editor.state, []))
        })
      }),
    ],
  })
  document.querySelector('#run')!.addEventListener('click', runSql)
  bindRunShortcut(document.querySelector<HTMLElement>('main.mission')!, runSql)
  document.querySelector('#notebook')!.addEventListener('click', showNotebook)
  const source={id:mission.id}
  const change=(value:string,insert=false)=>{
    if(!editor||attempt?.complete||worker)return
    const range=editor.state.selection.main
    const from=insert?range.from:0
    editor.dispatch({changes:{from,to:insert?range.to:editor.state.doc.length,insert:value},selection:{anchor:from+value.length}})
    editor.focus()
  }
  const browse=(name?:string)=>explore(dialog,source,mission.tables,s=>change(s,true),name)
  document.querySelector('#steps')!.addEventListener('click',()=>showTrace(source,editor!.state.doc.toString()))
  document.querySelector('#format')!.addEventListener('click',()=>change(formatSql(editor!.state.doc.toString())))
  document.querySelector('#history')!.addEventListener('click',()=>historyDialog(dialog,mission.id,attempt?.complete?undefined:s=>change(s)))
  document.querySelector('#relations')!.addEventListener('click', () => browse())
  for (const button of app.querySelectorAll<HTMLButtonElement>('[data-preview]')) {
    button.addEventListener('click', () => browse(button.dataset.preview!))
  }
  const hintButton = document.querySelector<HTMLButtonElement>('#hint')!
  const solutionButton = document.querySelector<HTMLButtonElement>('#solution')!
  const restart = document.querySelector<HTMLButtonElement>('#restart')!
  function updateHints() {
    if (!attempt) return
    const eligibleForGold = !attempt.hints && !attempt.solution
    document.querySelector('#hint-status')!.textContent = eligibleForGold
      ? t('Odsłonięcie pierwszej podpowiedzi oznacza srebro w tej próbie.', 'Revealing the first hint makes this a silver attempt.')
      : t('Za poprawny wynik w tej próbie zdobędziesz srebro.', 'A correct result in this attempt earns silver.')
    document.querySelector('#hints')!.innerHTML = copy.hints.slice(0, attempt.hints)
      .map(hint => `<li>${esc(hint)}</li>`).join('')
    hintButton.querySelector('span')!.textContent = attempt.hints + '/' + copy.hints.length
    hintButton.hidden = attempt.hints >= copy.hints.length
    solutionButton.hidden = attempt.hints < copy.hints.length || attempt.solution
    document.querySelector<HTMLElement>('#solution-notes')!.hidden = !attempt.solution
  }
  document.querySelector<HTMLDetailsElement>('#help')!.open = attempt.hints > 0 || attempt.solution
  updateHints()
  if (snapshot?.lastReply) {
    const reply = snapshot.lastReply
    if ('error' in reply) reportError(reply.error, snapshot.sql)
    else {
      showResults(document.querySelector('#results')!, reply)
      if (snapshot.complete) showCompletion(attempt)
      else {
        const feedback = document.querySelector('#feedback')!
        feedback.className = 'feedback notice'
        feedback.textContent = resultFeedback(reply, snapshot.sql, mission.answer)
      }
    }
  }
  hintButton.addEventListener('click', () => {
    if (!attempt || attempt.complete || attempt.hints >= copy.hints.length) return
    attempt.hints++
    checkpoint()
    updateHints()
    if (hintButton.hidden) solutionButton.focus()
  })
  solutionButton.addEventListener('click', () => {
    if (!attempt || attempt.complete) return
    attempt.solution = true
    checkpoint()
    updateHints()
    document.querySelector<HTMLElement>('#solution-notes pre')!.focus()
  })
  document.querySelector('#trace-solution')!.addEventListener('click',()=>showTrace(source,mission.answer))
  document.querySelector('#load-solution')!.addEventListener('click', () => {
    if (!editor || !attempt?.solution || attempt.complete) return
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: mission.answer } })
    editor.focus()
  })
  restart.addEventListener('click', () => {
    const confirmation = dialog(`<h2 id="dialog-title">${t('Zacząć próbę od nowa?', 'Restart This Attempt?')}</h2>
      <p>${t('Zaczynasz od pustego edytora, bez odsłoniętych podpowiedzi i z nowym czasem. Zdobyte medale pozostaną w aktach.',
        'You will start with a blank editor, no revealed hints and a fresh timer. Any medals you have earned stay on the map.')}</p>
      <button class="button primary" id="confirm-restart">${t('Rozpocznij nową próbę', 'Start a New Attempt')}</button>`)
    confirmation.querySelector('#confirm-restart')!.addEventListener('click', () => {
      attempt = undefined
      delete progress.drafts[mission.id]
      persist()
      confirmation.close()
      showMission(mission,undefined,true)
    })
  })
  const current=attempt
  document.querySelector('#read-brief')!.addEventListener('click',()=>showBriefing(current,false))
  if(first)showBriefing(current,true)
}

function queryError(message: string, input = '') {
  const englishErrors: Record<string, string> = {
    'Nieznana misja.': 'Unknown mission.',
    'Wpisz jedno zapytanie odczytu rozpoczynające się od SELECT lub WITH.': 'Enter one read-only query beginning with SELECT or WITH.',
    'Wpisz zapytanie SELECT lub WITH.': 'Enter a SELECT or WITH query.',
    'Wpisz zapytanie SQL.': 'Enter a SQL query.',
    'Zapytanie musi zwracać dane i działać w trybie odczytu.': 'The query must return data and run in read-only mode.',
    'Za dużo wierszy. Zawęź zapytanie do maksymalnie 250 wyników.': 'Too many rows. Narrow the query to at most 250 results.',
    'W jednej próbie użyj jednego zapytania.': 'Run one query at a time.',
  }
  let text = t(message, englishErrors[message] ?? message)
  const near = message.match(/near "([^"]+)": syntax error/i)
  const unknown = message.match(/no such (table|column): (.+)/i)
  const token = near?.[1] ?? unknown?.[2]
  if (near) text = t(`Sprawdź składnię w pobliżu „${near[1]}”.`, `Check the syntax near “${near[1]}”.`)
  if (unknown) text = t(
    `${unknown[1] === 'table' ? 'Nieznana tabela' : 'Nieznana kolumna'} „${unknown[2]}”. Sprawdź listę tabel.`,
    `Unknown ${unknown[1]} “${unknown[2]}”. Check the table list.`)
  if (token?.toUpperCase() === 'SELEC') text += t(' Czy chodziło Ci o SELECT?', ' Did you mean SELECT?')
  if (/incomplete input/i.test(message)) text = t('Zapytanie wygląda na niedokończone. Sprawdź jego końcówkę.',
    'The query looks incomplete. Check the end of the statement.')
  const tip = diagnose(input, message)
  return { text: tip ? text + ' ' + tip : text, token }
}

function reportError(message: string, input: string) {
  const { text, token } = queryError(message, input)
  const feedback = document.querySelector('#feedback')!
  feedback.className = 'feedback error'
  feedback.textContent = text
  if (!editor || editor.state.doc.toString() !== input || !token) return
  const from = input.indexOf(token)
  if (from >= 0 && from === input.lastIndexOf(token)) {
    editor.dispatch(setDiagnostics(editor.state, [{ from, to: from + token.length, severity: 'error', message: text }]))
  }
}

function showResults(container: Element, { columns, rows, marks, difference, swapped, missing }: QueryResult) {
  const compare=difference && difference!=='columns' && difference!=='variant' && !swapped
  const labels={ok:t('✓ Pasuje','✓ Match'),extra:t('× Nadmiar','× Extra'),duplicate:t('× Powtórzenie','× Duplicate'),order:t('↕ Kolejność','↕ Order')}
  container.innerHTML = `
    <p class="muted row-count">${t('Liczba wierszy', 'Rows')}: ${rows.length}
    ${compare&&missing?`<strong class="missing-count"> · ${t('Brakuje','Missing')}: ${missing}</strong>`:''}</p>
    <div class="table-scroll" tabindex="0" aria-label="${t('Tabela wyników', 'Results table')}">
    <table><thead class="${difference==='columns'||swapped?'check-columns':''}"><tr>${compare?'<th scope="col">'+t('Ocena','Check')+'</th>':''}${columns.map(column => `<th scope="col">${esc(column)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((row,i) => (compare?`<tr class="mark-${marks[i]}"><td>${labels[marks[i]]}</td>`:'<tr>') + row.map(value => `<td>${value === null ? '<i>NULL</i>' : value instanceof Uint8Array ? `[BLOB: ${value.length} B]` : esc(value)}</td>`).join('') + '</tr>').join('')}</tbody></table></div>`
}

function resultFeedback(reply: QueryResult, sql: string, answer: string) {
  if(reply.difference==='variant')return t('Tu wynik pasuje, ale po zmianie danych już nie. Sprawdź, czy warunek opisuje regułę z polecenia, także dla nowych wpisów.','The result matches here but changes on other data. Check whether your condition covers new entries too.')
  const base = resultSummary(reply)
  if(reply.repeated && reply.extra && reply.difference!=='columns')return base+' '+t('Wynik zawiera powtórzenia. Sprawdź, czy warunek łączenia lub filtr nie wybiera kilku pasujących wpisów.','The output contains duplicates. Check whether a join or filter matches several entries.')
  if (!reply.difference || reply.difference === 'order') return base
  if (reply.swapped) return t('Wszystkie wiersze pasują po zamianie kolejności dwóch kolumn. Sprawdź listę po SELECT.', 'All rows match when two columns switch places. Check the SELECT list.')
  const counts = reply.difference === 'rows' && reply.extra && reply.missing
    ? t(` Brakuje wierszy: ${reply.missing}. Nadmiarowe: ${reply.extra}.`, ` Missing rows: ${reply.missing}. Extra rows: ${reply.extra}.`) : ''
  const hint = reply.difference === 'columns'
    ? t('Sprawdź listę po SELECT. Gwiazdka rozwija się do wszystkich kolumn, a przecinek oddziela kolejne wyrażenia.', 'Check the SELECT list. A star expands to all columns and commas separate expressions.')
    : diagnose(sql, '', answer, reply.rows.length < reply.expectedRows)
  const where=reply.firstMismatch>=0 && reply.difference!=='columns'?t(` Sprawdź wiersz ${reply.firstMismatch+1}.`,` Check row ${reply.firstMismatch+1}.`):''
  return base + counts + where + ' ' + hint
}

function resultSummary(reply: QueryResult) {
  switch (reply.difference) {
    case 'columns':
      return t(`Zapytanie działa. Zwrócone kolumny: ${reply.columns.length}. Zadanie wymaga ${reply.expectedColumns}.`,
        `The query ran. It returned ${reply.columns.length} columns, but the task asks for ${reply.expectedColumns}.`)
    case 'rows':
      return t(`Zapytanie działa. Zwrócone wiersze: ${reply.rows.length}. Oczekiwana liczba: ${reply.expectedRows}.`,
        `The query ran. It returned ${reply.rows.length} rows. Expected: ${reply.expectedRows}.`)
    case 'order':
      return t('Dane się zgadzają. Kolejność wierszy różni się od tej podanej w poleceniu.',
        'The data matches. The row order differs from what the task asks for.')
    case 'values':
      return t('Liczba kolumn i wierszy się zgadza. Porównaj zwrócone wartości i kolejność kolumn z poleceniem.',
        'The numbers of columns and rows match. Check the returned values and column order against the task.')
    default:
      return t('Wynik się zgadza.', 'Your result matches.')
  }
}

function runSql() {
  const current = attempt
  if (!editor || !current || current.complete || worker) return
  const input = editor.state.doc.toString()
  document.querySelector('.panel.results')?.scrollTo(0,0)
  if (!input.trim()) return reportError(t('Wpisz zapytanie SQL, aby je uruchomić.', 'Enter a SQL query to run it.'), input)
  editor.dispatch(setDiagnostics(editor.state, []))
  const run = document.querySelector<HTMLButtonElement>('#run')!
  const feedback = document.querySelector('#feedback')!
  feedback.className = 'feedback'
  feedback.textContent = t('Wykonywanie zapytania…', 'Running query…')
  run.disabled = true
  const languageSelect = app.querySelector<HTMLSelectElement>('[data-language]')!
  languageSelect.disabled = true
  runQuery({ id: current.mission.id, sql: input }, reply => {
    if (attempt !== current) return
    languageSelect.disabled = false
    remember(current.mission.id,{sql:input,...('error' in reply?{}:{count:reply.rows.length,correct:!reply.difference})})
    current.lastReply = reply
    run.disabled = false
    const n=chapters.find(c=>c.levels.includes(current.mission.id))!.number
    record(progress.study,n+'/'+current.mission.id,!('error' in reply)&&!reply.difference)
    if ('error' in reply) {
      persist()
      reportError(reply.error, input)
      mini(feedback,n,input,reply.error)
      return
    }
    showResults(document.querySelector('#results')!, reply)
    if (reply.difference) {
      feedback.className = 'feedback notice'
      feedback.textContent = resultFeedback(reply, input, current.mission.answer)
      mini(feedback,n,input)
      persist()
      return
    }
    current.elapsed = elapsed(current)
    current.started = null
    current.complete = true
    window.clearInterval(clock)
    updateClock()
    const earned: Medal = current.hints || current.solution ? 'silver' : 'gold'
    recordTime(progress, current.mission.id, earned, current.elapsed)
    delete progress.drafts[current.mission.id]
    persist()
    showCompletion(current)
  })
}

function parcelMission(id: string) {
  return ['07', '08', '09', 'T02'].includes(id)
}

function nextLead() {
  const pending = core.find(item => !completed(progress, item.id))
  if (pending?.id === 'D01' && !available(progress,pending)) return locate(progress.approach === 'official' ? 'T07' : 'T02')
  return pending
}

function showCompletion(current: Attempt) {
    document.querySelector<HTMLButtonElement>('#run')!.disabled = true
    document.querySelector<HTMLButtonElement>('#format')!.disabled = true
    const feedback = document.querySelector('#feedback')!
    document.querySelectorAll<HTMLButtonElement>('#help button').forEach(button => { button.disabled = true })
    document.querySelector('#hint-status')!.textContent = t('Ta próba jest ukończona.', 'This attempt is complete.')
    document.querySelector('#evidence')!.innerHTML = evidence(false, parcelMission(current.mission.id))
    const medal = current.hints || current.solution ? t('Srebrny medal', 'Silver medal') : t('Złoty medal', 'Gold medal')
    const next = nextLead()
    const optional = current.mission.id === '09' && !completed(progress, 'T02') ? locate('T02') : undefined
    const proceed = canProceed
    function canProceed() {
      if (current.mission.id === '07' && !completed(progress,'08') && !completed(progress,'09')) {
        const choice = dialog(`<h2 id="dialog-title">${t('Od czego zaczynamy?', 'Where do we start?')}</h2>
          <p>${t('26 XI · 11:10 · Mamy już oba rejestry. Sprawdzimy oba, ty wybierasz kolejność.', '26 XI · 11:10 · Both records are in. We need both, you choose the order.')}</p>
          <div class="actions"><button class="button primary" value="08">${t('Trasa koperty','Trace the route')}</button><button class="button secondary" value="09">${t('Adresatka','Find the recipient')}</button></div>`)
        choice.querySelectorAll<HTMLButtonElement>('.actions button').forEach(button => button.onclick = () => { choice.close(); openLevel(locate(button.value)!) })
      }
      else if (canDecide) showDecision()
      else if (next) openLevel(next)
      else if (optional) openLevel(optional)
      else showMap()
    }
    const canDecide = current.mission.id === '06' && !progress.approach
    feedback.className = 'feedback success'
    const quiz = chapterQuestions()[current.mission.id]
    feedback.innerHTML = `<strong>${medal} · ${formatTime(current.elapsed)}</strong>${quiz ? '' : `<p>${esc(copyOf(current.mission).finding)}</p>`}
      <details class="debrief"><summary>${t('Co zrobiło to zapytanie?', 'How Does This Query Work?')}</summary>
      <h3>${t('Przykładowe rozwiązanie', 'One Possible Solution')}</h3><pre><code>${esc(current.mission.answer.replace(/ (FROM|JOIN|WHERE|ORDER BY|LIMIT) /g, '\n$1 '))}</code></pre>
      <ul>${notesFor(current.mission.id).map(note => `<li>${esc(note)}</li>`).join('')}</ul>
      <button class="button secondary" id="review-steps">${t('Rozwiązanie krok po kroku','Solution step by step')}</button></details>
      <button class="button primary" id="continue">${quiz ? t('Podsumuj rozdział', 'Review the Chapter') : next ? t('Następna misja', 'Next Mission') : backToMap()}</button>
      ${quiz || next ? `<button class="button secondary" id="finish-map">${backToMap()}</button>` : ''}`
    feedback.querySelector('#review-steps')!.addEventListener('click',()=>showTrace({id:current.mission.id},current.mission.answer))
    const result=current.lastReply
    if(result && !('error' in result) && result.checks.length){
      const note=document.createElement('p')
      note.textContent=result.checks.every(Boolean)?t('Zapytanie działa też na obu dodatkowych zestawach.','Both extra data checks passed.'):
        t('Po usunięciu części danych wynik różni się od przykładu. Sprawdź, które warunki zależą od konkretnych wpisów. Misja jest zaliczona.','After removing some rows, the result differs from the example. Check which conditions depend on specific entries. Mission complete.')
      feedback.querySelector('.debrief')!.append(note)
    }
    document.querySelector('#finish-map')?.addEventListener('click', showMap)
    document.querySelector('#continue')!.addEventListener('click', () => {
      if (quiz) showQuestion(current.mission, quiz, proceed)
      else proceed()
    })
}

function runQuery(request: { id: string; sql: string; practice?: boolean }, receive: (reply: Reply) => void) {
  const finish = (reply: Reply) => {
    clearWorker()
    receive(reply)
  }
  try {
    worker = new SqlWorker()
    worker.onmessage = ({ data }: MessageEvent<Reply>) => finish(data)
    worker.onerror = () => finish({ error: t('Nie udało się uruchomić SQLite. Spróbuj ponownie po odświeżeniu strony.',
      'SQLite could not start. Refresh the page and try again.') })
    requestTimeout = window.setTimeout(() => finish({ error: t('Zapytanie przekroczyło limit wykonania. Spróbuj uprościć warunki.',
      'The query timed out. Try simplifying its conditions.') }), 8000)
    worker.postMessage(request)
  } catch {
    finish({ error: t('Nie udało się uruchomić edytora SQL w tej przeglądarce.', 'The SQL editor could not start in this browser.') })
  }
}

function bindRunShortcut(container: HTMLElement, run: () => void) {
  // Capture the shortcut before the editor handles Enter for its own controls.
  container.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) ||
      event.shiftKey || event.altKey || event.isComposing) return
    event.preventDefault()
    event.stopPropagation()
    if (!event.repeat) run()
  }, { capture: true })
}

function bindPractice(element: HTMLDialogElement, chapterNumber: string,review?:StudyMode) {
  const input = element.querySelector<HTMLTextAreaElement>('#practice-sql')!
  const button = element.querySelector<HTMLButtonElement>('#practice-run')!
  const feedback = element.querySelector('#practice-feedback')!
  const results = element.querySelector('#practice-results')!
  const drill = drills[chapterNumber]
  const reset = element.querySelector<HTMLButtonElement>('#practice-reset')!
  reset.onclick = () => {
    if (mode !== 'fill' && mode !== 'fix') return
    drafts[mode] = drill[mode].starter
    render()
    input.dispatchEvent(new Event('input'))
    input.focus()
  }
  const modes = element.querySelector<HTMLElement>('.drill-modes')!
  const prediction = element.querySelector<HTMLElement>('#prediction')!
  const writing = element.querySelector<HTMLElement>('#writing')!
  const goal = element.querySelector('#practice-goal')!
  const drafts = { predict: '', fill: drill.fill.starter, fix: drill.fix.starter, solo: '' }
  type Mode = keyof typeof drafts
  const keyFor=(m:Mode)=>chapterNumber+'/'+m
  const study=progress.study
  for(const m of studyModes)drafts[m]=study[keyFor(m)]?.draft??drafts[m]
  let mode: Mode = review??'solo'
  input.addEventListener('input',()=>{
    if(mode==='predict')return
    const state=study[keyFor(mode)]??={done:false,retry:false,due:0}
    state.draft=drafts[mode]=input.value
    persist()
  })
  const [sample, sql, choices, explanation, correct] = drill.predict
  prediction.innerHTML = `<p>${t('Dane tylko do tego pytania', 'Sample data for this question')}</p>
    <code>${esc(sample)}</code><pre>${esc(sql)}</pre>
    <p>${chapterNumber === '07' ? t('Ile wierszy otrzymasz?', 'How many rows will you get?') : t('Co zwróci zapytanie?', 'What will the query return?')}</p>
    <div class="actions"></div><div class="feedback" role="status"></div>`
  const labels = {
    solo: t('Napisz od zera', 'Write SQL'),
    fill: t('Uzupełnij', 'Fill in'),
    fix: t('Napraw', 'Debug'),
    predict: t('Przewidź wynik', 'Predict'),
  }
  const tabs = new Map<Mode, HTMLButtonElement>()
  function solved(key: Mode) {
    tabs.get(key)!.textContent = '✓ ' + labels[key]
  }
  for (const key of Object.keys(labels) as Mode[]) {
    const tab = document.createElement('button')
    tab.className = 'button secondary'
    tab.textContent = labels[key]
    tabs.set(key, tab)
    if(study[keyFor(key)]?.done)solved(key)
    modes.append(tab)
    tab.onclick = () => {
      if (mode === key || button.disabled) return
      drafts[mode] = input.value
      mode = key
      render()
    }
  }
  function render() {
    tabs.forEach((tab, key) => tab.setAttribute('aria-pressed', String(mode === key)))
    prediction.hidden = mode !== 'predict'
    writing.hidden = !prediction.hidden
    if (mode === 'predict') return
    reset.hidden = mode === 'solo'
    goal.textContent = (mode === 'fill' ? t('Zastąp każde ___ fragmentem SQL. ', 'Replace each ___ with SQL. ') : '') +
      t(...practices[practiceId()].objective)
    input.value = drafts[mode]
    const bar=element.querySelector<HTMLElement>('#practice-tools')!
    bar.replaceChildren()
    const id=practiceId()
    labTools('practice'+id,{id,practice:true},practices[id].tables,input,bar)
    feedback.textContent = ''
    results.replaceChildren()
  }
  function practiceId() {
    return chapterNumber + (mode === 'solo' ? '' : mode)
  }
  choices.split('|').forEach((choice, index) => {
    const option = document.createElement('button')
    option.className = 'button secondary'
    option.textContent = choice
    prediction.querySelector('.actions')!.append(option)
    option.onclick = () => {
      const notice = prediction.querySelector('.feedback')!
      const ok = index === correct
      record(study,keyFor('predict'),ok)
      persist()
      notice.className = ok ? 'feedback success' : 'feedback notice'
      notice.textContent = (ok ? t('Dobrze! ', 'Correct! ') : t('Spróbuj ponownie. ', 'Try again. ')) + t(...explanation)
      if (ok) solved('predict')
      else mini(notice,chapterNumber,sql)
    }
  })
  render()
  element.addEventListener('close', clearWorker, { once: true })
  function run() {
    if (worker || !element.open || mode === 'predict') return
    results.replaceChildren()
    if (mode === 'fill' && input.value.includes('___')) {
      feedback.className = 'feedback notice'
      feedback.textContent = t('Pozostała luka ___ do uzupełnienia.', 'There is still a ___ gap to fill.')
      const start = input.value.indexOf('___')
      input.focus()
      input.setSelectionRange(start, start + 3)
      return
    }
    if (!input.value.trim()) {
      feedback.className = 'feedback error'
      feedback.textContent = t('Wpisz zapytanie SQL, aby je sprawdzić.', 'Enter a SQL query to check it.')
      return
    }
    button.disabled = true
    feedback.className = 'feedback'
    feedback.textContent = t('Wykonywanie zapytania…', 'Running query…')
    const id = practiceId()
    const submitted = input.value
    input.readOnly = true
    reset.disabled = true
    tabs.forEach(tab => tab.disabled = true)
    runQuery({ id, sql: submitted, practice: true }, reply => {
      if (!element.open) return
      remember('practice'+id,{sql:submitted,...('error' in reply?{}:{count:reply.rows.length,correct:!reply.difference})})
      input.readOnly = false
      reset.disabled = false
      tabs.forEach(tab => tab.disabled = false)
      button.disabled = false
      record(study,keyFor(mode),!('error' in reply)&&!reply.difference)
      persist()
      if ('error' in reply) {
        feedback.className = 'feedback error'
        feedback.textContent = queryError(reply.error, submitted).text
        mini(feedback,chapterNumber,submitted,reply.error)
        return
      }
      showResults(results, reply)
      feedback.className = reply.difference ? 'feedback notice' : 'feedback success'
      feedback.textContent = resultFeedback(reply, submitted, practices[id].answer)
      if (!reply.difference) {
        solved(mode)
        feedback.textContent+=t(' Oba dodatkowe testy zaliczone.',' Both extra checks passed.')
      } else mini(feedback,chapterNumber,submitted)
    })
  }
  button.addEventListener('click', run)
  button.setAttribute('aria-keyshortcuts', 'Control+Enter Meta+Enter')
  bindRunShortcut(element, ()=> {
    if (!input.closest('section')!.hidden) run()
    else if (!element.querySelector<HTMLElement>('#example-sql')!.closest('section')!.hidden)
      element.querySelector<HTMLButtonElement>('#example-run')!.click()
  })
}

if (progress.introSeen) showHome()
else showIntro()
