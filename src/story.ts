import { t } from './language'
import type { Progress } from './progress'

const cast = ['Lena Wysocka','Iga Borkowska','Paweł Róg','Marek Lis','Marta Sowa','Ewa Duda']
type Line = [number,string,string,'question'?]
type Scene = [string,...Line[]]
export function scenes(p: Progress): Record<string,Scene> {
  return {
    '01': ['26 XI · 02:18',
      [3,'Marek Lis, odbiór techniczny. Autobusy od miesięcy jadą objazdem. Jeśli rada przełoży głosowanie, znów będę się tłumaczył mieszkańcom.','Marek Lis, site engineer. Buses have been taking a detour for months. If the vote slips, I’ll have to face the residents again.'],
      [0,'Pan Lis już dzwonił trzy razy. A ja wciąż nie wiem, kto ostatni wszedł do archiwum przed zgaśnięciem światła.','Three calls from Lis already. And I still don’t know who entered the archive last before the lights went out.']],
    '04': ['26 XI · 03:10',
      [2,'Zaraz… pokazuje pani moje nazwisko. Ale ta z czerwonym paskiem jest zapasowa. Proszę zajrzeć do zeszytu wypożyczeń.','Wait… that’s my name. But the one with the red stripe is a spare. Please check the loan book.'],
      [0,'Sprawdźmy oba wejścia sprzed przerwy. Które z nich zarejestrowano na kartę osobistą?','And your personal card? The reader logged two entries. Let’s separate them.']],
    '07': ['26 XI · 07:34', ...(p.approach === 'private' ? [
      [1,'O 22:30 otworzyłam plik. Trzy razy czytałam ostatnie zdanie. Na papierze było inne. To ja wysłałam teczkę. Czy oni się dowiedzą?','At 22:30 I opened the file. I read the last line three times. The paper said something else. I sent the file. Will they find out?'],
      [0,'Najpierw sprawdzimy przesyłkę. Jeśli komisja potwierdzi podpis, w raporcie możemy ochronić twoje nazwisko.','We’ll check the parcel first. If the committee confirms the signature, we can protect your identity.']
    ] : p.approach === 'official' ? [
      [1,'Tak, podpisałam nadanie. Zanim odpowiem na kolejne pytania, proszę zabezpieczyć dziennik sejfu.','Yes, I signed the dispatch slip. Please secure the safe log before we go any further.'],
      [0,'Włączymy dziennik do akt. Przyda się niezależny zapis tego, co się stało.','We’ll put the log on file. We need an independent record.']
    ] : [
      [0,'Zostawmy Idze chwilę. Sprawdźmy najpierw, czy koperta w ogóle dotarła na miejsce.','Let’s give Iga some space. First find out if the envelope even arrived.'],
      [2,'Kurier zawsze skanuje paczkę przy przekazaniu. Poproście o ten wpis.','The courier always scans at handoff. Ask for that record.']
    ]) as Line[]],
    'D01': ['26 XI · 11:18',
      [4,'Dostałam kopertę. Plomba jest cała. Mam ją otworzyć przy świadku?','I have the envelope. The seal is intact. Shall I open it with a witness?'],
      [0,'Tak. Proszę spisać oba numery. Chcę wiedzieć, czy to nasz egzemplarz.','Yes. Record both numbers. We need to know if that’s our original.']],
    '10': ['26 XI · 11:42',
      ...(p.approach === 'wait' ? [[1,'Macie już skan przekazania? Dobrze. To ja nadałam raport. Bałam się, że zniknie też papier.','You have the handoff scan? Good. I sent the report. I thought the paper might disappear too.'] as Line] : []),
      [4,'Czytam ostatni wiersz. „Most pozostawić zamknięty”. Pod spodem są podpisy komisji.','The final line reads “Keep the bridge closed.” The committee signatures are right below it.'],
      [0,'Mamy papier. Teraz znajdźmy chwilę, w której zmienił się tekst na ekranie.','We have the paper. Now find the moment the text changed on screen.']],
    '13': ['26 XI · 14:15',
      [3,'Pani inspektor, ten raport czytało pół wydziału. Ja też. Czy to już coś znaczy?','Inspector, half the department read that report. So did I. Does that tell you anything?'],
      [0,'Czytać to jedno. Szukamy zapisu zmian o 22:11. Sprawdźmy, co zarejestrował system.','Reading it is one thing. We’re looking for an edit at 22:11. Let’s check the audit log.']],
    '16': ['26 XI · 16:40',
      [0,'Panie Lis, o 22:11 zmieniono zalecenie. Na pańskiej sesji. A tu, na protokole odbioru, jest pański podpis.','Mr Lis, the recommendation changed at 22:11 during your session. And here, on the sign-off, is your signature.', 'question'],
      [3,'Dałem ekipie czas do piątku. Wierzyłem, że zdążą. Kiedy podpisałem, wiedziałem, że część prac wciąż trwa.','I gave the crew until Friday. I thought they’d make it. When I signed, I knew some work was still in progress.'],
      [0,'Sprawdźmy daty. Chcę wiedzieć, które usterki były jeszcze otwarte w chwili podpisu.','Let’s check the dates. I want to know which defects were open when he signed.']],
    '19': ['26 XI · 19:10',
      [5,'Ewa Duda, serwis. Weszłam o 23:34. Drzwi do pokoju z sejfem były uchylone. Zawołałam ochronę.','Ewa Duda, maintenance. I went in at 23:34. The safe room door was ajar. I called security.'],
      [0,'To wyjaśnia kartę serwisową. Ale skąd te dziewięć minut ciemności?','That accounts for the service card. But why nine minutes in the dark?']],
    '22': ['27 XI · 09:00',
      [4,'Sekretariat właśnie przysłał porządek obrad. W załączniku jest numer wersji.','The clerk just sent the agenda. The attachment has a revision number.'],
      [0,'Sprawdź go. Od tego zależy, co w niedzielę przeczytają radni.','Check it. That’s what the council will read on Sunday.']],
    F01: ['29 XI · 15:30',
      [1,'Otworzyłam sejf swoim identyfikatorem. Wiem, że nie wolno mi było wynieść oryginału. Ale gdybym go zostawiła… co dzisiaj przeczytaliby radni?','I opened the safe with my ID. I knew I couldn’t take the original. But if I’d left it there… what would the council be reading today?'],
      [0,'Dziękuję, pani Igo. Za pół godziny wchodzimy na salę. Zanim tam pójdziemy, sprawdźmy jeszcze raz każdy wniosek i dowód.','Thank you, Iga. We’re due in the chamber in half an hour. Before we go in, let’s check the evidence behind each claim.']],
  }
}

