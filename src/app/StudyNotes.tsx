import { useState } from 'react'
import { Bookmark, NotebookPen } from 'lucide-react'
import { Link } from 'react-router'
import { lessons, sources } from '../content'
import { readStored, writeStored } from './storage'
import { z } from 'zod'

const noteSchema = z.array(z.object({ id: z.string(), saved: z.boolean(), text: z.string() }))
function readNotes() {
  const parsed = noteSchema.safeParse(readStored('study-notes', []))
  return parsed.success ? parsed.data : []
}

export function LessonNote({ id }: { id: string }) {
  const [note, setNote] = useState(
    () => readNotes().find((n) => n.id === id) ?? { id, saved: false, text: '' },
  )
  const [expanded, setExpanded] = useState(false)
  function update(next: typeof note) {
    setNote(next)
    const records = readNotes().filter((n) => n.id !== id)
    if (next.saved || next.text.trim()) records.push(next)
    writeStored('study-notes', records)
  }
  return (
    <div className="notes-block">
      <div className="button-row">
        <button
          className="btn"
          aria-pressed={note.saved}
          onClick={() => update({ ...note, saved: !note.saved })}
        >
          <Bookmark size={14} fill={note.saved ? 'currentColor' : 'none'} />
          {note.saved ? 'Bookmarked' : 'Bookmark lesson'}
        </button>
        <button className="btn" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <NotebookPen size={14} />
          Study note
        </button>
      </div>
      {expanded && (
        <label className="field-label">
          Your technical notes
          <textarea
            value={note.text}
            rows={3}
            maxLength={10000}
            onChange={(e) => update({ ...note, text: e.target.value })}
          />
        </label>
      )}
    </div>
  )
}
function readReferences() {
  const parsed = z.array(z.string()).safeParse(readStored('saved-references', []))
  return parsed.success ? parsed.data : []
}
export function ReferenceBookmark({ id }: { id: string }) {
  const [saved, setSaved] = useState(() => readReferences().includes(id))
  function toggle() {
    const records = new Set(readReferences())
    if (records.has(id)) records.delete(id)
    else records.add(id)
    writeStored('saved-references', [...records])
    setSaved(records.has(id))
  }
  return (
    <button className="btn" aria-pressed={saved} onClick={toggle}>
      <Bookmark size={14} fill={saved ? 'currentColor' : 'none'} />
      {saved ? 'Reference saved' : 'Save reference'}
    </button>
  )
}
export function SavedNotes() {
  const items = readNotes()
  const refs = readReferences().flatMap((id) => sources.filter((s) => s.id === id))
  return items.length > 0 || refs.length > 0 ? (
    <section className="notes-block">
      <h2>Bookmarks and study notes</h2>
      {refs.map((s) => (
        <article key={s.id}>
          <a href={s.url} target="_blank" rel="noreferrer">
            <Bookmark size={14} /> {s.title} ↗
          </a>
        </article>
      ))}
      {items.map((n) => {
        const lesson = lessons.find((l) => l.id === n.id)
        return lesson ? (
          <article key={n.id}>
            <Link to={'/learn/' + lesson.id}>
              {n.saved && <Bookmark size={14} />} {lesson.title} ↗
            </Link>
            {n.text && <p>{n.text}</p>}
          </article>
        ) : null
      })}
    </section>
  ) : null
}
