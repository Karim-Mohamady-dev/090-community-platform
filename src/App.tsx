import { useEffect, useMemo, useRef, useState } from 'react'
import { ChatCircle, Eye, EyeSlash, Heart, Lightbulb, MagnifyingGlass, Plus, ThumbsUp, Trash, X } from '@phosphor-icons/react'
import { LangProvider, LangSwitcher, useI18n } from './i18n'
import { seedPosts, type Comment, type Post, type Topic } from './data'

const TOPICS: ('all' | Topic)[] = ['all', 'tech', 'cooking', 'design', 'gardening', 'photography']
const LS = 'circletalk-state-v1'

interface State { userPosts: Post[]; hidden: string[]; deleted: string[]; myReactions: Record<string, 'like' | 'heart' | 'think'>; extraComments: Record<string, Comment[]> }

function loadState(): State {
  try { return { userPosts: [], hidden: [], deleted: [], myReactions: {}, extraComments: {}, ...JSON.parse(localStorage.getItem(LS) || '{}') } } catch { return { userPosts: [], hidden: [], deleted: [], myReactions: {}, extraComments: {} } }
}

function Tagline() {
  const { t } = useI18n()
  const ref = useRef<HTMLParagraphElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ob = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); ob.disconnect() } }, { threshold: 0.3 })
    ob.observe(el)
    return () => ob.disconnect()
  }, [])
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 text-center">
      <p ref={ref} className="heading-3" aria-label={t('tagline')}>
        {t('tagline').split(' ').map((w, i) => (
          <span key={i} className="motion-base inline-block me-2" style={{ opacity: visible ? 1 : 0.3, transitionDelay: `${Math.min(i * 60, 600)}ms` }}>{w}</span>
        ))}
      </p>
    </section>
  )
}

