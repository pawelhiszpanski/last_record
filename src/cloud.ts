import type { SupabaseClient, User } from '@supabase/supabase-js'
import { decodeProgress, type Progress } from './progress'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

type Status = 'guest' | 'loading' | 'choice' | 'saving' | 'saved' | 'offline'
type Copy = { revision: number; progress: Progress }
type LocalCopy = Copy & { pending: boolean }
type Choice = { local: Progress; remote: Copy | null }

function compare(progress: Progress) {
  return JSON.stringify(progress, (_, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)))
      : value)
}

function hasGame(progress: Progress) {
  return Boolean(Object.keys(progress.times).length || Object.keys(progress.drafts).length ||
    progress.library || Object.keys(progress.study).length || Object.keys(progress.lessons).length || progress.notebook || progress.approach)
}

export function createCloud(hooks: {
  current: () => Progress
  checkpoint: () => void
  replace: (progress: Progress) => void
  replaceGuest: () => void
  changed: () => void
}) {
  const configured = Boolean(url && key?.startsWith('sb_publishable_'))
  const clientPromise = configured
    ? import('@supabase/supabase-js').then(({ createClient }) => createClient(url!, key!, {
      auth: { detectSessionInUrl: false },
    }))
    : undefined
  let user: User | null = null
  let status: Status = 'guest'
  let choice: Choice | undefined
  let local: LocalCopy | undefined
  let activeId: string | undefined
  let started = false
  let generation = 0
  let timer: number | undefined
  let writing: LocalCopy | undefined
  let fingerprint = ''

  function setStatus(next: Status) {
    status = next
    hooks.changed()
  }

  const cacheKey = (id: string) => 'ostatni-rekord-cloud-v1:' + id

  function readCache(id: string): LocalCopy | undefined {
    try {
      const raw = JSON.parse(localStorage.getItem(cacheKey(id)) ?? 'null')
      if (raw && Number.isSafeInteger(raw.revision) && raw.revision >= 0) {
        return { revision: raw.revision, pending: raw.pending === true, progress: decodeProgress(raw.progress) }
      }
    } catch { /* The live session still works if local storage is unavailable. */ }
  }

  function writeCache() {
    try {
      if (activeId && local) localStorage.setItem(cacheKey(activeId), JSON.stringify(local))
      return true
    } catch { return false }
  }

  async function fetchSave(client: SupabaseClient, id: string): Promise<Copy | null> {
    const { data, error } = await client.from('game_saves').select('revision,progress').eq('user_id', id).maybeSingle()
    if (error) throw error
    return data ? { revision: data.revision, progress: decodeProgress(data.progress) } : null
  }

  function activate(id: string, snapshot: LocalCopy, next: Status) {
    hooks.checkpoint()
    activeId = id
    local = snapshot
    fingerprint = compare(snapshot.progress)
    writeCache()
    setStatus(next)
    hooks.replace(structuredClone(snapshot.progress))
    if (snapshot.pending && !choice && next !== 'offline') schedule()
  }

  async function connect(person: User) {
    const turn = ++generation
    const id = person.id
    const cached = activeId === id ? local : readCache(id)
    choice = undefined
    setStatus('loading')
    try {
      const remote = await fetchSave((await clientPromise)!, id)
      if (turn !== generation) return
      hooks.checkpoint()
      const candidate = cached?.pending ? cached.progress : !cached ? hooks.current() : undefined
      if (candidate && (cached?.pending || hasGame(candidate))) {
        if (remote && compare(candidate) === compare(remote.progress)) {
          activate(id, { ...remote, pending: false }, 'saved')
        } else if (cached && cached.revision === (remote?.revision ?? 0)) {
          activate(id, cached, 'saving')
        } else {
          choice = { local: structuredClone(candidate), remote }
          if (cached) activate(id, cached, 'choice')
          else setStatus('choice')
        }
      } else {
        activate(id, { revision: remote?.revision ?? 0, progress: remote?.progress ?? emptySave(), pending: false },
          remote ? 'saved' : 'saving')
        if (!remote) {
          local!.pending = true
          writeCache()
          schedule()
        }
      }
    } catch {
      if (turn !== generation) return
      if (cached) activate(id, cached, 'offline')
      else setStatus('offline')
    }
  }

  function emptySave(): Progress {
    const { language, introSeen } = hooks.current()
    return { ...decodeProgress(undefined), language, introSeen }
  }

  function receiveUser(person: User | null) {
    if (person?.id === user?.id) return
    const hadAccount = Boolean(activeId)
    hooks.checkpoint()
    user = person
    generation++
    activeId = undefined
    local = undefined
    choice = undefined
    window.clearTimeout(timer)
    if (hadAccount) hooks.replaceGuest()
    if (person) void connect(person)
    else setStatus('guest')
  }

  async function flush() {
    const snapshot = local
    const id = activeId
    if (!snapshot?.pending || !id || choice || writing === snapshot) return
    writing = snapshot
    const progress = snapshot.progress
    const revision = snapshot.revision + 1
    setStatus('saving')
    try {
      const client = (await clientPromise)!
      if (local !== snapshot) return
      const table = client.from('game_saves')
      const update = snapshot.revision
        ? table.update({ progress, revision, updated_at: new Date().toISOString() }).eq('user_id', id).eq('revision', snapshot.revision)
        : table.insert({ user_id: id, progress, revision })
      const { data, error } = await update.select('revision').maybeSingle()
      if (local !== snapshot) return
      if (error && error.code !== '23505') throw error
      if (!data) {
        const remote = await fetchSave(client, id)
        if (local !== snapshot) return
        if (!remote || compare(snapshot.progress) !== compare(remote.progress)) {
          choice = { local: snapshot.progress, remote }
          setStatus('choice')
          return
        }
        snapshot.revision = remote.revision
        snapshot.pending = false
      } else {
        snapshot.revision = data.revision
        snapshot.pending = snapshot.progress !== progress
      }
      writeCache()
      setStatus(snapshot.pending ? 'saving' : 'saved')
      if (snapshot.pending) schedule()
    } catch {
      if (local === snapshot) setStatus('offline')
    } finally {
      if (writing === snapshot) writing = undefined
    }
  }

  function schedule() {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => void flush(), 650)
  }

  return {
    configured,
    get user() { return user },
    get status() { return status },
    get choice() { return choice },
    get active() { return Boolean(activeId) },
    start() {
      if (!clientPromise || started) return
      started = true
      void clientPromise.then(client => {
        client.auth.onAuthStateChange((_, session) => {
          window.setTimeout(() => receiveUser(session?.user ?? null), 0)
        })
      }).catch(() => setStatus('offline'))
      window.addEventListener('online', () => this.retry())
    },
    stage(progress: Progress) {
      if (!local) return false
      const next = compare(progress)
      if (next !== fingerprint) {
        fingerprint = next
        local.progress = structuredClone(progress)
        local.pending = true
        if (!choice) {
          setStatus('saving')
          schedule()
        }
      }
      return writeCache()
    },
    async sendCode(email: string) {
      const client = (await clientPromise)!
      const { error } = await client.auth.signInWithOtp({ email })
      if (error) throw error
    },
    async verify(email: string, token: string) {
      const client = (await clientPromise)!
      const { data, error } = await client.auth.verifyOtp({ email, token, type: 'email' })
      if (error || !data.user) throw error ?? new Error('No user returned')
      receiveUser(data.user)
    },
    choose(useLocal: boolean) {
      if (!user || !choice) return
      const remote = choice.remote
      hooks.checkpoint()
      const selected = useLocal ? hooks.current() : remote?.progress ?? emptySave()
      choice = undefined
      const pending = useLocal || !remote
      activate(user.id, { progress: structuredClone(selected), revision: remote?.revision ?? 0, pending }, pending ? 'saving' : 'saved')
    },
    retry() {
      if (!user || choice || status === 'loading') return
      if (activeId && local?.pending) void flush()
      else void connect(user)
    },
    async signOut() {
      hooks.checkpoint()
      await flush()
      const client = (await clientPromise)!
      const { error } = await client.auth.signOut({ scope: 'local' })
      if (error) throw error
      receiveUser(null)
    },
  }
}
