// Grubenwerk – bauen.js
// Leitern setzen und wieder abbauen, und das Baumenü unten rechts.

let leitern = START_LEITERN;           // so viele Leitern trägt der Bergmann bei sich
const gesetzteLeitern = new Set();     // "x,y" aller Leitern in der Welt (für das Neuladen der Seite)

// ---------- Wo darf eine Leiter hin? ----------
// Nur in einen gegrabenen Gang unter der Grasnarbe, nicht in den Himmel und nicht in eine Mulde.
const kannLeiterHin = (x, y) => y >= 0 && y >= muldenTiefe(x) && holeBlock(x, y) === LUFT;

function setzeLeiter(x, y) {
  if (leitern <= 0) { meldung('Keine Leitern mehr! Der Schmied verkauft welche.'); return false; }
  if (!kannLeiterHin(x, y)) return false;
  leitern--;
  setzeBlock(x, y, LEITER);
  gesetzteLeitern.add(x + ',' + y);
  krumelWolke(x * BLOCK + BLOCK / 2, y * BLOCK + BLOCK / 2, { farbe: '#c08a4e', sprenkel: null }, 5);
  zeigeBaumenue();
  return true;
}
// Wird von graben.js aufgerufen, wenn man eine Leiter abhackt
function nimmLeiter(x, y) {
  setzeBlock(x, y, LUFT);
  gesetzteLeitern.delete(x + ',' + y);
  leitern++;
  schwebeText(x * BLOCK + BLOCK / 2, y * BLOCK + 6, '+1 Leiter', '#f2c78a');
  zeigeBaumenue();
}

// ---------- Leiterbau: beim Hochklettern baut der Bergmann selbst Leitern ----------
// Taste L oder Knopf im Baumenü schaltet den Leiterbau an und aus.
// Ist er an und der Bergmann will unter Tage nach oben, setzt er in jedes freie Feld,
// in das er hineinklettert, eine Leiter – solange der Vorrat reicht.
let leiterBau = false;
function schalteLeiterBau() {
  leiterBau = !leiterBau;
  zeigeBaumenue();
  meldung(leiterBau ? 'Leiterbau an: Nach oben klettern baut Leitern.' : 'Leiterbau aus.', leiterBau);
}
// Jede Runde der Spielschleife, bevor sich der Bergmann bewegt
function autoLeitern(e) {
  if (!leiterBau || !e.springen) return;
  const b = bergmann;
  const x = Math.floor((b.x + BERGMANN_BREITE / 2) / BLOCK);
  const fuss = Math.floor((b.y + BERGMANN_HOEHE - 1) / BLOCK);       // Zeile der Füße
  const bauch = Math.floor((b.y + BERGMANN_HOEHE / 2) / BLOCK);      // Zeile, in die er gerade hineinklettert
  for (const y of [fuss, bauch]) {
    if (!kannLeiterHin(x, y)) continue;
    if (leitern <= 0) { meldung('Keine Leitern mehr! Der Schmied verkauft welche.'); return; }
    setzeLeiter(x, y);
  }
}

// Antippen eines freien Felds direkt neben dem Bergmann setzt dort eine Leiter
function tippeZumBauen(x, y) {
  if (leitern <= 0 || !kannLeiterHin(x, y)) return false;
  const b = bergmann;
  const mitte = Math.floor((b.x + BERGMANN_BREITE / 2) / BLOCK);
  const fuss = Math.floor((b.y + BERGMANN_HOEHE - 1) / BLOCK);
  if (Math.abs(x - mitte) > 1 || Math.abs(y - fuss) > 1) return false;
  return setzeLeiter(x, y);
}

// ---------- Baumenü ----------
const baumenueEl = document.getElementById('baumenue');
function zeigeBaumenue() {
  document.getElementById('leiterZahl').textContent = leitern;
  baumenueEl.classList.toggle('leer', leitern === 0);
  baumenueEl.classList.toggle('an', leiterBau);
  const knopf = document.getElementById('bauLeiter');
  knopf.setAttribute('aria-pressed', leiterBau);
  document.getElementById('leiterBauText').textContent = leiterBau ? 'an · hoch = bauen' : 'aus · Taste L';
}
document.getElementById('bauAufZu').onclick = e => {
  baumenueEl.classList.toggle('zu');
  e.currentTarget.setAttribute('aria-expanded', !baumenueEl.classList.contains('zu'));
};
document.getElementById('bauLeiter').onclick = e => { e.currentTarget.blur(); schalteLeiterBau(); };

// ---------- Leitern kaufen (im Schmied-Fenster, siehe dorf.js) ----------
function kaufeLeitern(anzahl) {
  const preis = anzahl * LEITER_PREIS;
  if (muenzen < preis) return;
  muenzen -= preis;
  leitern += anzahl;
  zeigeMuenzen();
  zeigeBaumenue();
  meldung(anzahl === 1 ? 'Eine Leiter gekauft!' : `${anzahl} Leitern gekauft!`, true);
}
