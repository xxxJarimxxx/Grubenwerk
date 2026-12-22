// Grubenwerk – schmelze.js
// Die Schmelze ganz links im Dorf: aus 3 Erz und 1 Kohle wird ein Barren (Rezepte in daten.js).
// Der Ofen arbeitet weiter, während der Bergmann gräbt. Fertige Barren hüpfen hinüber ins Lagerhaus.

const ofen = { auftraege: [], uhr: 0 };   // auftraege = Rezeptnummern, die noch dran sind; uhr = Sekunden am ersten
const huepfendeBarren = [];                // { art, zeit } – fliegen vom Ofen zum Lagerhaus

const erzVon = r => Number(Object.keys(r.aus).find(a => Number(a) !== KOHLE));
// Wie viele Barren könnte man mit dem, was man hat (Rucksack und Lager), gerade schmelzen?
const wieOftMoeglich = r => Math.min(...Object.entries(r.aus).map(([art, n]) => Math.floor(imBesitz(Number(art)) / n)));
// „3 Kupfer + 1 Kohle“ – die Kohle immer zuletzt
const zutatenText = r => Object.entries(r.aus).sort(([a]) => (Number(a) === KOHLE ? 1 : -1))
  .map(([art, n]) => `${n} ${BLOECKE[art].name}`).join(' + ');

// Erz und Kohle in den Ofen legen (erst aus dem Rucksack, dann aus dem Lager)
function schmelze(nr, wieOft) {
  const r = REZEPTE[nr];
  const n = Math.min(wieOft, wieOftMoeglich(r));
  if (!r || n <= 0) return;
  for (const [art, k] of Object.entries(r.aus)) nimmAusBesitz(Number(art), k * n);
  for (let i = 0; i < n; i++) ofen.auftraege.push(nr);
  meldung(n === 1 ? `Ein ${BLOECKE[r.wird].name} kommt in den Ofen.` : `${n} ${BLOECKE[r.wird].name} kommen in den Ofen.`, true);
}

// Jede Runde der Spielschleife
function aktualisiereSchmelze(dt) {
  for (let i = huepfendeBarren.length - 1; i >= 0; i--) {
    const h = huepfendeBarren[i];
    h.zeit += dt;
    if (h.zeit >= 1) {
      huepfendeBarren.splice(i, 1);
      schwebeText(tuerX(HAEUSER.lager), -60, '+1 ' + BLOECKE[h.art].name, BLOECKE[h.art].farbe);
    }
  }
  if (!ofen.auftraege.length) return;
  const r = REZEPTE[ofen.auftraege[0]];
  ofen.uhr += dt;
  const balken = document.getElementById('ofenBalken');      // offenes Schmelze-Fenster mitlaufen lassen
  if (balken) balken.style.width = Math.min(100, ofen.uhr / r.dauer * 100) + '%';
  if (ofen.uhr < r.dauer) return;
  // Ein Barren ist fertig: ab ins Lagerhaus
  ofen.uhr = 0;
  ofen.auftraege.shift();
  lager.set(r.wird, (lager.get(r.wird) || 0) + 1);
  huepfendeBarren.push({ art: r.wird, zeit: 0 });
  funken(ofenLochX(), -22, 10);
  if (!ofen.auftraege.length) meldung('Die Schmelze ist fertig – deine Barren liegen im Lagerhaus.', true);
  if (offenerLaden === 'schmelze' || offenerLaden === 'lager') zeigeLaden();
}

// ---------- Fenster ----------
function schmelzeFenster() {
  let imOfen = '<p class="leer">Der Ofen ist kalt. Bring Erz und Kohle!</p>';
  if (ofen.auftraege.length) {
    const r = REZEPTE[ofen.auftraege[0]], danach = ofen.auftraege.length - 1;
    imOfen = `<div class="imOfen">${blockBild(r.wird)}<span class="name">Im Ofen: ${BLOECKE[r.wird].name}
        <small>${danach ? `danach noch ${danach}` : 'das ist der letzte'}</small></span>
      <span class="balken"><i id="ofenBalken" style="width:${Math.min(100, ofen.uhr / r.dauer * 100)}%"></i></span></div>`;
  }
  const reihen = REZEPTE.map((r, nr) => ({ r, nr })).filter(({ r }) => entdeckt.has(erzVon(r))).map(({ r, nr }) => {
    const geht = wieOftMoeglich(r), erz = erzVon(r);
    return `<li>${blockBild(r.wird)}<span class="name">${BLOECKE[r.wird].name}
        <small>${zutatenText(r)} · ${r.dauer} Sekunden · Händler zahlt ${BLOECKE[r.wird].wert}</small>
        <small class="reicht">du hast ${imBesitz(erz)} ${BLOECKE[erz].name} und ${imBesitz(KOHLE)} Kohle</small></span>
      <button type="button" data-aktion="schmelzen" data-nr="${nr}" data-anzahl="1" ${geht ? '' : 'disabled'}>1</button>
      <button type="button" data-aktion="schmelzen" data-nr="${nr}" data-anzahl="999" ${geht > 1 ? '' : 'disabled'}>Alle ${geht > 1 ? geht : ''}</button></li>`;
  }).join('');
  return kopf('Schmelze') +
    `<p class="sagt">„Drei Erz und ein Stück Kohle – daraus mache ich dir einen Barren.“</p>
     ${imOfen}
     <h3>Rezepte <small>Erz und Kohle aus Rucksack und Lager</small></h3>
     <ul class="waren">${reihen}</ul>
     <p class="leer">Fertige Barren kommen ins Lagerhaus. Der Ofen arbeitet weiter, während du gräbst.</p>`;
}