export function hearing(p: Progress): Scene {
  const deferred = p.voteDeferred ?? (p.councilNotice === 'early' || !!p.times.T03)
  const vote: Line = !deferred
    ? [0,'Przegłosowali otwarcie. Chwilę później urząd dostał oryginał i wstrzymał decyzję. Szlaban zostaje do kontroli.','They voted to reopen. Moments later the city received the original and suspended the decision. The barrier stays until inspection.']
    : p.councilNotice === 'early'
      ? [0,'Nasz wniosek zdążył. Przewodnicząca właśnie zdjęła głosowanie z porządku obrad. Most zostaje zamknięty do ponownej oceny.','Our request made it in time. The chair just took the vote off the agenda. The bridge stays closed pending review.']
      : [4,'Pokazałam potwierdzenie podpisu. Przewodnicząca odłożyła kartę do głosowania. Rada czeka na ponowną ocenę mostu.','I showed them the verified signature. The chair put down her ballot. The council will wait for a fresh assessment.']
  const iga: Line = p.disposition === 'public'
    ? [1,'Wyczytali moje nazwisko. Ręce mi się trzęsą. Pójdę tam i powiem im, dlaczego wyniosłam teczkę.','They called my name. My hands are shaking. I’ll go in and tell them why I took the file.']
    : p.disposition === 'verified'
      ? [1,'Słyszałam, jak odczytali zalecenie. Słowo w słowo. I nikt nie musiał pytać, kto przyniósł papier.','I heard them read the recommendation. Word for word. And nobody had to ask who brought the paper.']
      : [1,'Wysocka zamknęła załącznik w kopercie. Wreszcie mogę zadzwonić do domu. Mama czeka od rana.','Wysocka sealed the confidential attachment. I can finally call home. Mum’s been waiting since morning.']
  return ['29 XI · 16:00',
    [0,'Pani przewodnicząca, proszę spojrzeć na oba dokumenty. Ten sam pomiar. Osiemnaście milimetrów. A teraz proszę przeczytać ostatnie zdanie każdego z nich.','Madam Chair, look at both reports. The same reading. Eighteen millimetres. Now please read the last line of each.'],
    vote, iga]
}

