import initSqlJs from 'sql.js'
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url'
import { missions, tables } from './case'
import { practices, practiceTables } from './practice'
import { planSteps } from './querySteps'

const sqlite = initSqlJs({ locateFile: () => wasmUrl })

self.onmessage = async ({ data }: MessageEvent<{ id: string; sql: string; practice?: boolean; preview?: string; trace?: boolean }>) => {
  try {
    const mission = data.practice ? data.id==='lab' && (data.preview||data.trace)
      ? {...practices['00'],tables:Object.keys(practiceTables)} : practices[data.id] : missions.find(item => item.id === data.id)
    if (!mission) throw new Error('Nieznana misja.')
    const availableTables: Record<string, { sql: string }> = data.practice ? practiceTables : tables
    const SQL = await sqlite
    const db = new SQL.Database()
    try {
      for (const table of mission.tables) db.run(availableTables[table].sql)
      db.run('PRAGMA query_only = ON')
      if (data.preview && mission.tables.some(name => name === data.preview)) {
        const fields = db.exec(`PRAGMA table_info("${data.preview}")`)[0].values
        const rows = db.exec(`SELECT * FROM "${data.preview}"`)[0]?.values ?? []
        self.postMessage({ fields, rows })
        return
      }
      const input = data.sql.trim()
      const meaningful = input.replace(/^(?:\s|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)+/, '')
      if (!/^(SELECT|WITH)\b/i.test(meaningful)) {
        if (!/^[A-Z]+\b/i.test(meaningful) || /^(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|PRAGMA|REPLACE|ATTACH|DETACH|VACUUM|BEGIN|COMMIT|ROLLBACK)\b/i.test(meaningful)) {
          throw new Error('Wpisz jedno zapytanie odczytu rozpoczynające się od SELECT lub WITH.')
        }
        // Let SQLite diagnose misspelled keywords such as SELEC.
        const statement = db.prepare(input)
        statement.free()
        throw new Error('Wpisz zapytanie SELECT lub WITH.')
      }
      const iterator: Iterator<ReturnType<typeof db.prepare>> = db.iterateStatements(input)
      try {
        const first = iterator.next()
        if (first.done) throw new Error('Wpisz zapytanie SQL.')
        const statement = first.value
        const columns = statement.getColumnNames()
        if (!columns.length) throw new Error('Zapytanie musi zwracać dane i działać w trybie odczytu.')
        const rows = []
        while (statement.step()) {
          if (rows.length === 250) throw new Error('Za dużo wierszy. Zawęź zapytanie do maksymalnie 250 wyników.')
          rows.push(statement.get())
        }
        if (!iterator.next().done) throw new Error('W jednej próbie użyj jednego zapytania.')
        if (data.trace) {
          const plan = planSteps(input)
          const stages = []
          for (const step of plan.slice(0,-1)) {
            try {
              const s = db.prepare(step.sql)
              try {
                const sample = []
                while (sample.length < 251 && s.step()) sample.push(s.get())
                stages.push({ ...step, columns:s.getColumnNames(), rows:sample.slice(0,250), truncated:sample.length>250 })
              } finally { s.free() }
            } catch { /* Correlated subqueries may need their outer scope. */ }
          }
          stages.push({ ...plan.at(-1), columns, rows })
          self.postMessage({ stages })
          return
        }
        const expected = db.exec(mission.answer)[0]
        const submitted = rows.map(row => JSON.stringify(row))
        const goal = expected.values.map(row => JSON.stringify(row))
        const sameRows = JSON.stringify([...submitted].sort()) === JSON.stringify([...goal].sort())
        const difference = columns.length !== expected.columns.length ? 'columns'
          : rows.length !== expected.values.length ? 'rows'
          : !sameRows ? 'values'
          : mission.ordered && JSON.stringify(submitted) !== JSON.stringify(goal) ? 'order'
          : null
        const remaining = new Map<string, number>()
        for (const key of goal) remaining.set(key, (remaining.get(key) ?? 0) + 1)
        let matched = 0
        const marks:string[]=[]
        for (const key of submitted) {
          const count = remaining.get(key) ?? 0
          marks.push(difference==='order' && goal[marks.length]!==key?'order':
            count?'ok':remaining.has(key)?'duplicate':'extra')
          if (count) {
            matched++
            remaining.set(key, count - 1)
          }
        }
        const swapped = difference === 'values' && columns.length === 2 &&
          JSON.stringify(rows.map(([a, b]) => JSON.stringify([b, a])).sort()) === JSON.stringify([...goal].sort())
        // Isolated fixtures never change the evidence shown to the player.
        const checks:boolean[]=[]
        if (!difference) for (const variant of [0,1]) {
          const test = new SQL.Database()
          try {
            for(const table of mission.tables){
              test.run(availableTables[table].sql)
              if (!data.practice) {
                test.run(`DELETE FROM "${table}" WHERE rowid % 2 = ${variant}`)
              } else if(table==='books'){
                test.run(variant
                  ? "UPDATE books SET year=2019 WHERE year>2020; INSERT INTO books VALUES(6,'Moon',2020,'crime')"
                  : "INSERT INTO books VALUES(6,'Echo',2025,'crime'),(7,'Lake',2020,'science'); UPDATE books SET title='Sun' WHERE id=1")
              } else if(table==='loans'){
                test.run(variant
                  ? "DELETE FROM loans WHERE id IN (11,14,16); INSERT INTO loans VALUES(8,2,'South','2026-03-01',NULL),(20,2,'East','2026-03-01','2026-03-04')"
                  : "UPDATE loans SET branch='South' WHERE id=14; INSERT INTO loans VALUES(19,2,'West','2026-02-01',NULL),(21,1,'West','2026-01-31','2026-02-21'),(22,3,'East','2026-02-03','2026-02-21')")
              } else if(table==='price_history'){
                test.run(variant ? 'DELETE FROM price_history WHERE version=2' : 'INSERT INTO price_history VALUES(1,4,12),(2,3,14)')
              }
            }
            test.run('PRAGMA query_only = ON')
            const read=(sql:string)=>{
              const s=test.prepare(sql)
              try {
                const values:string[]=[]
                while(s.step()){
                  if(values.length>=250)return null
                  values.push(JSON.stringify(s.get()))
                }
                return JSON.stringify(mission.ordered?values:values.sort())
              } finally {s.free()}
            }
            const target=read(mission.answer)
            try { checks.push(target!==null && target===read(input)) }
            catch { checks.push(false) }
          } finally {test.close()}
        }
        const firstMismatch=marks.findIndex(mark=>mark!=='ok')
        self.postMessage({ columns, rows, difference:data.practice && checks.includes(false)?'variant':difference,
          checks, firstMismatch, marks, repeated:marks.includes('duplicate'),
          swapped, extra: submitted.length - matched,
          missing: goal.length - matched, expectedColumns: expected.columns.length, expectedRows: expected.values.length })
      } finally {
        iterator.return?.()
      }
    } finally {
      db.close()
    }
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : String(error) })
  }
}
