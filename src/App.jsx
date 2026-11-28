import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import './App.css'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null

const svgArt = (colors, title) => {
  const [a, b, c] = colors
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
      <filter id="n"><feTurbulence baseFrequency=".9" numOctaves="3" seed="8"/><feBlend mode="soft-light" in="SourceGraphic"/></filter>
    </defs>
    <rect width="1200" height="1500" fill="url(#g)"/>
    <circle cx="340" cy="430" r="290" fill="${c}" opacity=".38"/>
    <path d="M-80 1200 C220 800 360 1380 650 920 S1050 720 1280 520" fill="none" stroke="${a}" stroke-width="110" opacity=".48"/>
    <path d="M90 1120 C380 800 650 1260 1120 820" fill="none" stroke="#fff" stroke-width="18" opacity=".22"/>
    <rect width="1200" height="1500" fill="transparent" filter="url(#n)" opacity=".18"/>
  </svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

const starterArt = [
  { id: '1', title: 'Zwischen Licht und Erinnerung', description: 'Eine ruhige Komposition über die Leichtigkeit vergangener Augenblicke und das Licht, das in ihnen zurückbleibt.', image: svgArt(['#9b6f72', '#d8c2ad', '#514b67']), likes: 24 },
  { id: '2', title: 'Stille Morgen', description: 'Sanfte Farben treffen auf klare Formen — ein Bild für die stillen Momente zu Beginn eines Tages.', image: svgArt(['#aab8aa', '#eee4d1', '#7d93a4']), likes: 41 },
  { id: '3', title: 'Goldene Ebene', description: 'Wärme, Bewegung und Raum verbinden sich zu einer Landschaft, die zugleich vertraut und unbestimmt wirkt.', image: svgArt(['#ba7a3d', '#d4ad67', '#6d3d2d']), likes: 18 },
  { id: '4', title: 'Innerer Horizont', description: 'Eine Betrachtung über Nähe und Ferne, gezeichnet von Farbe, Linie und dem Bedürfnis nach Offenheit.', image: svgArt(['#44556a', '#9baeb3', '#c4a596']), likes: 33 },
  { id: '5', title: 'Roter Tanz', description: 'Eine expressive Spielerei mit Rhythmus und Intensität: Farbe wird hier zur eigenen Bewegung.', image: svgArt(['#7f2e35', '#cf7b65', '#e0c0a7']), likes: 29 },
]

function loadLocalArt() {
  try {
    return JSON.parse(localStorage.getItem('irena-art') || 'null') || starterArt
  } catch {
    return starterArt
  }
}

function App() {
  const [art, setArt] = useState(loadLocalArt)
  const [selected, setSelected] = useState(0)
  const [search, setSearch] = useState('')
  const [liked, setLiked] = useState(() => JSON.parse(localStorage.getItem('irena-liked') || '[]'))
  const [portalOpen, setPortalOpen] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.from('paintings').select('*').order('created_at', { ascending: false }).then(({ data }) => {
      if (data?.length) setArt(data.map((item) => ({ ...item, likes: item.likes || 0 })))
    })
  }, [])

  useEffect(() => localStorage.setItem('irena-art', JSON.stringify(art)), [art])
  useEffect(() => localStorage.setItem('irena-liked', JSON.stringify(liked)), [liked])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return query ? art.filter((item) => item.title.toLowerCase().includes(query)) : art
  }, [art, search])

  useEffect(() => {
    if (selected >= filtered.length) setSelected(0)
  }, [filtered.length, selected])

  const current = filtered[selected]

  const move = (direction) => {
    if (!filtered.length) return
    setSelected((value) => (value + direction + filtered.length) % filtered.length)
  }

  const toggleLike = async (id) => {
    const isLiked = liked.includes(id)
    setLiked((values) => isLiked ? values.filter((value) => value !== id) : [...values, id])
    setArt((items) => items.map((item) => item.id === id ? { ...item, likes: Math.max(0, item.likes + (isLiked ? -1 : 1)) } : item))

    if (supabase) {
      const item = art.find((entry) => entry.id === id)
      await supabase.from('paintings').update({ likes: Math.max(0, (item?.likes || 0) + (isLiked ? -1 : 1)) }).eq('id', id)
    }
  }

  return (
    <main className="gallery-page">
      <header className="topbar">
        <div className="brand">IRENA SASIADEK</div>
        <label className="search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Bilder suchen" aria-label="Bilder suchen" />
        </label>
      </header>

      {current ? (
        <section className="gallery" aria-live="polite">
          <button className="arrow arrow-left" onClick={() => move(-1)} aria-label="Vorheriges Bild">‹</button>
          <div className="art-column">
            <h1>{current.title}</h1>
            <div className="art-frame">
              <img src={current.image} alt={current.title} />
              <div className="watermark">IRENA SASIADEK</div>
            </div>
            <div className="details">
              <p>{current.description}</p>
              <button className={`like ${liked.includes(current.id) ? 'liked' : ''}`} onClick={() => toggleLike(current.id)} aria-label="Bild liken">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>
                <span>{current.likes}</span>
              </button>
            </div>
          </div>
          <button className="arrow arrow-right" onClick={() => move(1)} aria-label="Nächstes Bild">›</button>
        </section>
      ) : (
        <section className="empty">Keine Bilder für diese Suche gefunden.</section>
      )}

      <button className="portal-trigger" onClick={() => setPortalOpen(true)}>Varia-Portal</button>
      {portalOpen && <Portal art={art} setArt={setArt} onClose={() => setPortalOpen(false)} />}
    </main>
  )
}