function PostCard({ post, state, onReact, onHide, onDelete, onComment }: {
  post: Post; state: State
  onReact: (id: string, kind: 'like' | 'heart' | 'think') => void
  onHide: (id: string) => void; onDelete: (id: string) => void
  onComment: (id: string, author: string, body: string) => void
}) {
  const { t, lang } = useI18n()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [body, setBody] = useState('')
  const [err, setErr] = useState('')
  const comments = [...post.comments, ...(state.extraComments[post.id] || [])]
  const mine = state.myReactions[post.id]
  const counts = { ...post.reactions }
  if (mine) counts[mine] += 1
  const reactBtn = (kind: 'like' | 'heart' | 'think', Icon: typeof ThumbsUp, label: string) => (
    <button key={kind} type="button" onClick={() => onReact(post.id, kind)} aria-pressed={mine === kind}
      className={`button-sm motion-hover flex items-center gap-1 rounded-full border px-3 py-1 ${mine === kind ? 'border-accent bg-accent-soft text-accent' : 'border-line'}`}>
      <Icon size={16} weight={mine === kind ? 'fill' : 'regular'} /> {label} {counts[kind]}
    </button>
  )
  const addComment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!body.trim()) { setErr(t('composer.errEmpty')); return }
    onComment(post.id, name.trim() || 'Guest', body.trim())
    setBody(''); setName(''); setErr('')
  }
  return (
    <article className="rounded-2xl border border-line bg-white p-4 sm:p-6">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white" style={{ backgroundColor: post.color }} aria-hidden="true">{post.initials}</div>
        <div className="min-w-0 flex-1">
          <h3 className="title-2">{lang === 'ar' ? post.titleAr : post.titleEn}</h3>
          <p className="caption-2 mt-1 text-neutral-500">{post.author} · {post.at} · {t(`topics.${post.topic}`)}</p>
        </div>
        <div className="flex gap-1">
          <button type="button" onClick={() => onHide(post.id)} aria-label={t('post.hidePost')} className="rounded-full border border-line p-2 motion-hover hover:bg-surface"><EyeSlash size={18} /></button>
          <button type="button" onClick={() => onDelete(post.id)} aria-label={t('common.delete')} className="rounded-full border border-line p-2 motion-hover hover:bg-surface"><Trash size={18} /></button>
        </div>
      </div>
      <p className="body-3 mt-4 text-neutral-600">{lang === 'ar' ? post.bodyAr : post.bodyEn}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {reactBtn('like', ThumbsUp, t('reactions.like'))}
        {reactBtn('heart', Heart, t('reactions.heart'))}
        {reactBtn('think', Lightbulb, t('reactions.think'))}
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="button-sm motion-hover flex items-center gap-1 rounded-full border border-line px-3 py-1">
          <ChatCircle size={16} /> {comments.length} {t('post.comments')}
        </button>
      </div>
      {open && (
        <div className="mt-4 border-t border-line pt-4">
          {comments.length === 0 ? (
            <p className="caption-2 text-neutral-500">{t('post.writeComment')}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {comments.map((c) => (
                <li key={c.id} className="rounded-xl bg-surface p-3">
                  <p className="title-4">{c.author} <span className="caption-5 font-normal text-neutral-500">{c.at}</span></p>
                  <p className="body-6 mt-1">{c.body}</p>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={addComment} className="mt-4 flex flex-col gap-2" noValidate>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('post.yourName')} className="body-3 w-full rounded-xl border border-line px-4 py-2" />
            <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder={t('post.writeComment')} rows={2} className="body-3 w-full rounded-xl border border-line px-4 py-2" />
            {err && <span role="alert" className="caption-2 text-[#b91c1c]">{err}</span>}
            <button type="submit" className="button-sm motion-hover self-start rounded-xl bg-ink px-3 py-2 text-white active:scale-[0.98]">{t('post.reply')}</button>
          </form>
        </div>
      )}
    </article>
  )
}

function Composer({ onPost, onClose }: { onPost: (p: Post) => void; onClose: () => void }) {
  const { t, lang } = useI18n()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [topic, setTopic] = useState<Topic>('tech')
  const [name, setName] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!title.trim()) errs.title = t('composer.errTitle')
    if (!body.trim()) errs.body = t('composer.errEmpty')
    setErrors(errs)
    if (Object.keys(errs).length) return
    const author = name.trim() || (lang === 'ar' ? 'ضيف' : 'Guest')
    onPost({
      id: `u-${Date.now()}`, author, initials: author.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase(),
      topic, titleEn: title, titleAr: title, bodyEn: body, bodyAr: body,
      at: new Date().toISOString().slice(0, 10), color: '#0f766e',
      reactions: { like: 0, heart: 0, think: 0 }, comments: [],
    })
  }
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true" onClick={onClose}>
      <form onSubmit={submit} noValidate onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-2xl bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="heading-6">{t('nav.new')}</h2>
          <button type="button" onClick={onClose} aria-label={t('common.close')} className="rounded-full border border-line p-2"><X size={18} /></button>
        </div>
        <div className="mt-4 flex flex-col gap-4">
          <label className="flex flex-col gap-2"><span className="title-4">{t('post.yourName')}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className="body-3 w-full rounded-xl border border-line px-4 py-2" /></label>
          <label className="flex flex-col gap-2"><span className="title-4">{t('composer.topic')}</span>
            <select value={topic} onChange={(e) => setTopic(e.target.value as Topic)} className="body-3 w-full rounded-xl border border-line px-4 py-2">
              {TOPICS.filter((x) => x !== 'all').map((x) => <option key={x} value={x}>{t(`topics.${x}`)}</option>)}
            </select></label>
          <label className="flex flex-col gap-2"><span className="title-4">{t('composer.title')}</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="body-3 w-full rounded-xl border border-line px-4 py-2" />
            {errors.title && <span role="alert" className="caption-2 text-[#b91c1c]">{errors.title}</span>}</label>
          <label className="flex flex-col gap-2"><span className="title-4">{t('composer.placeholder')}</span>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} className="body-3 w-full rounded-xl border border-line px-4 py-2" />
            {errors.body && <span role="alert" className="caption-2 text-[#b91c1c]">{errors.body}</span>}</label>
          <button type="submit" className="button-md motion-hover rounded-xl bg-accent px-3 py-2 text-white active:scale-[0.98]">{t('composer.post')}</button>
        </div>
      </form>
    </div>
  )
}

