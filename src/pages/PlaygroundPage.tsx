import { ArrowRight, Bot, Braces, Code2, Layers3, Orbit, Search, SlidersHorizontal, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

const playgrounds = [
  { title: 'Python', text: 'Write and run Python directly in your browser. Start with variables, lists, functions, and simple calculations.', level: 'Start here', focus: 'Programming', icon: Code2, to: '/playground/python' },
  { title: 'Tokens', text: 'See how a sentence can be broken into smaller pieces for an AI model to process.', level: 'Start here', focus: 'Language models', icon: Braces, to: '/playground/tokens' },
  { title: 'Context windows', text: 'Explore how much information an AI model can consider at one time.', level: 'Foundations', focus: 'Language models', icon: Layers3, to: '/playground/context' },
  { title: 'Temperature', text: 'See how randomness can change the style of generated responses.', level: 'Foundations', focus: 'Model behavior', icon: SlidersHorizontal, to: '/playground/temperature' },
  { title: 'Prompt builder', text: 'Put together a clear request with instructions, context, and a goal.', level: 'Foundations', focus: 'Application design', icon: Sparkles, to: '/playground/prompt-builder' },
  { title: 'Embeddings', text: 'Compare sentences by meaning with a small model that runs in your browser.', level: 'Intermediate', focus: 'Search', icon: Orbit, to: '/playground/embeddings' },
  { title: 'AI agents', text: 'Watch a goal become a plan, tool choice, result, and next action.', level: 'Intermediate', focus: 'Systems', icon: Bot, to: '/playground/agents' },
]

export function PlaygroundPage() {
  const [search, setSearch] = useState('')
  const [selectedTopic, setSelectedTopic] = useState('All topics')
  const topics = ['All topics', ...new Set(playgrounds.map(({ focus }) => focus))]
  const filteredPlaygrounds = playgrounds.filter(({ title, text, focus }) => {
    const matchesSearch = `${title} ${text} ${focus}`.toLowerCase().includes(search.trim().toLowerCase())
    return matchesSearch && (selectedTopic === 'All topics' || focus === selectedTopic)
  })

  return <div><section className="shell max-w-7xl py-16 sm:py-20"><p className="eyebrow">Interactive learning</p><h1 className="section-title mt-3">Learn by doing.</h1><p className="mt-5 max-w-2xl text-lg leading-8 text-muted">Reading about AI is useful. Seeing it work makes it click. Start with Python or Tokens, then choose a focused experiment when you are ready to go deeper.</p><div className="mt-8 grid max-w-3xl gap-3 sm:grid-cols-[1fr_auto]"><label className="relative block"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" /><input type="search" aria-label="Search playgrounds" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search playgrounds" className="w-full rounded-xl border border-line bg-white py-3 pl-10 pr-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20" /></label><label className="flex items-center gap-2 text-sm font-bold text-teal"><span>Topic</span><select aria-label="Filter playgrounds by topic" value={selectedTopic} onChange={(event) => setSelectedTopic(event.target.value)} className="rounded-xl border border-line bg-white px-3 py-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20">{topics.map((topic) => <option key={topic}>{topic}</option>)}</select></label></div></section><section className="shell max-w-7xl pb-24" aria-label="Playgrounds">{filteredPlaygrounds.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{filteredPlaygrounds.map(({ title, text, level, focus, icon: Icon, to }) => <Link to={to} key={title}><div className="h-full rounded-2xl border border-line bg-white p-6 transition-transform hover:-translate-y-1 hover:shadow-soft"><div className="flex items-start justify-between gap-3"><Icon size={25} className="text-teal" /><span className="rounded-full bg-mist px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-teal">{level}</span></div><h2 className="mt-8 font-display text-2xl font-bold text-teal">{title}</h2><p className="mt-3 leading-7 text-muted">{text}</p><div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4"><span className="text-xs font-bold uppercase tracking-widest text-muted">{focus}</span><span className="inline-flex items-center text-sm font-bold text-teal">Try it <ArrowRight size={16} className="ml-2" /></span></div></div></Link>)}</div> : <p className="rounded-xl bg-mist p-6 text-sm text-muted">No playgrounds match those filters.</p>}</section></div>
}