function Portal({ art, setArt, onClose }) {
  const [loggedIn, setLoggedIn] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [resetting, setResetting] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState(null)

  const login = async (event) => {
    event.preventDefault()
    setError('')
    if (supabase) {
      const email = import.meta.env.VITE_SUPABASE_PORTAL_EMAIL
      if (!email) {
        setError('Supabase-Zugang ist noch nicht vollständig konfiguriert.')
        return
      }
      if (username !== 'Irena-Sas') {
        setError('Benutzername oder Passwort ist falsch.')
        return
      }
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
      if (!authError) setLoggedIn(true)
      else setError('Benutzername oder Passwort ist falsch.')
    } else {
      const savedPassword = localStorage.getItem('varia-password') || 'Irena_Bilder29.11!'
      if (username === 'Irena-Sas' && password === savedPassword) setLoggedIn(true)
      else setError('Benutzername oder Passwort ist falsch.')
    }
  }

  const resetPassword = async (event) => {
    event.preventDefault()
    if (supabase) {
      if (password.length < 8) return setError('Das neue Passwort braucht mindestens 8 Zeichen.')
      const { error: resetError } = await supabase.auth.updateUser({ password })
      if (resetError) setError(resetError.message)
      else { setResetting(false); setError(''); setPassword('') }
    } else {
      if (password.length < 8) return setError('Das neue Passwort braucht mindestens 8 Zeichen.')
      localStorage.setItem('varia-password', password)
      setResetting(false)
      setPassword('')
      setError('Das neue Passwort wurde gespeichert.')
    }
  }

  const addPainting = async (event) => {
    event.preventDefault()
    if (!title.trim() || !description.trim()) return setError('Titel und Beschreibung sind erforderlich.')
    let image = null

    if (file) {
      if (supabase) {
        const path = `${Date.now()}-${file.name}`
        const { error: uploadError } = await supabase.storage.from('paintings').upload(path, file)
        if (uploadError) return setError(uploadError.message)
        const { data } = supabase.storage.from('paintings').getPublicUrl(path)
        image = data.publicUrl
        await supabase.from('paintings').insert({ title, description, image, likes: 0 })
      } else {
        image = await new Promise((resolve) => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result)
          reader.readAsDataURL(file)
        })
      }
    }
    if (!image) return setError('Bitte wählen Sie ein Bild aus.')

    setArt((items) => [{ id: crypto.randomUUID(), title: title.trim(), description: description.trim(), image, likes: 0 }, ...items])
    setTitle('')
    setDescription('')
    setFile(null)
    setError('')
  }

  const popular = [...art].sort((a, b) => b.likes - a.likes).slice(0, 5)

  return (
    <div className="portal-backdrop" role="dialog" aria-modal="true">
      <section className="portal">
        <button className="close" onClick={onClose} aria-label="Schließen">×</button>
        {!loggedIn ? (
          <form className="login" onSubmit={resetting ? resetPassword : login}>
            <img className="portal-logo" src="/irena-logo.png" alt="Irena Sasiadek" />
            <div className="portal-heading">
              <span>VARIA</span>
              <strong>PORTAL</strong>
            </div>
            {!resetting ? (
              <>
                <label>Benutzername<input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" /></label>
                <label>Passwort<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" /></label>
                {error && <p className="form-error">{error}</p>}
                <button className="primary" type="submit">Anmelden</button>
                <button className="text-button" type="button" onClick={() => { setResetting(true); setPassword('') }}>Neues Passwort erstellen</button>
              </>
            ) : (
              <>
                <label>Neues Passwort<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" /></label>
                {error && <p className="form-error">{error}</p>}
                <button className="primary" type="submit">Passwort speichern</button>
                <button className="text-button" type="button" onClick={() => setResetting(false)}>Zurück</button>
              </>
            )}
          </form>
        ) : (
          <div className="dashboard">
            <header className="dashboard-header">
              <div className="portal-heading"><span>VARIA</span><strong>PORTAL</strong></div>
              <img className="dashboard-logo" src="/irena-logo.png" alt="Irena Sasiadek" />
            </header>
            <div className="dashboard-grid">
              <form className="add-form" onSubmit={addPainting}>
                <h2>Neues Bild hinzufügen</h2>
                <label>Titel<input value={title} onChange={(event) => setTitle(event.target.value)} /></label>
                <label>Beschreibung<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows="4" /></label>
                <label className="file-label">Bild auswählen<input type="file" accept="image/*" onChange={(event) => setFile(event.target.files?.[0] || null)} /></label>
                {error && <p className="form-error">{error}</p>}
                <button className="primary" type="submit">Zur Galerie hinzufügen</button>
              </form>
              <aside className="popular">
                <h2>Meist gelikte Bilder</h2>
                {popular.map((item, index) => (
                  <div className="popular-row" key={item.id}>
                    <span className="rank">{index + 1}</span>
                    <img src={item.image} alt="" />
                    <div><strong>{item.title}</strong><span>♥ {item.likes}</span></div>
                  </div>
                ))}
              </aside>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

export default App