function AppInner() {
  const { t } = useI18n()
  const [state, setState] = useState<State>(loadState)
  const [topic, setTopic] = useState<'all' | Topic>('all')
  const [query, setQuery] = useState('')
  const [showHidden, setShowHidden] = useState(false)
  const [composerOpen, setComposerOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  useEffect(() => { const id = setTimeout(() => setLoading(false), 500); return () => clearTimeout(id) }, [])
  useEffect(() => { try { localStorage.setItem(LS, JSON.stringify(state)) } catch { /* ignore */ } }, [state])

  const allPosts = useMemo(() => [...state.userPosts, ...seedPosts], [state.userPosts])
  const visible = allPosts.filter((p) => !state.deleted.includes(p.id))
  const shown = visible.filter((p) => {
    const isHidden = state.hidden.includes(p.id)
    if (isHidden && !showHidden) return false
    return (topic === 'all' || p.topic === topic)
      && (!query.trim() || p.titleEn.toLowerCase().includes(query.toLowerCase()) || p.titleAr.includes(query) || p.bodyEn.toLowerCase().includes(query.toLowerCase()))
  })
  const hiddenCount = visible.filter((p) => state.hidden.includes(p.id)).length

  return (
    <div className="min-h-screen bg-white text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-4">Skip to content</a>
      <header className="sticky top-4 z-40 mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-white/90 px-4 py-2 shadow-sm backdrop-blur">
        <a href="#" className="title-1 font-semibold text-accent">{t('app.name')}</a>
        <nav className="hidden items-center gap-4 md:flex" aria-label="Main">
          <a href="#topics" className="title-4">{t('nav.topics')}</a>
          <a href="#how" className="title-4">{t('nav.how')}</a>
          <a href="#faq" className="title-4">{t('nav.faq')}</a>
        </nav>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setComposerOpen(true)} className="button-sm motion-hover flex items-center gap-1 rounded-full bg-accent px-3 py-2 text-white active:scale-[0.98]"><Plus size={16} /> {t('nav.new')}</button>
          <LangSwitcher />
        </div>
      </header>

      <main id="main">
        <section className="mx-auto max-w-3xl px-4 pt-16 pb-8 text-center sm:pt-24">
          <p className="caption-4 inline-block rounded-full bg-accent-soft px-3 py-1 text-accent">{t('hero.proof')}</p>
          <h1 className="heading-1 hero-gradient-light mx-auto mt-6 max-w-[680px]">{t('hero.title')}</h1>
          <p className="body-3 mx-auto mt-6 max-w-[680px] text-neutral-600">{t('hero.subtitle')}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <a href="#topics" className="button-md motion-hover rounded-xl bg-accent px-3 py-2 text-white active:scale-[0.98]">{t('hero.cta')}</a>
            <a href="#how" className="button-md motion-hover rounded-xl border border-line px-3 py-2 active:scale-[0.98]">{t('hero.ctaSecondary')}</a>
          </div>
        </section>

        <Tagline />

        <section id="topics" className="mx-auto max-w-6xl px-4 pb-16">
          <div className="flex flex-col gap-4">
            <label className="relative">
              <span className="sr-only">{t('search.placeholder')}</span>
              <MagnifyingGlass size={20} className="absolute top-3 start-3 text-neutral-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search.placeholder')} className="body-3 w-full rounded-xl border border-line bg-white py-2 pe-4 ps-10" />
            </label>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t('topics.title')}>
              {TOPICS.map((x) => (
                <button key={x} type="button" onClick={() => setTopic(x)} aria-pressed={topic === x}
                  className={`button-sm motion-hover rounded-full border px-3 py-2 ${topic === x ? 'border-accent bg-accent text-white' : 'border-line'}`}>
                  {x === 'all' ? t('topics.all') : t(`topics.${x}`)}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2">
              <p className="caption-2 text-neutral-500">{shown.length} {t('search.results')}</p>
              {hiddenCount > 0 && (
                <button type="button" onClick={() => setShowHidden((v) => !v)} className="button-sm motion-hover flex items-center gap-1 rounded-full border border-line px-3 py-2">
                  <Eye size={16} /> {t('post.showHidden')} ({hiddenCount})
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="mt-8 flex flex-col gap-4" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-surface" />)}</div>
          ) : shown.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-line bg-surface p-8 text-center">
              <p className="title-1">{t('search.noResults')}</p>
              <p className="body-3 mt-2 text-neutral-600">{t('search.noResultsHint')}</p>
              <button type="button" onClick={() => { setQuery(''); setTopic('all') }} className="button-sm motion-hover mt-4 rounded-xl bg-ink px-3 py-2 text-white">{t('search.clear')}</button>
            </div>
          ) : (
            <div className="mt-8 flex flex-col gap-4">
              {shown.map((p) => (
                <PostCard key={p.id} post={p} state={state}
                  onReact={(id, kind) => setState((s) => ({ ...s, myReactions: { ...s.myReactions, [id]: s.myReactions[id] === kind ? undefined as never : kind } }))}
                  onHide={(id) => setState((s) => ({ ...s, hidden: s.hidden.includes(id) ? s.hidden.filter((x) => x !== id) : [...s.hidden, id] }))}
                  onDelete={(id) => setState((s) => ({ ...s, deleted: [...s.deleted, id] }))}
                  onComment={(id, author, body) => setState((s) => ({ ...s, extraComments: { ...s.extraComments, [id]: [...(s.extraComments[id] || []), { id: `c-${Date.now()}`, author, body, at: new Date().toISOString().slice(0, 10) }] } }))}
                />
              ))}
            </div>
          )}
        </section>

        <section id="how" className="bg-surface py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="heading-3 text-center">{t('how.title')}</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {(['s1', 's2', 's3'] as const).map((s, i) => (
                <article key={s} className="rounded-2xl border border-line bg-white p-6">
                  <p className="heading-5 text-accent">{i + 1}</p>
                  <h3 className="title-1 mt-4">{t(`how.${s}t`)}</h3>
                  <p className="body-3 mt-2 text-neutral-600">{t(`how.${s}d`)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl px-4 pb-16 pt-16">
          <h2 className="heading-3 text-center">{t('faq.title')}</h2>
          <div className="mt-8 flex flex-col gap-4">
            {(['q1', 'q2', 'q3'] as const).map((q, i) => (
              <details key={q} className="rounded-2xl border border-line p-4">
                <summary className="title-3 cursor-pointer">{t(`faq.${q}`)}</summary>
                <p className="body-3 mt-2 text-neutral-600">{t(`faq.a${i + 1}`)}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 text-center sm:flex-row sm:justify-between">
          <p className="caption-2 text-neutral-500">{t('footer.note')}</p>
          <div className="flex gap-4">
            <a href="#" className="caption-2">{t('footer.privacy')}</a>
            <a href="#" className="caption-2">{t('footer.terms')}</a>
          </div>
        </div>
      </footer>

      {composerOpen && <Composer onClose={() => setComposerOpen(false)} onPost={(p) => { setState((s) => ({ ...s, userPosts: [p, ...s.userPosts] })); setComposerOpen(false) }} />}
    </div>
  )
}

export default function App() {
  return <LangProvider storageKey="circletalk-lang"><AppInner /></LangProvider>
}
