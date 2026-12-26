import { chapters } from './case'
import { t } from './language'

export const modes=['predict','fill','fix','solo'] as const
export type Mode=typeof modes[number]
export type Study=Record<string,{done:boolean; retry:boolean; due:number; draft?:string}>
export function decodeStudy(raw?:Study){
  const study:Study={}
  for(const chapter of chapters)for(const mode of [...modes,...chapter.levels]){
    const key=chapter.number+'/'+mode
    const saved=raw?.[key]
    if(saved && typeof saved==='object')study[key]={
      done:saved.done===true,retry:saved.retry===true,
      due:Number.isSafeInteger(saved.due)&&saved.due>=0?saved.due:0,
      draft:typeof saved.draft==='string'?saved.draft.slice(0,16000):undefined
    }
  }
  return study
}

export function record(study:Study,key:string,ok:boolean,now=Date.now()){
  const prev=study[key]
  study[key]={done:ok||!!prev?.done,retry:!ok,draft:ok?undefined:prev?.draft,
    due:ok?now+(prev?.done&&!prev.retry?7:1)*86400000:0}
}

export function suggest(study:Study,now=Date.now()){
  const options=chapters.flatMap(({number:n,levels})=>{
    const missed=levels.some(id=>study[n+'/'+id]?.retry)
    return modes.map(mode=>{
      const s=study[n+'/'+mode]
      const active=levels.some(id=>study[n+'/'+id]?.done)||modes.some(m=>study[n+'/'+m]?.done)
      const rank=s?.retry?0:missed&&mode==='predict'&&!s?.done?1:s?.draft!==undefined?3:
        s?.done&&s.due<=now?2:!s?.done&&(active||missed)?4:5
      return {n,mode,rank,due:s?.due??0}
    })
  })
  return options.sort((a,b)=>a.rank-b.rank||a.due-b.due)[0]
}

export function micro(n:string,sql='',error=''){
  const topics:Record<string,[string,string,string,string]>={
    alias:['AS · alias','Gdy obie tabele mają id, podaj też nazwę tabeli lub jej alias.','When both tables have an id, qualify it with a table name or alias.','SELECT c.id FROM cities AS c'],
    syntax:['SELECT · FROM','Przecinek oddziela kolumny. Po ostatniej kolumnie przejdź od razu do FROM.','Use commas between columns. Go straight to FROM after the last column.','SELECT city, country FROM places'],
    filter:['ON · WHERE','ON wybiera pasujące pary. WHERE działa już po połączeniu i może usunąć wiersze bez pary.','ON matches pairs. WHERE runs after the join and may remove unmatched rows.',"LEFT JOIN pets a ON a.owner = p.id AND a.kind = 'cat'"],
    aggregate:['MIN · MAX','Najpierw oblicz minimum w osobnym zapytaniu. Dopiero wtedy porównaj z nim każdy wiersz.','Find the minimum in a separate query, then compare each row to it.','WHERE cost = (SELECT MIN(cost) FROM trips)'],
    '00':['SELECT · WHERE','WHERE wybiera wiersze, SELECT wybiera kolumny. Znak > pomija wartość graniczną.','WHERE picks rows, SELECT picks columns. > excludes the boundary.',"SELECT name FROM cities WHERE population > 500"],
    '01':['ORDER BY · LIMIT','Najpierw uporządkuj dane. Gdy daty są identyczne, drugie kryterium rozstrzyga remis.','Sort first. A second key breaks ties between equal dates.','ORDER BY day DESC, id DESC LIMIT 1'],
    '02':['JOIN · ON','Połącz klucz z odpowiadającym mu polem. Jeden klient może mieć kilka zamówień.','Match related keys. One customer may have several orders.','FROM clients c JOIN orders o ON c.id = o.client_id'],
    '03':['GROUP BY · HAVING','WHERE filtruje wpisy przed grupowaniem. HAVING sprawdza gotowe grupy.','WHERE filters rows before grouping. HAVING checks groups.','GROUP BY city HAVING COUNT(*) > 2'],
    '04':['JOIN · a / b','Dwa aliasy pozwalają zestawić ten sam obiekt w dwóch kolejnych wersjach.','Two aliases compare consecutive versions of the same item.','ON a.item = b.item AND b.version = a.version + 1'],
    '05':['LEFT JOIN','Lewy wiersz zostaje nawet bez pary. Pole prawej tabeli ma wtedy wartość NULL.','Unmatched left rows stay. Fields on the right are then NULL.','FROM people p LEFT JOIN pets a ON a.owner = p.id'],
    '06':['MAX · SELECT','Największa wartość może wystąpić kilka razy. Porównanie z maksimum zachowa wszystkie remisy.','The maximum may occur more than once. Compare to it to keep ties.','WHERE score = (SELECT MAX(score) FROM games)'],
    '07':['UNION ALL','UNION usuwa identyczne wiersze. Dodaj ALL, gdy dwa takie same zdarzenia liczą się osobno.','UNION removes duplicate rows. Use ALL when both events count.','SELECT day FROM trips UNION ALL SELECT day FROM visits'],
    '08':['IN · DISTINCT','IN ogranicza listę pasujących wartości. DISTINCT usuwa powtórzenia całego wybranego wiersza.','IN restricts matching values. DISTINCT removes duplicate output rows.','SELECT DISTINCT city FROM shops WHERE id IN (3, 5)'],
    null:['NULL','Brak wartości sprawdzaj przez IS NULL. Porównanie znakiem = nie da prawdy.','Check missing values with IS NULL. Equality cannot match NULL.','WHERE end_date IS NULL'],
    quote:['SQL · tekst','Tekst wpisuj w apostrofach. Bez nich SQLite szuka nazwy kolumny.','Put text in single quotes. Otherwise SQLite looks for a column.',"WHERE city = 'Paris'"],
    group:['COUNT · NULL','COUNT(*) liczy wiersze. COUNT(pole) pomija brakujące wartości.','COUNT(*) counts rows. COUNT(field) skips missing values.','SELECT COUNT(*), COUNT(email) FROM people']
  }
  const key=/ambiguous column/i.test(error)?'alias':/,\s*FROM\b/i.test(sql)?'syntax':
    /(?:=|<>|!=)\s*NULL\b/i.test(sql)?'null':/=\s*(crime|east|west|north)\b/i.test(sql)?'quote':
    /WHERE[^;]*=\s*(?:MIN|MAX)\s*\(/i.test(sql)?'aggregate':
    /LEFT\s+JOIN[^;]*WHERE\s+\w+\.\w+\s*=/i.test(sql)?'filter':
    /COUNT\s*\(\s*\w+\s*\)/i.test(sql)?'group':n
  const [title,pl,en,example]=topics[key]??topics['00']
  return {title,body:t(pl,en),example}
}
