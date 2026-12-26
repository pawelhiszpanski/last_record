import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const wasm = require.resolve('sql.js/dist/sql-wasm.wasm')
const bundle = await build({
  stdin: { contents: `
    import './src/sql.worker'
    export { available, decodeProgress, recordTime } from './src/progress'
    export { scenes, hearing } from './src/story'
    export { missions, chapters } from './src/case'
    export { briefingGoals } from './src/briefings'
    export { practices } from './src/practice'
    export { drills } from './src/drills'
    export { lessons } from './src/lessons'
    export { englishLessons } from './src/lessons.en'
    export { formatSql } from './src/querySteps'
    export { tables } from './src/case'
    export { practiceTables } from './src/practice'
    export { meaning } from './src/dictionary'
    export { diagnose } from './src/diagnostics'
    export { record, suggest, micro } from './src/learning'
  `, resolveDir: process.cwd() },
  platform: 'node', format: 'cjs', write: false, bundle: true, external: ['sql.js'],
  plugins: [{ name: 'local-wasm', setup(b) {
    b.onResolve({ filter: /wasm\?url$/ }, args => ({path: args.path, namespace: 'wasm'}))
    b.onLoad({filter: /.*/, namespace:'wasm'}, () => ({contents: 'export default ' + JSON.stringify(wasm)}))
  }}]
})
let reply
const worker = { postMessage(data) { reply = data } }
const mod = {exports:{}}
new Function('module', 'require', 'self', bundle.outputFiles[0].text)(mod, require, worker)
const { practices, drills, diagnose } = mod.exports
const missions = mod.exports.missions.filter(m => m.id !== "F01")
async function run(id, sql, practice = true) {
  reply = undefined
  await worker.onmessage({data:{id,sql,practice}})
  return reply
}
for (const m of missions) {
  assert.equal(mod.exports.briefingGoals[m.id]?.length,2,m.id)
  for(const goal of mod.exports.briefingGoals[m.id])assert.ok(goal.trim()&&!/\b(SELECT|JOIN|WHERE)\b/.test(goal),m.id)
  const r=await run(m.id,m.answer,false)
  assert.equal(r.difference,null,m.id)
  assert.deepEqual(r.checks,[true,true],m.id)
}
for (const [id, task] of Object.entries(practices)) {
  const result = await run(id,task.answer)
  assert.equal(result.difference, null, id)
  assert.deepEqual(result.checks,[true,true],id)
  assert.ok(result.rows.length, id)
  if (task.starter) {
    const start = await run(id,task.starter)
    assert.ok(start.error || start.difference, id)
    if (id.endsWith('fix')) assert.ok(diagnose(task.starter,start.error,task.answer,start.rows?.length < result.rows.length),id)
  }
}
for (const [id, drill] of Object.entries(drills)) {
  const [sample,sql,choices,,index] = drill.predict
  const tables = sample.split(' · ').map(part => {
    const [table, values] = part.split(': ')
    const rows = values.startsWith('(') ? values : values.split(', ').map(v => '(' + (isNaN(Number(v)) ? "'" + v + "'" : v) + ')').join(',')
    return table + ' AS (VALUES ' + rows + ')'
  })
  const query = 'WITH ' + tables.join(', ') + (sql.startsWith('WITH ') ? ', ' + sql.slice(5) : ' ' + sql)
  const result = await run(id,query)
  assert.ok(!result.error, result.error)
  assert.equal(id === '07' ? String(result.rows.length) : result.rows.map(row => String(row[0] ?? 'NULL')).join(', '),choices.split('|')[index],id)
}
assert.ok((await run('00','SELECT year,title FROM books WHERE year > 2020')).swapped)
assert.match(diagnose(drills['05'].fix.starter,'',drills['05'].fix.answer,true),/LEFT JOIN/)
assert.match(diagnose("SELECT 'x = NULL' FROM books -- = NULL", '', practices['00'].answer),/granicznej/)
console.log(missions.length, 'missions,', Object.keys(practices).length, 'SQL tasks,', Object.keys(drills).length, 'predictions OK')
const {available, decodeProgress, recordTime, chapters, scenes, hearing} = mod.exports
const {record,suggest,micro}=mod.exports
assert.equal(decodeProgress({library:4}).library,4)
assert.equal(decodeProgress({library:9}).library,0)
assert.deepEqual((await run('B3',practices.B3.answer)).rows,[['East',1]])
assert.equal((await run('B3',"SELECT 'East',1")).difference,'variant')
await worker.onmessage({data:{id:'lab',practice:true,trace:true,sql:'SELECT COUNT(*) FROM books JOIN loans ON books.id=loans.book_id JOIN price_history ON books.id=price_history.book_id'}})
assert.ok(reply.stages.at(-1).rows[0][0]>0)
assert.equal((await run('00','SELECT title,year FROM books WHERE id IN (2,3)')).difference,'variant')
assert.equal((await run('00','SELECT title,year FROM books WHERE 2020 < year')).difference,null)
assert.equal((await run('00','SELECT title,year FROM books')).firstMismatch,0)
assert.deepEqual((await run('00','SELECT title,year FROM books ORDER BY id')).marks,['extra','ok','ok','extra','extra'])
const doubled=await run('00',practices['00'].answer+' UNION ALL '+practices['00'].answer)
assert.deepEqual(doubled.marks,['ok','ok','duplicate','duplicate'])
assert.equal(doubled.missing,0)
assert.equal((await run('00','SELECT title,year FROM books WHERE year>2023')).missing,1)
assert.deepEqual((await run('01fill','SELECT id FROM loans WHERE id IN (11,12) ORDER BY id DESC')).marks,['order','order'])
for(const {number:n} of chapters){
  const study=decodeProgress({}).study
  for(const mode of ['predict','fill','fix','solo']){
    const key=n+'/'+mode
    record(study,key,false,100)
    study[key].draft='SELECT'
    const saved=decodeProgress(JSON.parse(JSON.stringify({study}))).study
    assert.equal(saved[key].draft,'SELECT')
    assert.equal(suggest(saved,101).mode,mode)
    assert.equal(suggest(saved,101).n,n)
    record(study,key,true,200)
    assert.equal(study[key].draft,undefined)
    assert.equal(study[key].done,true)
  }
  assert.equal(suggest(study,201).rank,5)
  assert.equal(suggest(study,86400200).rank,2)
  assert.ok(micro(n).example)
}
console.log('Study profiles, reviews, saved drafts and additional fixtures OK')
const outcomes = ['public','private','verified'].map(disposition =>
  hearing({disposition, voteDeferred:disposition !== 'public', councilNotice:disposition === 'private' ? 'early' : 'late'}))
