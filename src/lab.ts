import { t } from './language'
import { links, meaning } from './dictionary'
import { formatSql } from './querySteps'
import type { Cell } from './case'
import SqlWorker from './sql.worker?worker'

function rowUnit(n:number){
  if(n===1)return t('wiersz','row')
  const few=n%10>=2 && n%10<=4 && !(n%100>=12 && n%100<=14)
  return t(few?'wiersze':'wierszy','rows')
}

type Source={id:string;practice?:boolean}
type Stage={label:string;sql:string;columns:string[];rows:Cell[][];truncated?:boolean}
type Sample={fields:Cell[][];rows:Cell[][]}
type Dialog=(html:string)=>HTMLDialogElement
type Request=Source & {sql?:string;preview?:string;trace?:boolean}
const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls='')=>{
  const item=document.createElement(tag)
  item.textContent=text
  item.className=cls
  return item
}
function button(label:string,action:()=>void) {
  const b=el('button',label,'button secondary')
  b.type='button'
  b.onclick=action
  return b
}

function request(box:HTMLDialogElement, data:Request, fail:(s:string)=>void, receive:(r:any)=>void){
  const reader=new SqlWorker()
  const timer=window.setTimeout(()=>{stop();fail(t('Przekroczono czas zapytania.','Query timed out.'))},8000)
  function stop(){
    clearTimeout(timer)
    reader.terminate()
    box.removeEventListener('close',stop)
  }
  box.addEventListener('close',stop)
  reader.onerror=()=>{stop();fail(t('Błąd SQLite.','SQLite error.'))}
  reader.onmessage=({data})=>{
    stop()
    if(!box.open)return
    if(data.error) fail(data.error)
    else receive(data)
  }
  reader.postMessage(data)
  return stop
}

function grid(columns:string[], rows:Cell[][], insert?:(s:string)=>void, fields?:Cell[][]){
  const wrap=el('div','','table-scroll lab-grid')
  wrap.tabIndex=0
  const table=el('table')
  const header=table.createTHead().insertRow()
  columns.forEach((name,i)=>{
    const th=el('th')
    if(insert) th.append(button(name,()=>insert(name)))
    else th.textContent=name
    if(fields) th.append(el('small',String(fields[i][2])+(fields[i][5]?' · PK':'')),el('small',meaning(name)))
    header.append(th)
  })
  const body=table.createTBody()
  for(const row of rows){
    const tr=body.insertRow()
    for(const value of row){
      const cell=tr.insertCell()
      const key=String(value??'NULL')
      cell.textContent=key
      if(value===null) cell.className='null-value'
      const hint=meaning(key,true)
      if(hint){ cell.title=hint;cell.setAttribute('aria-label',key+' · '+hint) }
    }
  }
  wrap.append(table)
  return wrap
}

