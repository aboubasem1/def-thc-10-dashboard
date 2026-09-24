# AGENTS.md

## Aufbau

Statische Seiten ohne Build-Schritt, plus eine serverlose Funktion für Jev:

- `def-thc-10-dashboard.html`: DEF-THC-10-Arbeitsplatz mit drei Bereichen (Aufgaben, Dokumente, Rezeptur-Werkzeug)
- `api/jev-check.js`: Vercel-Funktion, fragt TypeSafe Jev für die Textprüfung ab (API-Schlüssel nur serverseitig)
- `techstack.html`: CannDirekt Ops-Plattform, Tech-Stack-Übersicht
- `index.html`: leitet auf `techstack.html` weiter

## Lokal starten

```bash
python3 -m http.server 8000
# http://localhost:8000/def-thc-10-dashboard.html
```

Ohne Vercel läuft die Textprüfung nur mit den festen Regeln im Browser; der Jev-Teil meldet „nicht eingerichtet“.

## Jev (TypeSafe) einrichten

1. Repo auf Vercel deployen (statisch + `/api`).
2. Umgebungsvariable `TYPESAFE_API_KEY` setzen; optional `TYPESAFE_MODEL` (Standard `jev-1.13.0`, bewusst fixiert).
3. Schwellen im Dashboard (Noul ≥ 0,70 Treffer, 0,30–0,70 prüfen; Choice-Konfidenz < 0,60 prüfen) an Altdokumenten mit bekannten Fehlern kalibrieren.
4. Modellwechsel nur mit Änderungskontrolle (CC-Vermerk) und erneuter Kalibrierung.

Jev prüft nur Texte (Dossier, Etikett, Lieferantenschreiben). Keine Patienten- oder Rezeptdaten senden. Jev liefert Hinweise, keine Freigabe nach § 8 ApBetrO.
Rechnungen, Regeln und Grenzwerte bleiben deterministischer Code; Jev wird nur für semantische Urteile genutzt.

## Fachliche Quelle der Wahrheit (Stand 24.09.2026)

- Hauptdokument Rezeptur: Varianten-Dossier (G „Classic“ Gelatine, E „Vegan“ Pektin). Verfahren: Emulsion in der Gesamtmasse; Einzelanreicherung (Version D) ist Rückfallebene.
- Grundrezeptur je Ansatz in `DOSSIER_RECIPE`. Gerechnet wird nur mit ganzen Ansätzen. Tri-Natriumcitrat (Stufen R1–R4: 2,2 / 3,3 / 4,4 / 5,4 g) und Säure sind Prozesswerte und werden nie skaliert.
- Tri-Natriumcitrat gehört in die Trockenmischung (Schritt 1), nie in die Flüssigphase. Säure zuletzt, unmittelbar vor dem Gießen.
- Stückmasse 3,0 g oder 3,3 g ist Pflichtangabe ohne Vorgabewert; die verbindliche Festlegung steht aus.
- Dosis 10 mg je Stück ist fest (Produktkennung).
- Emulsion in der Gesamtmasse: V = k × M ÷ (Gehalt − k × ρ) mit k = 10 mg ÷ Stückmasse, M = Grundmasse je Ansatz (Feststoff ÷ Ziel-TS), ρ = Dichte × (1 + Lecithin-Anteil). Die Masse der Wirkstoffphase zählt zur Stückmasse.
  Das Dossier rechnet 56,67 ml je Ansatz ohne diese Masse (Befund 24.09.2026, offen).
- Einzelanreicherung: Wirkstoffmenge = Stückzahl × Dosis ÷ Gehalt, unabhängig von der Stückmasse.
- Destillat: CoA 88,72 % (Cannamedical) verbindlich; 85 % ist ungültig.
- Dichte 0,93 g/ml und Extraktgehalt 100 mg/ml sind Planungswerte bis CoA bzw. Messung.
- Kennzeichnung: MedCanG und § 8/§ 14 ApBetrO. BtMG-/BtMVV-Terminologie ist tabu. Dosierfeld „Nach ärztlicher Verordnung“.
- Die Apothekenadresse darf in keinem Dokument und nicht im Dashboard erscheinen.

## Speicher

- `localStorage` mit Präfix `defthc10v2:`; zusätzlich die Host-Bridge `window.storage`, falls vorhanden.
- Export/Import als JSON im Fußbereich. Offene To-Dos aus v1 (`defthc10:todos`) werden beim ersten Start übernommen.
- Zahlenformat: Dezimalkomma, Tausender als schmales Leerzeichen.