for (const language of [1,2]) {
  for (const turn of [2,3]) assert.equal(new Set(outcomes.map(scene => scene[turn][language])).size,3)
}
assert.equal(scenes({})['16'][1][3], 'question')
const get = id => mod.exports.missions.find(m => m.id === id)
assert.deepEqual(chapters.flatMap(c=>c.levels).sort(), mod.exports.missions.map(m=>m.id).sort())
for (const approach of ['private','official','wait']) {
  for (const order of [['08','09'],['09','08']]) {
    let save = decodeProgress({approach,seen:['01']})
    const clear = id => {
      assert.ok(available(save,get(id)), approach + ' blocked at ' + id)
      recordTime(save,id,'silver',5000)
      save = decodeProgress(JSON.parse(JSON.stringify(save)))
      assert.equal(save.approach,approach)
      assert.deepEqual(save.seen,['01'])
    }
    for (const id of ['P01','01','02','03','04','05','06','07',...order]) clear(id)
    if (approach !== 'private') {
      assert.equal(available(save,get('D01')), false)
      clear(approach === 'wait' ? 'T02' : 'T07')
    }
    clear('D01')
    for(let i=10;i<=24;i++) clear(String(i))
    clear('F01')
    for(const [key, [stamp,...lines]] of Object.entries(scenes(save))){
      assert.ok(get(key) && stamp && lines.length)
      for (const [actor,pl,en] of lines) assert.ok(actor>=0 && actor<6 && pl && en)
    }
  }
}
assert.deepEqual((await run('D01',get('D01').answer,false)).rows,[['MR-041','Marta Sowa']])
assert.equal((await run('D01',get('D01').answer.replace(' AND r.seal = o.seal',''),false)).difference,'rows')
console.log('All six route combinations, saved progress, portraits and original identification OK')
const {lessons,englishLessons,formatSql,tables,practiceTables,meaning}=mod.exports
for(const table of Object.values({...tables,...practiceTables})){
  for(const name of table.columns)assert.ok(meaning(name),name)
}
async function checkSteps(id,sql,practice){
  const normal=await run(id,sql,practice)
  assert.ok(!normal.error,normal.error)
  const formatted=formatSql(sql)
  assert.equal(formatSql(formatted),formatted,id)
  const result=await run(id,formatted,practice)
  assert.deepEqual(result.rows,normal.rows,id)
  await worker.onmessage({data:{id,practice,sql,trace:true}})
  assert.ok(reply.stages?.length>1,id+' '+JSON.stringify(reply))
  assert.deepEqual(reply.stages.at(-1).rows,normal.rows,id)
  assert.deepEqual(reply.stages.at(-1).columns,normal.columns,id)
}
for(const m of missions)await checkSteps(m.id,m.answer,false)
for(const [id,p] of Object.entries(practices))await checkSteps(id,p.answer,true)
for(const course of [lessons,englishLessons]){
  for(const [id,l] of Object.entries(course))await checkSteps(id,l.example,true)
}
console.log('Lab: SQL steps, formatter, PL/EN lessons and dictionary OK')


