// Grubenwerk – bauen.js
// Leitern und Fackeln setzen und wieder abbauen, und das Baumenü unten rechts.

let leitern = START_LEITERN;           // so viele Leitern trägt der Bergmann bei sich
const gesetzteLeitern = new Set();     // "x,y" aller Leitern in der Welt (für das Neuladen der Seite)
let fackeln = START_FACKELN;           // so viele Fackeln trägt der Bergmann bei sich
const gesetzteFackeln = new Set();     // "x,y" aller Fackeln in der Welt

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
  pruefeKies(x, y - 1);
  leitern++;
  schwebeText(x * BLOCK + BLOCK / 2, y * BLOCK + 6, '+1 Leiter', '#f2c78a');
  zeigeBaumenue();
}

// ---------- Fackeln ----------
// Taste F oder Knopf im Baumenü: Fackel dorthin, wo der Bergmann steht (in einen Gang, nicht auf eine Leiter)
function fackelAmBergmann() {
  const b = bergmann;
  const x = Math.floor((b.x + BERGMANN_BREITE / 2) / BLOCK);
  const y = Math.floor((b.y + BERGMANN_HOEHE - 1) / BLOCK);
  if (fackeln <= 0) return meldung('Keine Fackeln mehr! Der Schmied verkauft welche.');
  if (holeBlock(x, y) === FACKEL) return meldung('Hier brennt schon eine Fackel.');
  if (holeBlock(x, y) === LEITER) return meldung('An die Leiter passt keine Fackel. Geh einen Schritt zur Seite.');
  if (!kannLeiterHin(x, y)) return meldung('Fackeln gehören in die Grube.');
  fackeln--;
  setzeBlock(x, y, FACKEL);
  gesetzteFackeln.add(x + ',' + y);
  funken(x * BLOCK + 16, y * BLOCK + 8, 8);
  zeigeBaumenue();
}
// Wird von graben.js aufgerufen, wenn man eine Fackel abhackt
function nimmFackel(x, y) {
  setzeBlock(x, y, LUFT);
  gesetzteFackeln.delete(x + ',' + y);
  pruefeKies(x, y - 1);
  fackeln++;
  schwebeText(x * BLOCK + BLOCK / 2, y * BLOCK + 6, '+1 Fackel', '#ffc46b');
  zeigeBaumenue();
}
function kaufeFackeln(anzahl) {
  const preis = anzahl * FACKEL_PREIS;
  if (muenzen < preis) return;
  muenzen -= preis;
  fackeln += anzahl;
  zeigeMuenzen();
  zeigeBaumenue();
  meldung(anzahl === 1 ? 'Eine Fackel gekauft!' : `${anzahl} Fackeln gekauft!`, true);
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
  document.getElementById('fackelZahl').textContent = fackeln;
  const knopf = document.getElementById('bauLeiter');
  knopf.classList.toggle('leer', leitern === 0);
  knopf.classList.toggle('an', leiterBau);
  document.getElementById('bauFackel').classList.toggle('leer', fackeln === 0);
  knopf.setAttribute('aria-pressed', leiterBau);
  document.getElementById('leiterBauText').textContent = leiterBau ? 'an · hoch = bauen' : 'aus · Taste L';
}
document.getElementById('bauAufZu').onclick = e => {
  baumenueEl.classList.toggle('zu');
  e.currentTarget.setAttribute('aria-expanded', !baumenueEl.classList.contains('zu'));
};
document.getElementById('bauLeiter').onclick = e => { e.currentTarget.blur(); schalteLeiterBau(); };
document.getElementById('bauFackel').onclick = e => { e.currentTarget.blur(); fackelAmBergmann(); };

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
