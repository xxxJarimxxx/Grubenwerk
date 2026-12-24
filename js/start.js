// Grubenwerk – start.js
// Spielschleife und Spielstart.

// ---------- Spielschleife: Bergmann bewegen, Kamera nachziehen, neu zeichnen ----------
let letzteZeit = performance.now(), spielzeit = 0, infoUhr = 0;
function loop(jetzt) {
  const dt = Math.max(0, Math.min(0.1, (jetzt - letzteZeit) / 1000));   // nie negativ, nie zu groß
  letzteZeit = jetzt; spielzeit += dt;
  const e = eingabe();
  const imAufzug = aktualisiereAufzug(dt, e);          // fährt er mit, steht er still in der Kabine
  autoLeitern(e);                                      // Leiterbau: beim Hochklettern Leitern setzen
  treppenAssistent(e, dt);                             // T gehalten: schräg nach unten graben und bauen
  e.hoch = e.springen;                                 // nach oben drücken = auch nach oben graben
  if (e.springen && deckeUeberKopf(bergmann) && (bergmann.amBoden || bergmann.amLeiter)) e.springen = false;   // Fels über dem Kopf: hacken statt springen
  if (!imAufzug) bewegeBergmann(bergmann, dt, e);
  aktualisiereGraben(dt, e);
  aktualisiereDorf();
  aktualisiereSchmelze(dt);
  kameraFolgen(dt);
  draw(spielzeit);
  aktualisiereSpeichern(dt);
  infoUhr += dt;
  if (infoUhr > 0.5) { infoUhr = 0; zeigeInfo(); }     // zweimal pro Sekunde die Info auffrischen
  requestAnimationFrame(loop);
}

// ---------- Start ----------
// Gemerkte Leitern oder Fackeln wieder hinstellen. liste = Texte wie "12,40", menge = gesetzteLeitern / gesetzteFackeln
function stelleWiederHin(liste, art, menge) {
  for (const s of liste || []) {
    const [x, y] = s.split(',').map(Number);
    if (holeBlock(x, y) === LUFT) { setzeBlock(x, y, art); menge.add(s); }
  }
}
// gespeichert = der gemerkte Spielstand (aus speichern.js) oder nichts für einen frischen Start
function wendeAn(gespeichert) {
  neueWelt(gespeichert.samen);
  for (const g of entpackeGegraben(gespeichert.gegraben)) { setzeBlock(g[0], g[1], g[2] ?? LUFT); gegraben.push(g); }   // auch gelandeter Kies
  if (gespeichert.hacke) { nimmHacke(Math.min(gespeichert.hacke.nr || 0, HACKEN.length - 1)); hacke.haltbarkeit = Math.min(hacke.maxHaltbarkeit, gespeichert.hacke.haltbarkeit ?? hacke.maxHaltbarkeit); }
  muenzen = gespeichert.muenzen || 0;
  for (const a of gespeichert.entdeckt || []) entdeckt.add(a);
  fackeln = gespeichert.fackeln ?? START_FACKELN;
  stelleWiederHin(gespeichert.gesetzteFackeln, FACKEL, gesetzteFackeln);
  lampeNr = Math.min(gespeichert.lampeNr || 0, LAMPEN.length - 1);
  // Gegrabene Gänge und ihre Wände gelten als schon gesehen
  for (const [x, y] of gegraben) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) merkeGesehen(x + dx, y + dy);
  leitern = gespeichert.leitern ?? START_LEITERN;
  stelleWiederHin(gespeichert.gesetzteLeitern, LEITER, gesetzteLeitern);
  holz = gespeichert.holz ?? START_HOLZ;
  for (const [s, art] of gespeichert.gebaut || []) {
    const [x, y] = s.split(',').map(Number);
    if (holeBlock(x, y) === LUFT && [TREPPE_RECHTS, TREPPE_LINKS, STUETZE].includes(art)) { setzeBlock(x, y, art); gebaut.set(s, art); }
  }
  nimmRucksack(Math.min(gespeichert.rucksackNr || 0, RUCKSAECKE.length - 1));
  (gespeichert.rucksack || []).forEach((p, i) => { if (i < rucksack.length) rucksack[i] = p; });
  for (const [art, n] of gespeichert.lager || []) if (BLOECKE[art] && n > 0) lager.set(art, n);
  if (gespeichert.ofen) {
    ofen.auftraege = (gespeichert.ofen.auftraege || []).filter(nr => REZEPTE[nr]);
    ofen.uhr = gespeichert.ofen.uhr || 0;
  }
  stelleAufzug(gespeichert.aufzug || {});
  Object.assign(cam, gespeichert.cam);
  if (gespeichert.bergmann) Object.assign(bergmann, gespeichert.bergmann);
  if (!gespeichert.bergmann || stoesstAn(bergmann)) bergmannStart();
  rekord = gespeichert.rekord || 0;
}
function zeigeAlles() {
  kameraBegrenzen();
  samenEl.value = samen;
  zeigeInfo();
  zeigeHacke();
  zeigeRucksack();
  zeigeMuenzen();
  zeigeBaumenue();
  zeigeLegende(); leisteMessen();                      // Legende erst jetzt: gespeicherte Entdeckungen sind geladen
}
function starte(gespeichert) {
  resize();
  leisteMessen();
  macheMuster();
  zeigeLegende();
  if (gespeichert && gespeichert.samen) wendeAn(gespeichert);
  else { bergmannStart(); kameraStart(); }
  zeigeAlles();
  zuletztGespeichert = '';
  standBeimStart = standMarke();
  verbindeWolke();
  requestAnimationFrame(loop);
}
// Ein Spielstand kommt erst nach dem Start an (aus dem Claude-Speicher): Welt neu aufbauen und übernehmen
function uebernimmSpielstand(gespeichert) {
  startNeueWelt(gespeichert.samen);
  wendeAn(gespeichert);
  zeigeAlles();
}
// iPhone-App vom Home-Bildschirm: volle Bildschirmhöhe nutzen (sonst bleibt unten ein Balken frei).
// screen.width/height gelten auf dem iPhone immer fürs Hochformat, daher je nach Drehung tauschen.
function passeAppAn() {
  if (!navigator.standalone) return;
  const hoch = matchMedia('(orientation: portrait)').matches;
  const voll = hoch ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
  document.documentElement.classList.add('app');
  document.documentElement.style.setProperty('--app-h', Math.max(voll, window.innerHeight) + 'px');
}
passeAppAn();
addEventListener('resize', () => { passeAppAn(); resize(); leisteMessen(); kameraBegrenzen(); });
// Als App offline spielbar machen (nur auf der echten Webseite, nicht als Datei oder eingebettet im Artefakt)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && window.top === window.self)
  navigator.serviceWorker.register('sw.js').catch(() => {});

const hot = window.claude && window.claude.hot;
if (hot) hot.snapshot(spielstand);
if (hot && hot.ready) hot.ready(d => starte(lesbarerStand(d) ? d : ladeLokal()));
else starte(hot && lesbarerStand(hot.data) ? hot.data : ladeLokal());
