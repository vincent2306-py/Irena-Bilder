# Irena Sasiadek — Bildergalerie

## Lokal starten

```bash
npm install
npm run dev
```

Die Website startet zunächst ohne Bilder. Neue Bilder werden nur über das Varia Portal
hinzugefügt und bei konfigurierter Supabase-Verbindung dort gespeichert.

## Supabase verbinden

1. Kopieren Sie `.env.example` zu `.env.local`.
2. Öffnen Sie in Supabase **Project Settings > API**.
3. Tragen Sie `Project URL` in `VITE_SUPABASE_URL` ein.
4. Tragen Sie den `Publishable key` oder legacy `anon public` Key in
   `VITE_SUPABASE_ANON_KEY` ein.
5. Tragen Sie in `VITE_SUPABASE_PORTAL_EMAIL` die E-Mail des späteren
   Supabase-Portal-Benutzers ein.
6. Legen Sie diesen Benutzer unter **Authentication > Users > Add user** an.
7. Führen Sie `supabase/setup.sql` im **SQL Editor** aus.
8. Starten Sie `npm run dev` neu.

Der Benutzername im Portal bleibt `Irena-Sas`. Das Passwort wird in Supabase für den angelegten Benutzer festgelegt.

## Vercel veröffentlichen

1. Laden Sie das Projekt in ein GitHub-Repository hoch.
2. Öffnen Sie Vercel und wählen Sie **Add New > Project**.
3. Importieren Sie das GitHub-Repository `Irena-Bilder`.
4. Bei **Environment Variables** diese drei Werte eintragen:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_SUPABASE_PORTAL_EMAIL`
5. Bei **Framework Preset** `Vite` auswählen.
6. Auf **Deploy** klicken.