export function playScene(dialog: (html:string)=>HTMLDialogElement, scene: Scene, done:()=>void, finale=false) {
  const [stamp,...lines] = scene
  const box = dialog(`${finale ? `<div class="chamber"><strong>${t('Posiedzenie rady','Council hearing')}</strong></div>` : ''}
    <div class="frame"><div class="face" aria-hidden="true"></div>
    <div class="speech"><small class="eyebrow"></small><h2 id="dialog-title"></h2>
    <p aria-hidden="true"></p><span class="visually-hidden" aria-live="polite"></span></div></div>
    <div class="interview" hidden></div>
    <footer><button class="button secondary skip">${t('Pomiń scenę','Skip scene')}</button>
    <button class="button primary advance"></button></footer>`)
  box.classList.add('cinema')
  if (finale) box.classList.add('hearing')
  const interview = box.querySelector<HTMLElement>('.interview')!
  const questions: [string, Line][] = [
    [t('Kto siedział przy komputerze?', 'Who was at the computer?'),
      [3,'Nie pamiętam, czy odszedłem wtedy od biurka. Wiem, jak to brzmi. Ale tego podpisu akurat się nie wyprę.','I can’t remember if I stepped away from my desk. I know how that sounds. But I won’t deny that signature.']],
    [t('Dlaczego podpisał pan odbiór?', 'Why did you sign off?'),
      [3,'Obiecałem ludziom, że w poniedziałek pojadą mostem do pracy. Bałem się stanąć przed nimi i znów powiedzieć „jeszcze tydzień”.','I promised people they’d cross that bridge to work on Monday. I was scared to face them and say “one more week” again.']]
  ]
  const advance = box.querySelector<HTMLButtonElement>('.advance')!
  const face = box.querySelector<HTMLElement>('.face')!
  const text = box.querySelector('p')!
  let index = 0, timer = 0, line = ''
  function reveal() {
    clearInterval(timer)
    text.textContent = line
    if (lines[index][3] === 'question') {
      interview.hidden = false
      advance.hidden = true
      for (const [label,reply] of questions) {
        const button = document.createElement('button')
        button.className = 'button secondary'
        button.textContent = label
        interview.append(button)
        button.onclick = () => {
          index++
          lines.splice(index,0,reply)
          interview.hidden = true
          advance.hidden = false
          draw()
          advance.focus()
        }
      }
      interview.querySelector('button')!.focus()
    }
    advance.textContent = index + 1 === lines.length ? (finale ? t('Zamknij sprawę','Close case') : t('Dalej','Continue')) : t('Następna kwestia','Next line')
  }
  function draw() {
    const [actor,pl,en] = lines[index]
    line = t(pl,en)
    face.style.backgroundPosition = (actor % 3 * 50) + '% ' + (actor > 2 ? 100 : 0) + '%'
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      face.animate([{opacity:0,transform:'translateX(-22px)'},{opacity:1,transform:'none'}],{duration:340})
    const total = lines.length + (lines[index][3] ? 1 : 0)
    box.querySelector('small')!.textContent = stamp + '   ·   ' + (index+1) + '/' + total
    box.querySelector('h2')!.textContent = cast[actor]
    box.querySelector('span')!.textContent = cast[actor] + '. ' + line
    text.textContent = ''
    advance.textContent = t('Pokaż tekst','Show text')
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return reveal()
    let pos = 0
    timer = window.setInterval(() => {
      if (!box.open || !box.isConnected) return clearInterval(timer)
      text.textContent = line.slice(0, ++pos)
      if (pos >= line.length) reveal()
    }, 23)
  }
  advance.onclick = () => {
    if (text.textContent !== line) return reveal()
    if (++index === lines.length) box.close()
    else draw()
  }
  box.querySelector<HTMLButtonElement>('.skip')!.onclick = () => box.close()
  box.addEventListener('close', () => { clearInterval(timer); done() }, {once:true})
  draw()
  if (!advance.hidden) advance.focus()
}
