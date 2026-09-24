/**
 * DEF-THC-10 · Jev-Textprüfung (TypeSafe System One)
 *
 * Serverlose Funktion für Vercel (Node 18+, eingebautes fetch).
 * Der API-Schlüssel bleibt serverseitig: Umgebungsvariable TYPESAFE_API_KEY.
 * Modell fest: TYPESAFE_MODEL (Standard jev-1.13.0). Schwellen im Dashboard sind
 * auf diese Version abzustimmen; ein Versionswechsel ist eine Änderung (CC-Vermerk).
 *
 * API-Vertrag: POST https://api.typesafe.ai/v1/systemone
 *   { state, model, questions: { id: { type: "noul"|"choice"|"score", instructions, criteria } } }
 *
 * Nur Dossier-, Etiketten- und Lieferantentexte senden. Keine Patienten- oder Rezeptdaten.
 * Der Text wird nicht geloggt.
 */

const MODEL = process.env.TYPESAFE_MODEL || 'jev-1.13.0';
const MAX_CHARS = 30000;

const QUESTIONS = {
  btmg_rahmung: {
    type: 'noul',
    instructions:
      'Ordnet `passage` Cannabis, Cannabisextrakt oder das beschriebene Arzneimittel rechtlich dem Betäubungsmittelrecht (BtMG oder BtMVV) zu, statt dem Medizinal-Cannabisgesetz (MedCanG)?',
    criteria: {
      true: 'Der Text behandelt das Produkt als Betäubungsmittel oder verweist für Cannabis auf BtMG oder BtMVV.',
      false: 'Der Text nennt das MedCanG als Rahmen oder macht keine Aussage zum Betäubungsmittelrecht.'
    }
  },
  analytik_ohne_befund: {
    type: 'noul',
    instructions:
      'Nennt `passage` ein Analyseergebnis (zum Beispiel THC-Gehalt, Gehaltseinheitlichkeit, HPLC-Wert, mikrobiologischer Befund) als feststehende Tatsache, ohne einen Laborbefund des ZL oder von Miraculix mit Befundnummer anzugeben?',
    criteria: {
      true: 'Ein Messergebnis wird als Tatsache dargestellt, ohne Laborbefund als Beleg.',
      false: 'Es gibt kein Messergebnis, es ist als Planungsannahme gekennzeichnet, oder ein Laborbefund wird genannt.'
    }
  },
  lieferant_als_fakt: {
    type: 'noul',
    instructions:
      'Stellt `passage` eine Angabe eines Lieferanten (Gehalt, Spezifikation, Preis, Zertifikat, Gebindegröße, Lieferfähigkeit) als gesicherte Tatsache dar, ohne auf eine schriftliche Bestätigung oder ein Dokument des Lieferanten zu verweisen?',
    criteria: {
      true: 'Eine Lieferantenangabe wird ohne Verweis auf eine schriftliche Bestätigung als Tatsache genannt.',
      false: 'Es gibt keine Lieferantenangabe, sie ist als unbestätigt gekennzeichnet, oder ein Dokument wird genannt.'
    }
  },
  tnc_fluessigphase: {
    type: 'noul',
    instructions:
      'Beschreibt `passage`, dass Tri-Natriumcitrat (TNC) in Wasser oder Glukosesirup vorgelöst oder der Flüssigphase zugegeben wird, statt es in die Trockenmischung mit Pektin und Zucker zu geben?',
    criteria: {
      true: 'TNC wird in Wasser, Sirup oder Flüssigphase gegeben.',
      false: 'TNC kommt in die Trockenmischung oder wird nicht erwähnt.'
    }
  },
  gmp_rahmung: {
    type: 'choice',
    instructions: 'Wie ordnet `passage` eine fehlende GMP-Zertifizierung von Hilfsstoffen (etwa Pektin oder Glukosesirup) ein?',
    criteria: {
      marktstrukturell: 'Als Marktlücke: geeignete Ware in kleinen Gebinden oder mit GMP-Nachweis ist am Markt nicht verfügbar.',
      qualitaetsmangel: 'Als Mangel der Rezeptur, des Produkts oder seiner Qualität.',
      nicht_thematisiert: 'Fehlende GMP-Zertifizierung von Hilfsstoffen kommt im Text nicht vor.'
    }
  },
  konfiguration: {
    type: 'choice',
    instructions: 'Welche Stückmasse der Fruchtgummis nennt `passage` für die beschriebene Rechnung oder Charge?',
    criteria: {
      g30: '3,0 g je Stück',
      g33: '3,3 g je Stück',
      beide: 'Sowohl 3,0 g als auch 3,3 g, ohne eindeutige Zuordnung',
      keine: 'Keine Stückmasse genannt'
    }
  }
};

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Nur POST' });
  }
  const key = process.env.TYPESAFE_API_KEY;
  if (!key) return res.status(503).json({ error: 'TYPESAFE_API_KEY fehlt' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const text = typeof body?.text === 'string' ? body.text.slice(0, MAX_CHARS) : '';
  if (!text.trim()) return res.status(400).json({ error: 'Kein Text' });

  try {
    const r = await fetch('https://api.typesafe.ai/v1/systemone', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, state: { passage: text }, questions: QUESTIONS })
    });
    if (!r.ok) return res.status(502).json({ error: `TypeSafe ${r.status}` });
    const data = await r.json();
    // Nur Modell und Antworten zurückgeben; das Modell für die Nachvollziehbarkeit protokollieren.
    return res.status(200).json({ model: data.model, answers: data.answers });
  } catch (e) {
    return res.status(502).json({ error: 'TypeSafe nicht erreichbar' });
  }
};