export function explore(dialog:Dialog,source:Source,names:string[],insert:(s:string)=>void,start?:string){
  const box=dialog('<h2 id="dialog-title">'+t('Eksplorator danych','Data explorer')+'</h2>')
  box.classList.add('lab')
  const menu=el('div','','lab-nav'), panel=el('section')
  box.append(menu,panel)
  const data=new Map<string,Sample>()
  const put=(s:string)=>{box.close();insert(s)}
  const pairs=links.filter(pair=>pair.every(col=>names.includes(col.split('.')[0])))
  function preview(name:string){
    const sample=data.get(name)!
    const cols=sample.fields.map(f=>String(f[1]))
    const block=el('section')
    block.append(el('h3',name+' · '+sample.rows.length+' '+rowUnit(sample.rows.length)),
      grid(cols,sample.rows,put,sample.fields),button(t('Wstaw nazwę tabeli','Insert table name'),()=>put(name)))
    return block
  }
  function display(page:string) {
    for(const b of menu.querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.dataset.page===page))
    panel.replaceChildren()
    if(page==='links'){
      panel.append(el('p',t('Kliknij pole, aby obejrzeć tabelę. Linia wskazuje pola, które można porównać.','Click a field to explore its table. Lines connect fields you can match.')))
      if(!pairs.length) panel.append(el('p',names.length===1?t('W tym zadaniu dostępna jest jedna tabela.','This task uses one table.'):t('Te źródła zestawiasz według czasu zdarzenia. Nie mają wspólnego klucza.','Compare these sources by event time. They have no shared key.')))
      for(const [a,b] of pairs){
        const row=el('div','','edge')
        row.append(button(a,()=>display(a.split('.')[0])),el('span','═'),button(b,()=>display(b.split('.')[0])))
        panel.append(row)
      }
      if(names.includes('audit_events')&&names.includes('terminal_sessions'))panel.append(el('p',t('Dopasuj również czas do przedziału sesji.','Also match the event time to the session interval.')))
      if(names.includes('originals'))panel.append(el('p',t('Sprawdź oba pola razem.','Check both fields together.')))
      if(names.includes('report_versions')&&names.length===1)panel.append(el('p',t('Porównaj dwie wersje tego samego document_id, nadając tabeli dwa aliasy.','Use two aliases to compare versions of one document_id.')))
      if(names.includes('price_history'))panel.append(el('p',t('Dwa aliasy tej tabeli pozwalają zestawić ceny tego samego book_id.','Use two aliases to compare prices for the same book_id.')))
    }else if(page==='dictionary'){
      const keys=new Set<string>()
      for(const [name,sample] of data){
        panel.append(el('h3',name))
        for(const f of sample.fields)panel.append(el('p',f[1]+' — '+meaning(String(f[1]))))
        sample.rows.flat().forEach(v=>keys.add(String(v??'NULL')))
      }
      panel.append(el('h3',t('Wartości w danych','Values in the data')))
      for(const key of keys)if(meaning(key,true))panel.append(el('p',key+' — '+meaning(key,true)))
    }else{
      panel.append(el('p',t('Kliknij nazwę kolumny, aby wstawić ją do edytora. PK oznacza klucz główny.','Click a column to insert it in the editor. PK marks a primary key.')))
      for(const name of page==='all'?names:[page])panel.append(preview(name))
    }
  }
  function load(i:number){
    if(i===names.length){
      for(const page of [...names,...(names.length>1?['all']:[]),'links','dictionary']){
        const label=page==='all'?t('Porównaj','Compare'):page==='links'?t('Relacje','Relations'):page==='dictionary'?t('Słownik','Dictionary'):page
        const b=button(label,()=>display(page))
        b.dataset.page=page
        menu.append(b)
      }
      display(start??'links')
      return
    }
    panel.textContent=t('Wczytywanie…','Loading…')
    request(box,{...source,preview:names[i]},msg=>panel.textContent=msg,(sample:Sample)=>{data.set(names[i],sample);load(i+1)})
  }
  load(0)
}

