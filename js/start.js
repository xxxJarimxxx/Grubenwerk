// Grubenwerk – start.js
// Spielschleife und Spielstart.

// ---------- Spielschleife: Bergmann bewegen, Kamera nachziehen, neu zeichnen ----------
let letzteZeit = performance.now(), spielzeit = 0, infoUhr = 0;
function loop(jetzt) {
  const dt = Math.min(0.1, (jetzt - letzteZeit) / 1000);
  letzteZeit = jetzt; spielzeit += dt;
  bewegeBergmann(bergmann, dt, eingabe());
  kameraFolgen(dt);
  draw(spielzeit);
  infoUhr += dt;
  if (infoUhr > 0.5) { infoUhr = 0; zeigeInfo(); }     // zweimal pro Sekunde die Info auffrischen
  requestAnimationFrame(loop);
}

// ---------- Start ----------
// gespeichert = was beim Neuladen der Seite erhalten bleiben soll (Weltnummer, Bergmann, Kamera)
function starte(gespeichert) {
  resize();
  macheMuster();
  zeigeLegende();
  if (gespeichert && gespeichert.samen) {
    neueWelt(gespeichert.samen);
    Object.assign(cam, gespeichert.cam);
    if (gespeichert.bergmann) Object.assign(bergmann, gespeichert.bergmann); else bergmannStart();
    rekord = gespeichert.rekord || 0;
  } else { bergmannStart(); kameraStart(); }
  kameraBegrenzen();
  samenEl.value = samen;
  zeigeInfo();
  requestAnimationFrame(loop);
}
addEventListener('resize', () => { resize(); kameraBegrenzen(); });

const hot = window.claude && window.claude.hot;
if (hot) hot.snapshot(() => ({ samen, cam: { x: cam.x, y: cam.y, zoom: cam.zoom },
  bergmann: { x: bergmann.x, y: bergmann.y, blick: bergmann.blick }, rekord }));
if (hot && hot.ready) hot.ready(starte); else starte(hot && hot.data);
