/* Bausteine für den Expressive-Stil des Puls-Visualizers: Formen, die sich ineinander verwandeln, und Farbtöne wie Material You.
 * Formen und Farben stammen aus ../expressive/expressive.js (jedes Wallpaper ist ein eigenes Paket, darum eine Kopie).
 *
 * Jede Form ist eine Liste von Abständen zur Mitte (Radius je Winkel). Verwandeln = Listen mischen. */
window.Material = (() => {
    'use strict';
    const TAU = Math.PI * 2, PUNKTE = 84;
    const klemm = (w, a, b) => Math.max(a, Math.min(b, w));
    const misch = (a, b, t) => a + (b - a) * t;

    /** Vieleck mit runden Ecken: p klein = runder */
    const eck = (n, p, dreh = 0, sx = 1, sy = 1) => w => {
        let s = 0;
        for (let i = 0; i < n; i++) { const a = dreh + (i + 0.5) / n * TAU, c = (Math.cos(w) * Math.cos(a) / sx + Math.sin(w) * Math.sin(a) / sy); if (c > 0) s += c ** p; }
        return s ** (-1 / p);
    };
    const welle = (n, tief, dreh = 0) => w => 1 + tief * Math.cos(n * (w + dreh));
    const blatt = (n, tief, dreh = 0) => w => 1 - tief + tief * 1.6 * Math.abs(Math.cos(n / 2 * (w + dreh))) ** 0.8;
    const zacke = (n, tief, p) => w => { const x = Math.abs(((w / TAU * n) % 1 + 1) % 1 - 0.5) * 2; return 1 - tief + tief * 2 * (x ** p); };
    const ROH = {
        kreis: () => 1,
        cookie4: welle(4, 0.13, Math.PI / 4), cookie6: welle(6, 0.08), cookie9: welle(9, 0.06), cookie12: welle(12, 0.045),
        klee4: blatt(4, 0.3, Math.PI / 4), klee8: blatt(8, 0.17),
        blume: w => 1 + 0.2 * Math.cos(5 * (w + TAU / 4)) - 0.03 * Math.cos(10 * (w + TAU / 4)),
        sonne: zacke(8, 0.12, 1.1), strahlen: zacke(12, 0.17, 0.9), funken: zacke(16, 0.2, 1),
        dreieck: eck(3, 7, TAU / 4 + TAU / 6), quadrat: eck(4, 9, -TAU / 8), raute: eck(4, 8, 0, 1.12, 0.92), fuenfeck: eck(5, 12, TAU / 20), sechseck: eck(6, 16, 0),
        pille: eck(4, 5, -TAU / 8, 1.35, 0.72), schraeg: w => eck(4, 8, -TAU / 8, 1.12, 0.92)(w + 0.35 * Math.sin(2 * w)),
        juwel: eck(8, 14, 0, 1.1, 0.95), bogen: w => Math.sin(w) > 0 ? eck(4, 10, -TAU / 8)(w) : misch(1, eck(4, 10, -TAU / 8)(w), klemm(1 + Math.sin(w) * 2.2, 0, 1)),
        herz: null,                                  // siehe HERZ
        ei: w => 1 + 0.13 * Math.sin(w) + 0.03 * Math.cos(2 * w), mond: w => 1 - 0.42 * Math.exp(-((((w + Math.PI + 0.6) % TAU) - Math.PI) ** 2) / 0.22)
    };
    /** Herz über seine Parameterkurve: zu jedem Winkel den äußersten Punkt suchen */
    const HERZ = (() => {
        const aus = new Float32Array(PUNKTE).fill(0);
        for (let t = 0; t < TAU; t += 0.004) {
            const x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 1.5;
            const i = Math.round(((Math.atan2(y, x) + TAU) % TAU) / TAU * PUNKTE) % PUNKTE;
            aus[i] = Math.max(aus[i], Math.hypot(x, y) / 13.5);
        }
        for (let i = 0; i < PUNKTE; i++) if (!aus[i]) aus[i] = (aus[(i + PUNKTE - 1) % PUNKTE] + (aus[(i + 1) % PUNKTE] || aus[(i + PUNKTE - 1) % PUNKTE])) / 2;
        return aus;
    })();
    const FORM = {};
    for (const [name, fn] of Object.entries(ROH)) {
        const r = name === 'herz' ? HERZ.slice() : Float32Array.from({ length: PUNKTE }, (_, i) => fn(i / PUNKTE * TAU));
        let s = 0;
        for (const x of r) s += x * x;
        s = Math.sqrt(s / PUNKTE);                    // alle Formen wirken gleich groß
        FORM[name] = r.map(x => x / s);
    }
    const AUSWAHL = {
        gemischt: ['cookie4', 'cookie6', 'cookie9', 'cookie12', 'klee4', 'klee8', 'blume', 'sonne', 'strahlen', 'quadrat', 'fuenfeck', 'pille', 'schraeg', 'juwel', 'herz', 'dreieck', 'kreis'],
        cookies: ['cookie4', 'cookie6', 'cookie9', 'cookie12', 'kreis'], blumen: ['blume', 'klee4', 'klee8', 'cookie6', 'herz'],
        kantig: ['dreieck', 'quadrat', 'raute', 'fuenfeck', 'sechseck', 'juwel', 'schraeg'], strahlen: ['sonne', 'strahlen', 'funken', 'cookie12'],
        rund: ['kreis', 'ei', 'pille', 'bogen', 'mond', 'cookie4'], herzen: ['herz']
    };
    const KOS = Float32Array.from({ length: PUNKTE }, (_, i) => Math.cos(i / PUNKTE * TAU)), SIN = Float32Array.from({ length: PUNKTE }, (_, i) => Math.sin(i / PUNKTE * TAU));

    /** Form als geschlossene Kurve. ziel = Leinwand oder Path2D, r = Radius-Liste */
    function pfad(ziel, r, x, y, mal, winkel) {
        const c = Math.cos(winkel) * mal, s = Math.sin(winkel) * mal;
        // Glatte Kurve durch die Punkte: die Mitten verbinden, die Punkte ziehen
        const px = (u, v) => x + u * c - v * s, py = (u, v) => y + u * s + v * c;
        let ax = KOS[0] * r[0], ay = SIN[0] * r[0];
        const qx = KOS[PUNKTE - 1] * r[PUNKTE - 1], qy = SIN[PUNKTE - 1] * r[PUNKTE - 1];
        ziel.moveTo(px((qx + ax) / 2, (qy + ay) / 2), py((qx + ax) / 2, (qy + ay) / 2));
        for (let i = 0; i < PUNKTE; i++) {
            const j = (i + 1) % PUNKTE, nx = KOS[j] * r[j], ny = SIN[j] * r[j];
            ziel.quadraticCurveTo(px(ax, ay), py(ax, ay), px((ax + nx) / 2, (ay + ny) / 2), py((ax + nx) / 2, (ay + ny) / 2));
            ax = nx; ay = ny;
        }
        ziel.closePath();
    }
    /** Fertige Pfade mit Radius 1, für viele kleine Formen */
    const PFAD = Object.fromEntries(Object.entries(FORM).map(([name, r]) => { const p = new Path2D(); pfad(p, r, 0, 0, 1, 0); return [name, p]; }));

    // ------------------------------------------------------------------ Farben (OKLCH: gleiche Helligkeit sieht auch gleich hell aus)

    const linear = x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    const gamma = x => x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
    function zuLch([r, gr, b]) {
        [r, gr, b] = [r, gr, b].map(x => linear(x / 255));
        const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * gr + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * gr + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * gr + 0.6299787005 * b);
        const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
        return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, bb), Math.atan2(bb, a)];
    }
    function lch(L, C, h) {
        for (let c = C; ; c *= 0.9) {                 // zu bunt für den Bildschirm: Buntheit senken, Helligkeit behalten
            const a = c * Math.cos(h), b = c * Math.sin(h);
            const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
            const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
            if (c < 0.004 || rgb.every(x => x > -0.002 && x < 1.002)) return rgb.map(x => Math.round(gamma(klemm(x, 0, 1)) * 255));
        }
    }
    /** [Farbton-Verschiebung in Grad, Buntheit] für Haupt-, Neben- und dritte Farbe */
    const PALETTE = {
        ausdruck: [[0, 0.16], [60, 0.11], [-75, 0.12]], lebendig: [[0, 0.21], [22, 0.17], [45, 0.19]], ruhig: [[0, 0.07], [15, 0.05], [50, 0.06]],
        ton: [[0, 0.13], [0, 0.09], [0, 0.06]], regenbogen: [[0, 0.17], [120, 0.16], [240, 0.17]], obst: [[-50, 0.16], [0, 0.19], [95, 0.15]], grau: [[0, 0.006], [0, 0.004], [0, 0.01]]
    };

    /** Feder: schwingt über das Ziel hinaus, je mehr „federung“ (0–100), desto länger. Werte: k, kV (Tempo), kZ (Ziel) */
    function federn(o, k, dt, federung) {
        const steif = 130, daempf = 2 * Math.sqrt(steif) * misch(1.05, 0.2, federung / 100), v = `${k}V`;
        for (let rest = dt; rest > 0; rest -= 1 / 90) {
            const s = Math.min(rest, 1 / 90);
            o[v] += ((o[`${k}Z`] - o[k]) * steif - o[v] * daempf) * s;
            o[k] += o[v] * s;
        }
    }
    return { PUNKTE, FORM, AUSWAHL, PFAD, PALETTE, pfad, zuLch, lch, federn };
})();