const explanations:Record<string,[string,string]>={
 FROM:['Zaczynamy od wszystkich wierszy źródła.','Start with the rows in the source.'],
 JOIN:['Każda pasująca para tworzy wiersz. Sprawdź, które identyfikatory się powtarzają.','Each matching pair forms a row. Look for repeated IDs.'],
 'LEFT JOIN':['Lewy wiersz zostaje nawet bez pary. Po prawej pojawi się wtedy NULL.','Keep unmatched left rows. Their right fields become NULL.'],
 WHERE:['Pozostają tylko wiersze, dla których warunek jest prawdziwy.','Keep only rows where the condition is true.'],
 'GROUP BY':['Każdy wiersz wyniku opisuje teraz grupę.','Each output row now describes a group.'],
 HAVING:['Warunek działa na całych grupach po zliczeniu.','Filter whole groups after aggregation.'],
 SELECT:['Sprawdź wybrane kolumny i obliczone wartości.','Inspect the selected columns and computed values.'],
 'ORDER BY':['Porównaj kolejność wierszy z poprzednim krokiem.','Compare the row order with the previous step.'],
 LIMIT:['Zostaw tylko wskazaną liczbę wierszy.','Keep the requested number of rows.'],
 SUBQUERY:['To wartość pomocnicza dla zapytania głównego.','This query supplies a value to the outer query.'],
 WITH:['Ten wynik otrzymuje nazwę na czas jednego zapytania.','This result gets a name for the duration of the query.'],
 'UNION ALL':['Wiersze trafiają do wspólnego wyniku razem z powtórzeniami.','Stack the rows, including duplicates.'],
 UNION:['Połącz wyniki i usuń powtarzające się wiersze.','Combine results and remove duplicates.'],
 RESULT:['Wynik całego zapytania.','The complete query result.']
}
export function trace(box:HTMLDialogElement,root:HTMLElement,source:Source,sql:string,describe:(s:string)=>string,finish?:(count?:number)=>void,finalFirst=false){
  root.replaceChildren(el('p',t('Obliczanie etapów…','Computing steps…')))
  return request(box,{...source,sql,trace:true},s=>{root.replaceChildren(el('p',describe(s),'feedback error'));finish?.()},({stages}:{stages:Stage[]})=>{
    finish?.(stages.at(-1)!.rows.length)
    let i=0
    const nav=el('div','','lab-nav'), content=el('div')
    content.setAttribute('aria-live','polite')
    root.replaceChildren(nav,content)
    function draw(index:number){
      i=index
      const step=stages[i]
      Array.from(nav.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
      const prev=stages[i-1]
      const count=(prev?prev.rows.length+(prev.truncated?'+':'')+' → ':'')+step.rows.length+(step.truncated?'+':'')+' '+rowUnit(step.rows.length)
      content.replaceChildren(el('p',t(...explanations[step.label])),el('pre',formatSql(step.sql)),el('strong',count),grid(step.columns,step.rows))
      if(stages.length===1)content.append(el('p',t('Dla tej składni dostępny jest tylko wynik końcowy.','Only the final result is available for this syntax.')))
      if(stages.length>1){
        const controls=el('div','','actions')
        const back=button(t('← Wstecz','← Back'),()=>draw(i-1)),forward=button(t('Dalej →','Next →'),()=>draw(i+1))
        back.disabled=!i
        forward.disabled=i===stages.length-1
        controls.append(back,forward)
        content.append(controls)
      }
    }
    stages.forEach((s,j)=>nav.append(button((j===stages.length-1?t('Wynik','Result'):j+1)+' · '+s.label,()=>draw(j))))
    draw(finalFirst?stages.length-1:0)
  })
}

type Entry={sql:string;count?:number;correct?:boolean}
const history=new Map<string,Entry[]>()
export function remember(key:string,entry:Entry){
  const list=history.get(key)??[]
  history.set(key,[entry,...list.filter(v=>v.sql!==entry.sql)].slice(0,20))
}
export function historyDialog(dialog:Dialog,key:string,restore?:(s:string)=>void){
  const box=dialog('<h2 id="dialog-title">'+t('Historia zapytań','Query history')+'</h2>')
  box.classList.add('lab')
  box.append(el('p',t('Ostatnie 20 różnych zapytań z tej sesji.','Last 20 distinct queries in this session.')))
  const list=history.get(key)??[]
  if(!list.length)box.append(el('p',t('Najpierw uruchom zapytanie.','Run a query first.')))
  list.forEach(entry=>{
    const row=el('section')
    row.append(el('strong',entry.count===undefined?t('Błąd','Error'):(entry.correct?'✓ ':'')+entry.count+' '+rowUnit(entry.count)),el('pre',entry.sql))
    if(restore)row.append(button(t('Przywróć','Restore'),()=>{box.close();restore(entry.sql)}))
    box.append(row)
  })
}
