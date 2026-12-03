'use strict';

const topics = [
  'Studien lesen: die richtige Fragestellung', 'Absolute und relative Risiken',
  'Konfidenzintervalle richtig einordnen', 'Kontrollgruppen und Vergleichbarkeit',
  'Darstellung von Verlaufsdaten', 'Validierung von Fragebögen',
  'Was ein p-Wert aussagt', 'Klinische Relevanz und Effektgröße',
  'Randomisierung im Studienalltag', 'Verblindung und Erwartungseffekte',
  'Umgang mit fehlenden Messwerten', 'Endpunkte einer Kohortenstudie',
  'Sensitivitätsanalysen verstehen', 'Diagramme kritisch beurteilen',
  'Fallzahl und Aussagekraft', 'Studienprotokolle und Transparenz',
  'Konfundierung in Beobachtungsstudien', 'Lesen einer Netzwerk-Metaanalyse',
  'Vorab definierte Subgruppen', 'Grenzen von Registerstudien',
  'Interpretation von Überlebenskurven', 'Datenqualität bei Mehrzentrenstudien',
  'Übertragbarkeit von Studienergebnissen', 'Systematische Übersichten vergleichen',
  'Berichterstattung zu unerwünschten Ereignissen', 'Vom Abstract zur kritischen Diskussion'
];
const clubs = topics.map((title, i) => ({
  id: String(i + 1), title,
  date: new Intl.DateTimeFormat('de-AT', {timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric'})
    .format(new Date(Date.UTC(2026, 0, 7 + 7 * i))),
  speaker: `Testperson ${String(i + 1).padStart(2, '0')}`
}));
const list = document.querySelector('#clubs');
const form = document.querySelector('#ballot-form');
const ranks = [...form.querySelectorAll('select')];
const slots = [...form.querySelectorAll('.slot')];
const code = document.querySelector('#code');
const submit = document.querySelector('#submit');
const status = document.querySelector('#status');
const mode = document.querySelector('#mode');
const {projectUrl, publishableKey} = window.JC_TEST_CONFIG || {};
const ready = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(projectUrl || '') &&
  /^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey || '');
let dragged = null;
let busy = false;

mode.textContent = ready ? 'Verbundene Testwahl. Verwende nur deinen Testcode.' :
  'Offline-Vorschau: Die Auswahl ist testbar. Es wird keine Stimme gespeichert und kein Code entwertet.';
code.disabled = !ready;
code.required = ready;
if (!ready) submit.textContent = 'Testauswahl prüfen';

document.querySelector('#club-count').textContent = `${clubs.length} Einträge`;
const rankCount = document.querySelector('#rank-count');
for (const select of ranks) {
  select.add(new Option('Bitte auswählen', ''));
  for (const club of clubs) select.add(new Option(`${club.date} · ${club.speaker} · ${club.title}`, club.id));
  select.addEventListener('change', () => { status.textContent = ''; refresh(); });
}
const cards = new Map();
function refresh() {
  const chosen = new Set(ranks.map(select => select.value).filter(Boolean));
  rankCount.textContent = `${chosen.size} / ${ranks.length} gewählt`;
  for (const [id, card] of cards) {
    const rank = ranks.findIndex(select => select.value === id) + 1;
    card.setAttribute('aria-pressed', String(rank > 0));
    card.querySelector('.club-index').textContent = rank ? `#${rank}` : id.padStart(2, '0');
    card.draggable = !busy;
  }
  for (const [index, select] of ranks.entries()) {
    slots[index].classList.toggle('filled', Boolean(select.value));
    select.disabled = busy;
    for (const option of select.options) {
      option.disabled = Boolean(option.value && option.value !== select.value && chosen.has(option.value));
    }
  }
  code.disabled = !ready || busy;
  submit.disabled = busy;
}
function pick(select, id) {
  if (busy || !cards.has(id)) return;
  if (ranks.some(other => other !== select && other.value === id)) {
    status.textContent = 'Dieser Vortrag ist schon auf einem anderen Rangplatz.';
    return;
  }
  select.value = id;
  status.textContent = '';
  refresh();
}
for (const club of clubs) {
  const item = document.createElement('li');
  const button = document.createElement('button');
  const index = document.createElement('span');
  const copy = document.createElement('span');
  const meta = document.createElement('span');
  const title = document.createElement('span');
  button.type = 'button';
  button.className = 'club';
  index.className = 'club-index';
  index.setAttribute('aria-hidden', 'true');
  meta.className = 'club-meta';
  meta.textContent = `${club.date} · ${club.speaker}`;
  title.className = 'club-title';
  title.textContent = club.title;
  copy.append(meta, title);
  button.append(index, copy);
  item.append(button);
  list.append(item);
  cards.set(club.id, button);
  button.addEventListener('click', () => {
    if (busy) return;
    const existing = ranks.find(select => select.value === club.id);
    if (existing) { existing.value = ''; status.textContent = ''; refresh(); return; }
    const empty = ranks.find(select => !select.value);
    if (empty) pick(empty, club.id);
    else status.textContent = 'Alle Rangplätze sind belegt. Ändere einen Platz per Dropdown oder Drag-and-drop.';
  });
  button.addEventListener('dragstart', event => {
    if (busy || !event.dataTransfer) { event.preventDefault(); return; }
    dragged = club.id;
    event.dataTransfer.setData('text/plain', club.id);
    event.dataTransfer.effectAllowed = 'copy';
  });
  button.addEventListener('dragend', clearDrag);
}
function clearDrag() {
  dragged = null;
  for (const slot of slots) slot.classList.remove('over');
}
for (const [index, slot] of slots.entries()) {
  slot.addEventListener('dragover', event => {
    if (!dragged || busy) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    slot.classList.add('over');
  });
  slot.addEventListener('dragleave', event => {
    if (!(event.relatedTarget instanceof Node) || !slot.contains(event.relatedTarget)) slot.classList.remove('over');
  });
  slot.addEventListener('drop', event => {
    if (!dragged || busy) return;
    event.preventDefault();
    const id = dragged;
    clearDrag();
    pick(ranks[index], id);
  });
}
const messages = {
  saved: 'Deine Teststimme wurde gespeichert.',
  invalid_picks: 'Bitte wähle drei verschiedene Vorträge.',
  invalid_code: 'Der Testcode ist ungültig oder wurde bereits verwendet.',
  closed: 'Die Testwahl ist geschlossen.'
};
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  const picks = ranks.map(select => select.value);
  if (!picks.every(id => cards.has(id)) || new Set(picks).size !== ranks.length) {
    status.textContent = messages.invalid_picks;
    return;
  }
  if (!ready) { status.textContent = 'Auswahl gültig. In der Offline-Vorschau wurde keine Stimme gespeichert.'; return; }
  const testCode = code.value.trim().toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(testCode)) { status.textContent = 'Bitte prüfe deinen Testcode.'; return; }
  busy = true;
  refresh();
  status.textContent = 'Teststimme wird übertragen …';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${projectUrl.replace(/\/$/, '')}/rest/v1/rpc/jc_demo_cast_vote`, {
      method: 'POST', credentials: 'omit', cache: 'no-store', signal: controller.signal,
      headers: {apikey: publishableKey, 'Content-Type': 'application/json'},
      body: JSON.stringify({p_code: testCode, p_first: Number(picks[0]), p_second: Number(picks[1]), p_third: Number(picks[2])})
    });
    if (!response.ok) throw new Error('RPC failed');
    const result = await response.json();
    if (typeof result !== 'string' || !Object.hasOwn(messages, result)) throw new Error('Unexpected RPC response');
    status.textContent = messages[result];
    if (result === 'saved') code.value = '';
  } catch {
    status.textContent = 'Keine Bestätigung erhalten. Die Stimme wurde möglicherweise bereits gespeichert. Versuche es mit demselben Testcode erneut oder frage die Testwahlleitung.';
  } finally {
    clearTimeout(timeout);
    busy = false;
    refresh();
  }
});
refresh();
