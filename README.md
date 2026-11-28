# Irena Sasiadek — Bildergalerie

## Lokal starten

```bash
npm install
npm run dev
```

Die Website funktioniert auch ohne Supabase mit lokalen Beispieldaten und dem Browser-Speicher.

## Supabase verbinden

1. Kopieren Sie `.env.example` zu `.env.local`.
2. Tragen Sie in `.env.local` die Projekt-URL und den öffentlichen Anon-Key aus
   **Supabase > Project Settings > API** ein.
3. Legen Sie in Supabase einen Portal-Benutzer mit der E-Mail-Adresse aus
   `VITE_SUPABASE_PORTAL_EMAIL` an.
4. Führen Sie `supabase/setup.sql` im **SQL Editor** von Supabase aus.
5. Starten Sie `npm run dev` neu.

Der Benutzername im Portal bleibt `Irena-Sas`. Das Passwort wird in Supabase für den angelegten Benutzer festgelegt.

## Vercel veröffentlichen

1. Laden Sie das Projekt in ein GitHub-Repository hoch.
2. Importieren Sie das Repository in Vercel.
3. Bei **Environment Variables** dieselben drei Werte aus `.env.local` eintragen.
4. Als Framework `Vite` auswählen und veröffentlichen.
