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
    ${(stumpf || rucksackVoll()) && bergmannTiefe() > 0 ? seilKnopf() : ''}`;
  const seil = document.getElementById('seil');
  if (seil) seil.onclick = seilGedrueckt;
}
// Notausgang: die Kumpel ziehen den Bergmann am Seil hoch (wenn die Hacke stumpf oder der Rucksack voll ist).
// Aber der Rucksack ist zu schwer für das Seil und bleibt unten – alle Funde sind weg!
// Darum muss man zweimal drücken: erst fragt der Knopf nach, dann geht es hoch.
let seilFrageBis = 0;                                    // bis zu dieser Zeit wartet der Knopf auf „Ja“
function seilKnopf() {
  const voll = rucksack.some(Boolean);
  if (performance.now() < seilFrageBis) {
    return `<button type="button" id="seil" class="seilFrage">${voll ? 'Wirklich? Dein Rucksack bleibt unten!' : 'Wirklich hochziehen?'}</button>`;
  }
  return `<button type="button" id="seil">Seil hochziehen${voll ? '<small>Rucksack bleibt unten</small>' : ''}</button>`;
}
function seilGedrueckt() {
  if (performance.now() < seilFrageBis) return seilHochziehen();
  seilFrageBis = performance.now() + 4000;              // 4 Sekunden Zeit zum Bestätigen
  zeigeHacke();
  setTimeout(zeigeHacke, 4050);                          // danach wieder normaler Knopf
}
function seilHochziehen() {
  seilFrageBis = 0;
  const hatteFunde = rucksack.some(Boolean);
  rucksack.fill(null); brocken.length = 0;               // der Rucksack ist weg
  zeigeRucksack();
  bergmannStart();
  zumBergmann();
  if (hatteFunde) meldung('Hochgezogen! Aber dein Rucksack ist unten geblieben – alle Funde sind weg.');
  else meldung(hacke.haltbarkeit === 0 ? 'Hochgezogen! Der Schmied rechts schärft deine Hacke.'
    : 'Hochgezogen! Glück auf!', true);
  zeigeHacke();
}

// Die Anzeigen stehen unter der Leiste. Ihre Höhe ändert sich auf dem Handy.
function leisteMessen() {
  const h = document.querySelector('.leiste').offsetHeight;
  document.documentElement.style.setProperty('--leiste-h', h + 'px');
}

const tiefeEl = document.getElementById('tiefe');
const infoEl = document.getElementById('info');
let letzteTiefe = -1, letzteSchicht = -1;
// In welcher Schicht steckt der Bergmann gerade?
function bergmannSchicht() {
  const x = Math.floor((bergmann.x + BERGMANN_BREITE / 2) / BLOCK);
  return schichtNr(x, Math.max(0, bergmannTiefe() - 1));
}
function zeigeTiefe() {
  const m = bergmannTiefe(), nr = bergmannSchicht();
  if (m === letzteTiefe && nr === letzteSchicht) return;
  // Tiefer in eine neue Schicht? Dann erscheint ihr Name groß in der Mitte.
  if (letzteSchicht >= 0 && nr > letzteSchicht) zeigeSchichtName(nr);
  letzteTiefe = m; letzteSchicht = nr;
  rekord = Math.max(rekord, m);
  if (hacke.haltbarkeit === 0 || rucksackVoll()) zeigeHacke();   // Seil-Knopf erscheint oder verschwindet
  tiefeEl.innerHTML = `<b>${m} m</b> <small>${SCHICHTEN[nr].name} · Rekord ${rekord} m</small>`;
}
// Großer Schichtname in der Mitte, der langsam verblasst
const schichtNameEl = document.getElementById('schichtName');
function zeigeSchichtName(nr) {
  const sch = SCHICHTEN[nr], haerte = BLOECKE[sch.gestein].haerte;
  const zuHart = haerte > hacke.stufe;
  schichtNameEl.innerHTML = `<b>${sch.name}</b><small>${zuHart
    ? `Zu hart für deine Hacke – du brauchst Stufe ${haerte}!`
    : `Härte ${haerte} · ab ${nr * SCHICHT_DICKE} m`}</small>`;
  schichtNameEl.className = 'schichtName' + (zuHart ? ' zuHart' : '');
  void schichtNameEl.offsetWidth;                        // Animation neu starten
  schichtNameEl.classList.add('zeigen');
}

function zeigeInfo() {
  let text = `Welt Nr. ${samen} · ${abschnitte.size} Abschnitte erzeugt`;
  if (zeiger) {
    const art = holeBlock(zeiger.x, zeiger.y);
    if (imDunkeln(zeiger.x, zeiger.y)) text = `Dunkel – hier warst du noch nicht · ` + text;
    else if (art !== LUFT) text = `${BLOECKE[art].name} in ${Math.max(0, zeiger.y)} m Tiefe · ` + text;
  }
  infoEl.textContent = text;
}
// ---------- Legende: nur, was man schon entdeckt hat ----------
const entdeckt = new Set(AM_ANFANG_BEKANNT);
function entdecke(art) {
  if (!LEGENDE.includes(art) || entdeckt.has(art)) return;
  entdeckt.add(art);
  zeigeLegende();
  leisteMessen();
  const wert = BLOECKE[art].wert;
  meldung(`Neu entdeckt: ${BLOECKE[art].name}! (${wert} ${wert === 1 ? 'Münze' : 'Münzen'} beim Händler)`, true);
}
function zeigeLegende() {
  const bekannt = LEGENDE.filter(a => entdeckt.has(a)), fehlen = LEGENDE.length - bekannt.length;
  document.getElementById('legende').innerHTML = bekannt.map(a => {
    const b = BLOECKE[a];
    return `<span><i style="background:${b.farbe}">${b.sprenkel ? `<em style="background:${b.sprenkel}"></em>` : ''}</i>${b.name}</span>`;
  }).join('') + (fehlen ? `<span class="unbekannt"><i>?</i>${fehlen} unbekannt</span>` : '');
}
