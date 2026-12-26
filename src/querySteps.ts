// Only split at SQL keywords outside quoted values, comments and identifiers.
const tokens = /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:''|[^'])*(?:'|$)|"(?:""|[^"])*(?:"|$)|\x60(?:\x60\x60|[^\x60])*(?:\x60|$)|\[[^\]]*\]|[\w$\u0080-\uFFFF]+|[()]/g
const breaks = /^(SELECT|FROM|WHERE|GROUP|HAVING|ORDER|LIMIT|UNION|EXCEPT|INTERSECT|LEFT|INNER|RIGHT|CROSS|FULL|JOIN|ON|AND|OR|WITH)$/
export function formatSql(sql: string) {
  let result = '', last = 0, depth = 0, previous = ''
  for (const match of sql.matchAll(tokens)) {
    const word = match[0].toUpperCase()
    const i = match.index!
    if (word === ')') depth--
    if (breaks.test(word) && !(word === 'JOIN' && /^(LEFT|RIGHT|INNER|FULL|OUTER|CROSS|NATURAL)$/.test(previous))) {
      const prefix = sql.slice(last,i)
      result += prefix.trimEnd()
      if (result) result += '\n' + '  '.repeat(Math.min(8,Math.max(0,depth) + Number(/^(ON|AND|OR)$/.test(word))))
      result += word
      last = i + word.length
    }
    if (word === '(') depth++
    previous = word
  }
  return (result + sql.slice(last)).trim()
}

type Stage = { label:string; sql:string }
export function planSteps(input:string): Stage[] {
  const end = { label:'RESULT',sql:input }
  if (/--|\/\*|\b(RECURSIVE|WINDOW|OVER|EXCEPT|INTERSECT|OFFSET)\b/i.test(input)) return [end]
  const stages:Stage[] = []
  function add(label:string,sql:string) {
    if (stages.length < 20) stages.push({label,sql})
  }
  function parse(sql:string, prefix='', level=0) {
    if (level>3 || stages.length>=20) return
    let depth=0
    const parts:{key:string;i:number}[]=[]
    for (const m of sql.matchAll(tokens)) {
      const key=m[0].toUpperCase()
      if(key==='(') depth++
      else if(key===')') depth--
      else if(!depth && /^(SELECT|FROM|WHERE|GROUP|HAVING|ORDER|LIMIT|UNION|LEFT|INNER|JOIN)$/.test(key)){
        if(key==='JOIN' && /^(LEFT|INNER)$/.test(parts.at(-1)?.key??'')) continue
        parts.push({key,i:m.index!})
      }
    }
    const pos=(key:string)=>parts.find(p=>p.key===key)?.i ?? sql.length
    const select=pos('SELECT')
    if(select===sql.length) return
    if(select>0){
      const withSql=sql.slice(0,select)
      const cte=withSql.match(/^WITH\s+(\w+)\s+AS\s*\(([\s\S]+)\)\s*$/i)
      if(!cte || prefix) return
      parse(cte[2].trim(),'',level+1)
      add('WITH',withSql+'SELECT * FROM '+cte[1])
      prefix=withSql
      sql=sql.slice(select)
      parse(sql,prefix,level+1)
      return
    }
    const order=Math.min(pos('ORDER'),pos('LIMIT'))
    if(pos('UNION')<sql.length){
      const unions=parts.filter(p=>p.key==='UNION')
      let start=0
      for(const u of unions){
        add('SELECT',prefix+sql.slice(start,u.i))
        start=u.i+sql.slice(u.i).match(/^UNION\s+(?:ALL\s+)?/i)![0].length
      }
      add('SELECT',prefix+sql.slice(start,order))
      add(/\bUNION\s+ALL\b/i.test(sql)?'UNION ALL':'UNION',prefix+sql.slice(0,order))
    } else {
      const from=pos('FROM')
      if(from===sql.length)return
      for(const [j,part] of parts.entries()){
        if(part.i<from || part.i>=order) continue
        const stop=parts[j+1]?.i??sql.length
        if(part.key==='WHERE'){
          const sub=sql.slice(part.i,stop).match(/\(\s*(SELECT\s+[^;]+)\)\s*$/i)
          if(sub) add('SUBQUERY',prefix+sub[1])
        }
        const label=part.key==='LEFT'?'LEFT JOIN':part.key==='INNER'?'JOIN':part.key==='GROUP'?'GROUP BY':part.key
        if(part.key==='GROUP'||part.key==='HAVING') add(label,prefix+sql.slice(0,stop))
        else add(label,prefix+'SELECT * '+sql.slice(from,stop))
      }
      if(pos('GROUP')===sql.length) add('SELECT',prefix+sql.slice(0,order))
    }
    if(pos('ORDER')<sql.length) add('ORDER BY',prefix+sql.slice(0,pos('LIMIT')))
    if(pos('LIMIT')<sql.length) add('LIMIT',prefix+sql)
  }
  try { parse(input.trim().replace(/;$/,'').trim()) } catch { return [end] }
  const last=stages.at(-1)
  if(last && last.sql.trim()===input.trim().replace(/;$/,'').trim()) stages.pop()
  return [...stages,{...end,label:last?.label && last.sql.trim()===input.trim().replace(/;$/,'').trim()?last.label:'RESULT'}]
}
