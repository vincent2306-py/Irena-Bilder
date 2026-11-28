import { useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import './App.css'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null

const openArtDatabase = () => new Promise((resolve, reject) => {
  const request = indexedDB.open('irena-gallery', 1)
  request.onupgradeneeded = () => {
    request.result.createObjectStore('gallery')
  }
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})

const loadPersistentArt = async () => {
  if (!('indexedDB' in window)) return loadLocalArt()
  try {
    const database = await openArtDatabase()
    return await new Promise((resolve, reject) => {
      const request = database.transaction('gallery', 'readonly').objectStore('gallery').get('paintings')
      request.onsuccess = () => resolve(Array.isArray(request.result) ? request.result : loadLocalArt())
      request.onerror = () => reject(request.error)
    })
  } catch {
    return loadLocalArt()
  }
}

const savePersistentArt = async (paintings) => {
  try {
    const database = await openArtDatabase()
    await new Promise((resolve, reject) => {
      const transaction = database.transaction('gallery', 'readwrite')
      transaction.objectStore('gallery').put(paintings, 'paintings')
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
    })
  } catch {
    // localStorage remains as a small fallback cache.
  }

  const prepareLocalImage = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Die Datei konnte nicht gelesen werden.'))
    reader.onload = () => {
      const image = new Image()
      image.onerror = () => reject(new Error('Das Bildformat konnte nicht verarbeitet werden.'))
      image.onload = () => {
        const limit = 1600
        const scale = Math.min(1, limit / Math.max(image.width, image.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(image.width * scale))
        canvas.height = Math.max(1, Math.round(image.height * scale))
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.82))
      }
      image.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

function loadLocalArt() {
  try {
    const stored = JSON.parse(localStorage.getItem('irena-art') || '[]')
    if (!Array.isArray(stored)) return []
    return stored.filter((item) => !['1', '2', '3', '4', '5'].includes(String(item.id)))
  } catch {
    return []
  }
}

function App() {
  const [art, setArt] = useState(loadLocalArt)
  const [selected, setSelected] = useState(0)
  const [search, setSearch] = useState('')
  const [liked, setLiked] = useState(() => JSON.parse(localStorage.getItem('irena-liked') || '[]'))
  const [portalOpen, setPortalOpen] = useState(false)
  const touchStart = useRef(null)

  useEffect(() => {
    let active = true
    loadPersistentArt().then((cached) => {
      if (active && cached.length) setArt(cached)
    })

    if (supabase) {
      supabase.from('paintings').select('*').order('created_at', { ascending: false }).then(({ data, error }) => {
        if (!active || error) return
        const paintings = (data || []).map((item) => ({ ...item, likes: item.likes || 0 }))
        setArt(paintings)
      })
    }

    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!art.length) {
      localStorage.removeItem('irena-art')
    }
    savePersistentArt(art)
    try {
      localStorage.setItem('irena-art', JSON.stringify(art))
    } catch {
      // The browser storage limit must not crash the gallery after a large upload.
      localStorage.removeItem('irena-art')
    }
  }, [art])
  useEffect(() => {
    try {
      localStorage.setItem('irena-liked', JSON.stringify(liked))
    } catch {
      // Likes remain in React state even if browser storage is unavailable.
    }
  }, [liked])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return query ? art.filter((item) => (item.title || '').toLowerCase().includes(query)) : art
  }, [art, search])

  useEffect(() => {
    if (selected >= filtered.length) setSelected(0)
  }, [filtered.length, selected])

  const current = filtered[selected]

  const move = (direction) => {
    if (!filtered.length) return
    setSelected((value) => (value + direction + filtered.length) % filtered.length)
  }

  const onTouchEnd = (event) => {
    if (touchStart.current === null) return
    const distance = event.changedTouches[0].clientX - touchStart.current
    touchStart.current = null
    if (Math.abs(distance) < 45) return
    move(distance > 0 ? -1 : 1)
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
        <section
          className="gallery"
          aria-live="polite"
          onTouchStart={(event) => { touchStart.current = event.touches[0].clientX }}
          onTouchEnd={onTouchEnd}
        >
          <button className="arrow arrow-left" onClick={() => move(-1)} aria-label="Vorheriges Bild">‹</button>
          <div className="art-column">
            <h1>{current.title || 'Ohne Titel'}</h1>
            <div className="art-frame">
              <img src={current.image} alt={current.title} />
              <div className="watermark">IRENA SASIADEK</div>
            </div>
            <div className="details">
              <p>{current.description || ''}</p>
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
  const [loggedIn, setLoggedIn] = useState(() => {
    if (!supabase) return localStorage.getItem('varia-portal-session') === 'true'
    return false
  })
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [resetting, setResetting] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (!supabase) return

    supabase.auth.getSession().then(({ data }) => {
      setLoggedIn(Boolean(data.session))
    })

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setLoggedIn(Boolean(session))
    })

    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!supabase) {
      localStorage.setItem('varia-portal-session', loggedIn ? 'true' : 'false')
    }
  }, [loggedIn])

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
      if (username === 'Irena-Sas' && password === savedPassword) {
        localStorage.setItem('varia-portal-session', 'true')
        setLoggedIn(true)
      }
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
    if (uploading) return
    setError('')
    setUploading(true)
    try {
      if (!file) {
        setError('Bitte wählen Sie ein Bild aus.')
        return
      }

      if (supabase) {
        const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
        const { error: uploadError } = await supabase.storage.from('paintings').upload(path, file)
        if (uploadError) throw new Error(uploadError.message)

        const { data } = supabase.storage.from('paintings').getPublicUrl(path)
        const imageUrl = data.publicUrl
        const { data: inserted, error: insertError } = await supabase.from('paintings').insert({
          title: title.trim() || null,
          description: description.trim() || null,
          image: imageUrl,
          likes: 0,
        }).select().single()

        if (insertError) {
          await supabase.storage.from('paintings').remove([path])
          throw new Error(insertError.message)
        }

        setArt((items) => [{ ...inserted, likes: inserted.likes || 0 }, ...items])
      } else {
        const imageUrl = await prepareLocalImage(file)
        setArt((items) => [{
          id: crypto.randomUUID(),
          title: title.trim() || null,
          description: description.trim() || null,
          image: imageUrl,
          likes: 0,
        }, ...items])
      }

      setTitle('')
      setDescription('')
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      setError('')
    } catch (uploadCatchError) {
      setError(uploadCatchError instanceof Error ? uploadCatchError.message : 'Das Bild konnte nicht hinzugefügt werden.')
    } finally {
      setUploading(false)
    }
  }

  const deletePainting = async (item) => {
    if (!window.confirm(`„${item.title || 'Dieses Bild'}“ wirklich löschen?`)) return

    const previousArt = art
    setArt((items) => items.filter((entry) => entry.id !== item.id))

    if (supabase) {
      const { error: deleteError } = await supabase.from('paintings').delete().eq('id', item.id)
      if (deleteError) {
        setArt(previousArt)
        setError(deleteError.message)
        return
      }
      if (typeof item.image === 'string' && item.image.includes('/storage/v1/object/public/paintings/')) {
        const path = decodeURIComponent(item.image.split('/paintings/')[1])
        await supabase.storage.from('paintings').remove([path])
      }
    }
  }

  const logout = async () => {
    if (supabase) await supabase.auth.signOut()
    localStorage.setItem('varia-portal-session', 'false')
    setLoggedIn(false)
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
            <div className="portal-version">v.1.2</div>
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
              <div className="portal-version dashboard-version">v.1.2</div>
              <button type="button" className="logout-button" onClick={logout}>Abmelden</button>
            </header>
            <div className="dashboard-grid">
              <form className="add-form" onSubmit={addPainting}>
                <h2>Neues Bild hinzufügen</h2>
                <label>Titel (optional)<input value={title} onChange={(event) => setTitle(event.target.value)} /></label>
                <label>Beschreibung (optional)<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows="4" /></label>
                <label className="file-label">Bild auswählen<input ref={fileInputRef} type="file" accept="image/*" onChange={(event) => setFile(event.target.files?.[0] || null)} /></label>
                {error && <p className="form-error">{error}</p>}
                <button className="primary" type="submit" disabled={uploading}>{uploading ? 'Wird hochgeladen…' : 'Zur Galerie hinzufügen'}</button>
              </form>
              <aside className="popular">
                <h2>Meist gelikte Bilder</h2>
                {popular.map((item, index) => (
                  <div className="popular-row" key={item.id}>
                    <span className="rank">{index + 1}</span>
                    <img src={item.image} alt="" />
                    <div><strong>{item.title || 'Ohne Titel'}</strong><span>♥ {item.likes}</span></div>
                  </div>
                ))}
                <h2 className="manage-heading">Bilder verwalten</h2>
                {art.map((item) => (
                  <div className="manage-row" key={item.id}>
                    <img src={item.image} alt="" />
                    <strong>{item.title || 'Ohne Titel'}</strong>
                    <button type="button" className="delete-button" onClick={() => deletePainting(item)}>Löschen</button>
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
