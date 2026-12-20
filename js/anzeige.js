// Grubenwerk – anzeige.js
// Was über dem Spiel steht: Tiefe, Hacke mit Haltbarkeit, Meldungen, Info unten links, Legende.

// ---------- Meldungen in der Mitte oben ----------
const meldungEl = document.getElementById('meldung');
let meldungUhr = 0, letzteMeldung = '';
function meldung(text, gut) {
  if (text === letzteMeldung && meldungEl.classList.contains('zeigen')) return;   // nicht dauernd dasselbe
  letzteMeldung = text;
  meldungEl.textContent = text;
  meldungEl.className = 'meldung zeigen' + (gut ? ' gut' : '');
  clearTimeout(meldungUhr);
  meldungUhr = setTimeout(() => { meldungEl.className = 'meldung' + (gut ? ' gut' : ''); }, 2200);
}

// ---------- Die Hacke: Name, Stufe und ein Kästchen pro Block Haltbarkeit ----------
const hackeEl = document.getElementById('hackeAnzeige');
function zeigeHacke() {
  const voll = hacke.haltbarkeit, max = hacke.maxHaltbarkeit;
  // Bis 20 Blöcke ein Kästchen pro Block, bei späteren Hacken ein Balken
  const kaestchen = max <= 20
    ? Array.from({ length: max }, (_, i) => `<i class="${i < voll ? 'voll' : ''}"></i>`).join('')
    : `<span class="balken"><span style="width:${voll / max * 100}%"></span></span>`;
  const stumpf = voll === 0;
  hackeEl.className = 'hacke' + (stumpf ? ' stumpf' : '');
  hackeEl.innerHTML = `<div class="kopf"><b>${hacke.name}</b> <small>Stufe ${hacke.stufe}</small></div>
    <div class="kaestchen" aria-label="Haltbarkeit ${voll} von ${max} Blöcken">${kaestchen}</div>
    <small>${stumpf ? 'Stumpf! Ab zum Schmied an der Oberfläche.' : `hält noch ${voll} ${voll === 1 ? 'Block' : 'Blöcke'}`}</small>
    ${(stumpf || rucksackVoll()) && bergmannTiefe() > 0 ? '<button type="button" id="seil">Seil hochziehen</button>' : ''}`;
  const seil = document.getElementById('seil');
  if (seil) seil.onclick = seilHochziehen;
}
// Notausgang, solange es keine Leitern gibt: die Kumpel ziehen den Bergmann am Seil hoch
// (wenn die Hacke stumpf oder der Rucksack voll ist)
function seilHochziehen() {
  bergmannStart();
  zumBergmann();
  meldung(hacke.haltbarkeit === 0 ? 'Hochgezogen! Der Schmied rechts schärft deine Hacke.'
    : 'Hochgezogen! Der Händler links kauft deine Funde.', true);
  zeigeHacke();
}

// Die Anzeigen stehen unter der Leiste. Ihre Höhe ändert sich auf dem Handy.
function leisteMessen() {
  const h = document.querySelector('.leiste').offsetHeight;
  document.documentElement.style.setProperty('--leiste-h', h + 'px');
}

const tiefeEl = document.getElementById('tiefe');
const infoEl = document.getElementById('info');
let letzteTiefe = -1;
function zeigeTiefe() {
  const m = bergmannTiefe();
  if (m === letzteTiefe) return;
  letzteTiefe = m;
  rekord = Math.max(rekord, m);
  if (hacke.haltbarkeit === 0 || rucksackVoll()) zeigeHacke();   // Seil-Knopf erscheint oder verschwindet
  tiefeEl.innerHTML = `<b>${m} m</b> <small>Rekord ${rekord} m</small>`;
}
function zeigeInfo() {
  let text = `Welt Nr. ${samen} · ${abschnitte.size} Abschnitte erzeugt`;
  if (zeiger) {
    const art = holeBlock(zeiger.x, zeiger.y);
    if (art !== LUFT) text = `${BLOECKE[art].name} in ${Math.max(0, zeiger.y)} m Tiefe · ` + text;
  }
  infoEl.textContent = text;
}
function zeigeLegende() {
  document.getElementById('legende').innerHTML = LEGENDE.map(a => {
    const b = BLOECKE[a];
    return `<span><i style="background:${b.farbe}">${b.sprenkel ? `<em style="background:${b.sprenkel}"></em>` : ''}</i>${b.name}</span>`;
  }).join('');
}
