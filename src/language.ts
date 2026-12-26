export type Language = 'pl' | 'en'

let language: Language = 'pl'

export function setLanguage(value: Language) {
  language = value
  document.documentElement.lang = value
  document.title = t('Ostatni rekord', 'The Last Record')
  document.querySelector('meta[name="description"]')?.setAttribute('content',
    t('Rozwiąż sprawę zaginionego raportu i naucz się SQL podczas śledztwa.',
      'Solve the case of a missing report and learn SQL along the way.'))
}

export function t<T>(polish: T, english: T): T {
  return language === 'en' ? english : polish
}

export function languageMenu() {
  return `<label class="language-menu"><i class="locale-flag" aria-hidden="true"></i><span class="visually-hidden">${t('Język gry', 'Game language')}</span>
    <select data-language><option lang="pl" value="pl" ${language === 'pl' ? 'selected' : ''}>Polski</option>
    <option lang="en" value="en" ${language === 'en' ? 'selected' : ''}>English</option></select></label>`
}

export function bindLanguageMenu(container: HTMLElement, onChange: (value: Language) => void) {
  container.querySelector<HTMLSelectElement>('[data-language]')?.addEventListener('change', event => {
    onChange((event.target as HTMLSelectElement).value === 'en' ? 'en' : 'pl')
  })
}
