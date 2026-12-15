/* Expressive – Wallpaper für AstrieOS im Stil von Material 3 Expressive (eigener Code).
 *
 *   - Formen (Cookie, Blume, Sonne, Herz …) verwandeln sich mit Federung ineinander, im Takt der Musik oder nach Zeit
 *   - Fünf Anordnungen: Schwebend, Riesig, Muster, Zwiebel, Regen
 *   - Farbtöne wie Material You: aus der AstrieOS-Farbe, einer eigenen Farbe oder dem Bild zum Lied, hell oder dunkel
 *   - Große Uhr und eine Musik-Karte mit welligem Fortschritt
 *
 * Jede Form ist eine Liste von Abständen zur Mitte (Radius je Winkel). Verwandeln = Listen mischen, darum passt jede zu jeder. */
(() => {
    'use strict';
    const leinwand = document.getElementById('bild');
    const g = leinwand.getContext('2d', { alpha: false });
    const TAU = Math.PI * 2, PUNKTE = 84;
    const klemm = (w, a, b) => Math.max(a, Math.min(b, w));
    const misch = (a, b, t) => a + (b - a) * t;

    // ------------------------------------------------------------------ Einstellungen

    const e = {
        farben: 'material', farbe: '0.44 0.36 0.85', palette: 'ausdruck', modus: 'dunkel', saettigung: 100, grund: 'flaeche',
        anordnung: 'schwebend', formen: 'gemischt', anzahl: 45, groesse: 100, fuellung: 'gemischt', linie: 100, deckung: 100, tempo: 100, drehen: 100,
        wechsel: 'beides', dauer: 6, federung: 60, musik: 100, puls: 100, kiai: true,
        uhr: 'gross', uhrort: 'mitte', uhrgroesse: 100, uhr24: true, datum: true, uhrform: true,
        karte: true, kartenort: 'unten', maus: 60, klick: true
    };
    window.wallpaperPropertyListener = {
        applyUserProperties(p) {
            const vorher = `${e.anordnung}|${e.anzahl}|${e.formen}|${e.groesse}`;
            for (const [k, v] of Object.entries(p)) if (k in e) e[k] = v.value;
            bildHolen();
            farbenBauen();
            if (`${e.anordnung}|${e.anzahl}|${e.formen}|${e.groesse}` !== vorher) aufbauen();
        },
        applyGeneralProperties(p) { if (p.language) sprache = p.language; }
    };

    // ------------------------------------------------------------------ Formen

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
    const formWahl = nicht => { const l = AUSWAHL[e.formen] || AUSWAHL.gemischt; let n; do n = l[Math.floor(Math.random() * l.length)]; while (l.length > 1 && n === nicht); return n; };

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
    const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

    let material = '#8f6be0', bildFarbe = null;
    const F = { formen: [], alt: null, um: -1e9 };
    /** [Farbton-Verschiebung in Grad, Buntheit] für Haupt-, Neben- und dritte Farbe */
    const PALETTE = {
        ausdruck: [[0, 0.16], [60, 0.11], [-75, 0.12]], lebendig: [[0, 0.21], [22, 0.17], [45, 0.19]], ruhig: [[0, 0.07], [15, 0.05], [50, 0.06]],
        ton: [[0, 0.13], [0, 0.09], [0, 0.06]], regenbogen: [[0, 0.17], [120, 0.16], [240, 0.17]], obst: [[-50, 0.16], [0, 0.19], [95, 0.15]], grau: [[0, 0.006], [0, 0.004], [0, 0.01]]
    };
    const istDunkel = () => e.modus === 'dunkel' || e.modus === 'zeit' && (new Date().getHours() < 7 || new Date().getHours() >= 19);
    let warDunkel = null;

    function farbenBauen() {
        let rgb = [1, 3, 5].map(i => parseInt(material.slice(i, i + 2), 16));
        if (e.farben === 'eigen') rgb = String(e.farbe).trim().split(/\s+/).map(x => klemm(Number(x) || 0, 0, 1) * 255);
        else if (e.farben === 'bild' && bildFarbe) rgb = bildFarbe;
        const h = zuLch(rgb)[2], dunkel = warDunkel = istDunkel(), satt = e.saettigung / 100, pal = PALETTE[e.palette] || PALETTE.ausdruck;
        const ton = (i, L, mal = 1) => lch(L, pal[i][1] * satt * mal, h + pal[i][0] * Math.PI / 180);
        const neu = dunkel ? {
            grund: e.grund === 'schwarz' ? [0, 0, 0] : ton(0, e.grund === 'farbig' ? 0.33 : 0.19, e.grund === 'farbig' ? 0.75 : 0.22),
            grund2: e.grund === 'schwarz' ? [0, 0, 0] : ton(2, e.grund === 'farbig' ? 0.27 : 0.15, e.grund === 'farbig' ? 0.75 : 0.25),
            formen: [ton(0, 0.80), ton(1, 0.76), ton(2, 0.79), ton(0, 0.46), ton(1, 0.40), ton(2, 0.44), ton(0, 0.64)],
            text: ton(0, 0.95, 0.2), haupt: ton(0, 0.83), aufHaupt: ton(0, 0.26), karte: ton(0, 0.29, 0.4), leise: ton(1, 0.78, 0.5)
        } : {
            grund: e.grund === 'schwarz' ? [255, 255, 255] : ton(0, e.grund === 'farbig' ? 0.87 : 0.965, e.grund === 'farbig' ? 0.55 : 0.12),
            grund2: e.grund === 'schwarz' ? [255, 255, 255] : ton(2, e.grund === 'farbig' ? 0.83 : 0.93, e.grund === 'farbig' ? 0.6 : 0.2),
            formen: [ton(0, 0.56), ton(1, 0.60), ton(2, 0.58), ton(0, 0.87), ton(1, 0.88), ton(2, 0.87), ton(0, 0.74)],
            text: ton(0, 0.24, 0.5), haupt: ton(0, 0.50), aufHaupt: ton(0, 0.98, 0.1), karte: ton(0, 0.93, 0.35), leise: ton(1, 0.46, 0.7)
        };
        if (F.grund) { F.alt = F.jetzt; F.um = performance.now(); }
        Object.assign(F, neu);
        F.jetzt ||= neu;
        F.ziel = neu;
    }
    /** Farben gleiten in 0,9 s zu den neuen */
    function farbenJetzt(jetzt) {
        if (!F.alt) return F.jetzt = F.ziel;
        const t = klemm((jetzt - F.um) / 900, 0, 1), w = t * t * (3 - 2 * t), m = (a, b) => a.map((x, i) => Math.round(misch(x, b[i], w)));
        const aus = {};
        for (const k of Object.keys(F.ziel)) aus[k] = k === 'formen' ? F.ziel.formen.map((x, i) => m(F.alt.formen[i], x)) : m(F.alt[k], F.ziel[k]);
        if (t >= 1) F.alt = null;
        return F.jetzt = aus;
    }

    // ------------------------------------------------------------------ Musik

    const band = new Float32Array(8), roh = new Float32Array(8);
    let spitze = 0.02, laut = 0, musikUm = -1e9;
    window.wallpaperRegisterAudioListener?.(w => {
        let max = 0, summe = 0;
        for (let b = 0; b < 8; b++) {
            let s = 0;
            for (let i = 0; i < 8; i++) s = Math.max(s, (w[b * 8 + i] + w[64 + b * 8 + i]) / 2);
            roh[b] = s * (1 + b * 0.4);
            max = Math.max(max, roh[b]);
        }
        spitze = Math.max(max, spitze * 0.996, 0.004);
        for (let b = 0; b < 8; b++) { const z = max > 0.002 ? roh[b] / spitze : 0; band[b] += (z - band[b]) * (z > band[b] ? 0.6 : 0.16); summe += band[b]; }
        laut = summe / 8;
        musikUm = performance.now();
    });
    const takt = { spielt: false, um: -1e9, laenge: 500, erster: false, kiai: false, nr: 0 };
    let anstoss = 0;                                  // gefederter Stoß für alle
    window.astrieWallpaper?.on('takt', t => {
        takt.spielt = t.spielt;
        if (!t.spielt) { takt.kiai = false; return; }
        Object.assign(takt, { um: performance.now() - t.seit, laenge: t.laenge, erster: t.erster, nr: takt.nr + 1 });
        if (t.genau) takt.kiai = t.kiai;
        beat();
    });
    window.astrieWallpaper?.on('kiai', k => { if (k.art !== 'fontaene') takt.kiai = k.an; if (k.an && e.kiai) for (const f of formen) verwandeln(f, 1.6); });
    window.astrieWallpaper?.on('farben', f => { const neu = f.an ? f.akzent : '#8f6be0'; if (neu !== material) { material = neu; farbenBauen(); } });

    const lied = { titel: '', kuenstler: '', um: -1e9, ort: 0, dauer: 0, ortUm: 0, an: false };
    window.wallpaperRegisterMediaPropertiesListener?.(m => { if (m.title !== lied.titel) lied.um = performance.now(); lied.titel = m.title; lied.kuenstler = m.artist; });
    window.wallpaperRegisterMediaTimelineListener?.(m => { lied.ort = m.position; lied.dauer = m.duration; lied.ortUm = performance.now(); });
    window.wallpaperRegisterMediaPlaybackListener?.(m => {
        const an = m.state === 1;
        if (lied.an && !an) lied.ort += (performance.now() - lied.ortUm) / 1000;
        lied.an = an;
        lied.ortUm = performance.now();
    });
    let angemeldet = false;
    function bildHolen() {
        if (angemeldet || e.farben !== 'bild') return;
        angemeldet = true;
        window.astrieWallpaper?.on('bild', async b => {
            bildFarbe = null;
            if (b.bild) try {
                const bild = await createImageBitmap(b.bild), c = document.createElement('canvas');
                c.width = c.height = 20;
                const x = c.getContext('2d', { willReadFrequently: true });
                x.drawImage(bild, 0, 0, 20, 20);
                bild.close();
                const p = x.getImageData(0, 0, 20, 20).data;
                // Farbtöne nach Buntheit gewichtet sammeln, der häufigste gewinnt
                const topf = Array.from({ length: 18 }, () => [0, 0, 0, 0]);
                for (let i = 0; i < p.length; i += 4) {
                    const [L, C, h] = zuLch([p[i], p[i + 1], p[i + 2]]), w = C * C * (L > 0.15 && L < 0.95 ? 1 : 0.2) + 1e-6, q = topf[Math.floor(((h / TAU) % 1 + 1) % 1 * 18)];
                    q[0] += w; q[1] += p[i] * w; q[2] += p[i + 1] * w; q[3] += p[i + 2] * w;
                }
                const [w, r, gr, bl] = topf.sort((a, z) => z[0] - a[0])[0];
                bildFarbe = [r / w, gr / w, bl / w];
            } catch { /* unlesbar */ }
            farbenBauen();
        });
    }

    // ------------------------------------------------------------------ Formen auf dem Bildschirm

    /** Feder: schwingt über das Ziel hinaus, je mehr „Federung“, desto länger */
    function federn(o, k, dt) {
        const steif = 130, daempf = 2 * Math.sqrt(steif) * misch(1.05, 0.2, e.federung / 100);
        for (let rest = dt; rest > 0; rest -= 1 / 90) {
            const s = Math.min(rest, 1 / 90), v = `${k}V`;
            o[v] += ((o[`${k}Z`] - o[k]) * steif - o[v] * daempf) * s;
            o[k] += o[v] * s;
        }
    }
    let formen = [], B = 0, H = 0;
    const zufall = (a, b) => a + Math.random() * (b - a);
    const neueForm = (x, y, r, i) => {
        const f = formWahl();
        return { x, y, r, i, a: f, b: f, t: 1, tV: 0, tZ: 1, s: 0, sV: 0, sZ: 1, w: Math.random() * TAU, dreh: zufall(-1, 1) || 0.5, vx: zufall(-1, 1), vy: zufall(-1, 1), px: 0, pxV: 0, pxZ: 0, py: 0, pyV: 0, pyZ: 0,
            farbe: i % 7, stil: Math.random(), phase: Math.random() * TAU, naechste: performance.now() + zufall(0.2, 1) * e.dauer * 1000, von: Math.random() * 0.4 };
    };
    function aufbauen() {
        if (!B) return;
        const k = Math.min(B, H), gr = e.groesse / 100, n = e.anzahl / 100;
        formen = [];
        if (e.anordnung === 'riesig') {
            formen.push(neueForm(B / 2, H / 2, k * 0.42 * gr, 3));
            for (let i = 0; i < Math.round(n * 9); i++) { const w = i / Math.max(1, Math.round(n * 9)) * TAU + 0.4; formen.push(neueForm(B / 2 + Math.cos(w) * B * 0.43, H / 2 + Math.sin(w) * H * 0.42, k * zufall(0.05, 0.12) * gr, i)); }
        } else if (e.anordnung === 'muster') {
            const zelle = k / misch(2.6, 8, n), sp = Math.ceil(B / zelle) + 1, ze = Math.ceil(H / zelle) + 1;
            for (let y = 0; y < ze; y++) for (let x = 0; x < sp; x++) {
                const f = neueForm((x + 0.5 - (sp - B / zelle) / 2) * zelle, (y + 0.5 - (ze - H / zelle) / 2) * zelle, zelle * 0.41 * gr, x * 3 + y * 5);
                f.reihe = x + y;
                formen.push(f);
            }
        } else if (e.anordnung === 'zwiebel') {
            const lagen = Math.round(misch(3, 11, n));
            for (let i = 0; i < lagen; i++) { const f = neueForm(B / 2, H / 2, misch(Math.hypot(B, H) * 0.52, k * 0.1, i / (lagen - 1)) * gr, i); f.dreh = i % 2 ? 0.5 : -0.5; f.lage = i; formen.push(f); }
        } else {
            const zahl = Math.round(misch(3, 26, n));
            for (let i = 0; i < zahl; i++) {
                const r = k * misch(0.2, 0.055, Math.sqrt(i / zahl)) * gr * zufall(0.8, 1.2) * (n < 0.3 ? 1.35 : 1);
                let best = null;                      // mehrere Plätze probieren, den freiesten nehmen
                for (let v = 0; v < 14; v++) {
                    const x = zufall(0.02, 0.98) * B, y = zufall(0.02, 0.98) * H, frei = Math.min(1e9, ...formen.map(f => Math.hypot(f.x - x, f.y - y) - f.r - r));
                    if (!best || frei > best.frei) best = { x, y, frei };
                }
                formen.push(neueForm(best.x, best.y, r, i));
            }
        }
    }
    function verwandeln(f, kraft = 1, ziel) {
        // Mitten im Verwandeln: von der jetzigen Mischung aus weiter
        if (f.t < 0.98) f.aListe = radien(f).slice(); else f.aListe = null;
        f.a = f.b;
        f.b = ziel || formWahl(f.b);
        f.t = 0; f.tV = 0; f.tZ = 1;
        f.sV += 2.2 * kraft;
        f.naechste = performance.now() + e.dauer * 1000 * zufall(0.75, 1.25);
    }
    const puffer = new Float32Array(PUNKTE);
    function radien(f) {
        const a = f.aListe || FORM[f.a], b = FORM[f.b], t = f.t;
        for (let i = 0; i < PUNKTE; i++) puffer[i] = a[i] + (b[i] - a[i]) * t;
        return puffer;
    }
    function beat() {
        const st = e.puls / 100 * (takt.erster ? 1 : 0.6) * (takt.kiai && e.kiai ? 1.6 : 1);
        for (const f of formen) f.sV += st * (1.3 + (f.i % 3) * 0.5);
        anstoss = 1;
        if (e.wechsel === 'zeit' || e.wechsel === 'nie' || !formen.length) return;
        // Bei jedem Schlag verwandeln sich ein paar, im Kiai viele. Im Muster läuft eine Welle schräg durch.
        if (e.anordnung === 'muster') { for (const f of formen) if ((f.reihe + takt.nr) % (takt.kiai ? 3 : 6) === 0) verwandeln(f, 0.7); return; }
        const viele = e.anordnung === 'riesig' || e.anordnung === 'zwiebel' ? 1 : Math.ceil(formen.length * (takt.kiai ? 0.4 : 0.14));
        if (e.anordnung === 'riesig' && takt.nr % (takt.kiai ? 2 : 4) === 0) verwandeln(formen[0], 0.9);
        for (let i = 0; i < viele; i++) verwandeln(formen[e.anordnung === 'zwiebel' ? takt.nr % formen.length : Math.floor(Math.random() * formen.length)], 0.9);
    }

    const maus = { x: -1e4, y: -1e4, da: 0 };
    addEventListener('mousemove', m => { maus.x = m.clientX / innerWidth; maus.y = m.clientY / innerHeight; maus.da = performance.now(); });
    addEventListener('click', m => {
        if (!e.klick) return;
        const x = m.clientX / innerWidth * B, y = m.clientY / innerHeight * H;
        for (const f of formen) { const d = Math.hypot(f.x - x, f.y - y), k = Math.max(0, 1 - d / (Math.min(B, H) * 0.6)); if (k > 0) setTimeout(() => verwandeln(f, 2 * k), d * 0.35); }
    });

    /** Streifen als Muster: einmal eine kleine Kachel malen, danach ist es so billig wie eine volle Fläche. */
    const kacheln = new Map();
    function streifen(farbe, jetzt) {
        const dick = Math.max(2, Math.min(B, H) * 0.006 * e.linie / 100), ab = Math.max(4, Math.round(dick * 2.3)), name = `${farbe}|${ab}`;
        if (!kacheln.has(name)) {
            if (kacheln.size > 60) kacheln.clear();          // beim Farbwechsel entstehen viele Zwischentöne
            const c = document.createElement('canvas'), x = c.getContext('2d');
            c.width = ab * 4; c.height = 4;
            x.fillStyle = css(farbe);
            for (let i = 0; i < 4; i++) x.fillRect(i * ab, 0, dick, 4);
            kacheln.set(name, g.createPattern(c, 'repeat'));
        }
        const m = kacheln.get(name);
        m.setTransform(new DOMMatrix().rotate(-45).translate(jetzt / 1000 * ab * 0.4 * e.tempo / 100 % (ab * 4), 0));
        return m;
    }
    function formZeichnen(f, farbe, jetzt) {
        const r = radien(f), mal = f.r * Math.max(0.02, f.s), c = Math.cos(f.w) * mal, s = Math.sin(f.w) * mal, x = f.x + f.px, y = f.y + f.py;
        g.beginPath();
        // Glatte Kurve durch die Punkte: die Mitten verbinden, die Punkte ziehen
        let qx = KOS[PUNKTE - 1] * r[PUNKTE - 1], qy = SIN[PUNKTE - 1] * r[PUNKTE - 1], ax = KOS[0] * r[0], ay = SIN[0] * r[0];
        const px = (u, v) => x + u * c - v * s, py = (u, v) => y + u * s + v * c;
        g.moveTo(px((qx + ax) / 2, (qy + ay) / 2), py((qx + ax) / 2, (qy + ay) / 2));
        for (let i = 0; i < PUNKTE; i++) {
            const j = (i + 1) % PUNKTE, nx = KOS[j] * r[j], ny = SIN[j] * r[j];
            g.quadraticCurveTo(px(ax, ay), py(ax, ay), px((ax + nx) / 2, (ay + ny) / 2), py((ax + nx) / 2, (ay + ny) / 2));
            ax = nx; ay = ny;
        }
        g.closePath();
        const art = e.fuellung === 'gemischt' ? (f.stil < 0.62 ? 'voll' : f.stil < 0.86 ? 'umriss' : 'gestreift') : e.fuellung;
        g.globalAlpha = e.deckung / 100;
        if (art === 'umriss') { g.lineWidth = Math.max(1.5, Math.min(B, H) * 0.0075 * e.linie / 100); g.strokeStyle = css(farbe); g.stroke(); }
        else if (art === 'gestreift') {
            g.fillStyle = streifen(farbe, jetzt);
            g.fill();
        } else if (art === 'verlauf') {
            const v = g.createLinearGradient(x - mal, y - mal, x + mal, y + mal), z = F.jetzt.formen[(f.farbe + 2) % 7];
            v.addColorStop(0, css(farbe));
            v.addColorStop(1, css(z));
            g.fillStyle = v;
            g.fill();
        } else { g.fillStyle = css(farbe); g.fill(); }
        g.globalAlpha = 1;
    }

    // ------------------------------------------------------------------ Uhr und Musik-Karte

    const schrift = px => `700 ${px}px Expressive, system-ui, sans-serif`;
    const uhrForm = { x: 0, y: 0, r: 0, i: 0, a: 'cookie9', b: 'cookie9', t: 1, tV: 0, tZ: 1, s: 1, sV: 0, sZ: 1, w: 0, px: 0, py: 0, farbe: 0, stil: 0 };
    let minute = -1;
    function uhrZeichnen(farben, dt, hochkant) {
        if (e.uhr === 'aus') return;
        const d = new Date(), st = e.uhr24 ? d.getHours() : d.getHours() % 12 || 12, hh = String(st).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
        if (minute !== d.getMinutes()) { if (minute >= 0) { uhrForm.a = uhrForm.b; uhrForm.b = formWahl(uhrForm.b); uhrForm.t = 0; uhrForm.tV = 0; uhrForm.sV = 2.5; } minute = d.getMinutes(); }
        federn(uhrForm, 't', dt);
        federn(uhrForm, 's', dt);
        const k = Math.min(B, H), gestapelt = e.uhr === 'gross', rand = k * 0.075, form = e.uhrform && e.uhr !== 'klein';
        // Platz zwischen oben und unten: Musik-Karte und Leiste von AstrieOS aussparen. Passt die Uhr samt Datum nicht, wird sie kleiner.
        const karteDa = e.karte && lied.titel, ab = k * 0.05 + (karteDa && e.kartenort === 'oben' ? k * 0.17 : 0), bis = H - k * (karteDa && e.kartenort === 'unten' ? 0.24 : 0.12);
        const dp = Math.max(13, k * 0.024), datumHoch = e.datum ? dp * 2.9 : 0;
        let px = k * (gestapelt ? 0.25 : e.uhr === 'zeile' ? 0.17 : 0.075) * e.uhrgroesse / 100, breit, hoch, r;
        for (let i = 0; i < 2; i++) {
            g.font = schrift(px);
            breit = gestapelt ? Math.max(g.measureText(hh).width, g.measureText(mm).width) : g.measureText(`${hh}:${mm}`).width;
            hoch = gestapelt ? px * 1.72 : px;
            r = Math.hypot(breit, hoch) * 0.62;
            const passt = (bis - ab - datumHoch) / (form ? r * 2.24 : hoch * 1.2);
            if (passt >= 1) break;
            px *= passt;
        }
        const halbB = form ? r * 1.05 : breit / 2, halbH = form ? r * 1.05 : hoch / 2 + px * 0.2;
        const links = e.uhrort.includes('links'), rechts = e.uhrort.includes('rechts'), oben = e.uhrort.includes('oben'), unten = e.uhrort.includes('unten');
        const x = links ? rand + halbB : rechts ? B - rand - halbB : B / 2, frei = halbH * (form ? 1.07 : 1);
        const y = oben ? Math.max(ab, rand * 1.2) + frei : unten ? bis - datumHoch - frei : (ab + bis - datumHoch) / 2;
        if (form) { Object.assign(uhrForm, { x, y, r: r * (1 + laut * 0.06 * e.musik / 100) }); uhrForm.w += dt * 0.08 * e.drehen / 100; const alt = e.fuellung, al2 = e.deckung; e.fuellung = 'voll'; e.deckung = 100; formZeichnen(uhrForm, farben.haupt, 0); e.fuellung = alt; e.deckung = al2; }
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        g.fillStyle = css(form ? farben.aufHaupt : farben.text);
        g.font = schrift(px);
        if (gestapelt) { g.fillText(hh, x, y - px * 0.1); g.globalAlpha = form ? 0.82 : 1; if (!form) g.fillStyle = css(farben.haupt); g.fillText(mm, x, y + px * 0.8); g.globalAlpha = 1; }
        else g.fillText(`${hh}:${mm}`, x, y + px * 0.35);
        if (!e.datum) return;
        const t = d.toLocaleDateString(sprache, { weekday: 'long', day: 'numeric', month: 'long' }), dy = form ? y + r * 1.12 + dp * 1.5 : y + hoch / 2 + dp * 2.1;
        g.font = schrift(dp);
        const db = g.measureText(t).width + dp * 2, dx = klemm(x, db / 2 + rand * 0.4, B - db / 2 - rand * 0.4);
        g.fillStyle = css(farben.karte);
        g.beginPath();
        g.roundRect(dx - db / 2, dy - dp * 1.35, db, dp * 2.1, dp * 1.05);
        g.fill();
        g.fillStyle = css(farben.text);
        g.fillText(t, dx, dy + dp * 0.08);
    }
    let sprache = navigator.language || 'de-DE';

    const kuerzen = (t, b) => { if (g.measureText(t).width <= b) return t; let n = t.length; while (n > 1 && g.measureText(`${t.slice(0, n)}…`).width > b) n--; return `${t.slice(0, n)}…`; };
    let welleHoch = 0;
    function karteZeichnen(farben, jetzt, dt) {
        if (!e.karte || !lied.titel) return;
        const k = Math.min(B, H), h = k * 0.105, b = Math.min(B * 0.8, k * 0.62), auf = klemm((jetzt - lied.um) / 500, 0, 1), weich = 1 - (1 - auf) ** 3;
        const x = (B - b) / 2, y = e.kartenort === 'oben' ? k * 0.09 - (1 - weich) * h : H - k * 0.11 - h + (1 - weich) * h;
        g.globalAlpha = weich;
        g.fillStyle = css(farben.karte);
        g.beginPath();
        g.roundRect(x, y, b, h, h * 0.36);
        g.fill();
        // Kleine Form links, hüpft mit
        const knopf = { ...uhrForm, x: x + h * 0.56, y: y + h / 2, r: h * 0.3, s: 1 + laut * 0.25 * e.musik / 100, w: jetzt / 1600, a: 'cookie9', b: 'cookie9', aListe: null, t: 1 }, alt = e.fuellung, al2 = e.deckung;
        e.fuellung = 'voll'; e.deckung = 100 * weich; formZeichnen(knopf, farben.haupt, 0); e.fuellung = alt; e.deckung = al2;
        g.globalAlpha = weich;
        g.fillStyle = css(farben.aufHaupt);
        const kx = x + h * 0.56, ky = y + h / 2, q = h * 0.11;
        g.beginPath();
        if (lied.an) { g.rect(kx - q, ky - q, q * 0.7, q * 2); g.rect(kx + q * 0.3, ky - q, q * 0.7, q * 2); } else { g.moveTo(kx - q * 0.7, ky - q); g.lineTo(kx + q, ky); g.lineTo(kx - q * 0.7, ky + q); }
        g.fill();
        const tx = x + h * 1.08, tb = b - h * 1.45;
        g.textAlign = 'left';
        g.textBaseline = 'alphabetic';
        g.font = schrift(h * 0.235);
        g.fillStyle = css(farben.text);
        const titel = kuerzen(lied.titel, tb), breite = g.measureText(titel).width;
        g.fillText(titel, tx, y + h * 0.37);
        g.font = schrift(h * 0.17);
        g.fillStyle = css(farben.leise);
        if (tb - breite > h * 0.8) g.fillText(kuerzen(lied.kuenstler || '', tb - breite - h * 0.15), tx + breite + h * 0.14, y + h * 0.37);
        // Welliger Fortschritt: wellt sich, solange Musik läuft, und wird beim Anhalten glatt
        const ort = lied.dauer ? klemm((lied.ort + (lied.an ? (jetzt - lied.ortUm) / 1000 : 0)) / lied.dauer, 0, 1) : 0, ly = y + h * 0.68, ende = tx + tb * ort;
        welleHoch += ((lied.an ? 1 : 0) - welleHoch) * Math.min(1, dt * 5);
        g.lineCap = 'round';
        g.lineWidth = h * 0.055;
        g.strokeStyle = css(farben.leise, 0.35);
        if (ende + h * 0.12 < tx + tb) { g.beginPath(); g.moveTo(ende + h * 0.12, ly); g.lineTo(tx + tb, ly); g.stroke(); }
        g.strokeStyle = css(farben.haupt);
        g.beginPath();
        const hub = h * 0.05 * welleHoch * (1 + laut), lang = h * 0.36;
        for (let q2 = tx; q2 <= ende; q2 += 2) { const wy = ly + Math.sin((q2 - tx) / lang * TAU - jetzt / 260) * hub; if (q2 === tx) g.moveTo(q2, wy); else g.lineTo(q2, wy); }
        g.stroke();
        g.globalAlpha = 1;
    }

    // ------------------------------------------------------------------ Bild

    let zuletzt = 0;
    function bild(jetzt) {
        requestAnimationFrame(bild);
        const dt = klemm((jetzt - (zuletzt || jetzt)) / 1000, 0, 0.1);
        zuletzt = jetzt;
        jetzt = performance.now();
        const f0 = Math.min(2, devicePixelRatio || 1), b = Math.max(1, Math.round(innerWidth * f0)), h = Math.max(1, Math.round(innerHeight * f0));
        if (b !== B || h !== H) {
            const neu = !B || Math.abs(b / h - B / H) > 0.02, mal = b / (B || b);
            B = leinwand.width = b;
            H = leinwand.height = h;
            // Nur die Auflösung hat gewechselt (Leistungsstufe): Formen behalten, nicht neu würfeln
            if (neu) aufbauen(); else for (const f of formen) { f.x *= mal; f.y *= mal; f.r *= mal; }
        }
        if (e.modus === 'zeit' && istDunkel() !== warDunkel) farbenBauen();
        if (jetzt - musikUm > 500 || !takt.spielt) { laut *= Math.exp(-dt * 3); for (let i = 0; i < 8; i++) band[i] *= Math.exp(-dt * 3); }
        anstoss *= Math.exp(-dt * 6);
        const farben = farbenJetzt(jetzt), k = Math.min(B, H), tempo = e.tempo / 100, hochkant = H > B * 1.2;

        g.fillStyle = css(farben.grund);
        g.fillRect(0, 0, B, H);
        if (e.grund !== 'schwarz') {                  // zweiter Ton als große ruhige Fläche unten
            g.fillStyle = css(farben.grund2);
            g.beginPath();
            g.ellipse(B * 0.5, H * 1.08, B * 0.75, H * 0.5, 0, 0, TAU);
            g.fill();
        }
        const mausDa = e.maus > 0 && jetzt - maus.da < 4000, mx = maus.x * B, my = maus.y * H;
        for (const f of formen) {
            const m = band[f.i % 8] * e.musik / 100;
            if (e.wechsel !== 'nie' && e.wechsel !== 'takt' || e.wechsel === 'beides' && !takt.spielt) if (jetzt > f.naechste && (e.wechsel === 'zeit' || !takt.spielt)) verwandeln(f, 0.6);
            f.sZ = 1 + m * (e.anordnung === 'zwiebel' ? 0.14 : 0.32) + (takt.kiai && e.kiai ? 0.05 : 0);
            federn(f, 't', dt);
            federn(f, 's', dt);
            f.w += dt * f.dreh * 0.35 * e.drehen / 100 * (1 + m * 2 + anstoss * 1.5);
            if (e.anordnung === 'schwebend') {
                f.x += f.vx * k * 0.012 * tempo * dt * (1 + m * 3);
                f.y += f.vy * k * 0.012 * tempo * dt * (1 + m * 3);
                if (f.x < -f.r * 0.3 && f.vx < 0 || f.x > B + f.r * 0.3 && f.vx > 0) f.vx *= -1;
                if (f.y < -f.r * 0.3 && f.vy < 0 || f.y > H + f.r * 0.3 && f.vy > 0) f.vy *= -1;
            } else if (e.anordnung === 'regen') {
                f.y += k * (0.05 + (1 - f.r / k) * 0.07) * tempo * dt * (1 + m * 1.5 + anstoss);
                f.x += Math.sin(jetzt / 1700 + f.phase) * k * 0.012 * dt;
                if (f.y - f.r * 1.5 > H) { f.y = -f.r * 1.5; f.x = zufall(0.02, 0.98) * B; }
            }
            f.pxZ = f.pyZ = 0;
            if (mausDa && e.anordnung !== 'zwiebel') {  // Formen weichen der Maus aus
                const dx = f.x - mx, dy = f.y - my, d = Math.hypot(dx, dy) || 1, w = k * 0.26 + f.r, st = Math.max(0, 1 - d / w) ** 2 * k * 0.13 * e.maus / 60;
                f.pxZ = dx / d * st; f.pyZ = dy / d * st;
            }
            if (f.pxZ || f.px || f.pxV) { federn(f, 'px', dt); federn(f, 'py', dt); if (!f.pxZ && Math.abs(f.px) < 0.05 && Math.abs(f.pxV) < 0.05) f.px = f.pxV = 0; }
            const nr = e.anordnung === 'riesig' && f === formen[0] ? 3 : f.farbe;
            formZeichnen(f, farben.formen[nr], jetzt);
        }
        // Am Handy stehen Uhr und Musik schon auf der Startseite.
        if (!hochkant) { uhrZeichnen(farben, dt, hochkant); karteZeichnen(farben, jetzt, dt); }
    }

    bildHolen();
    farbenBauen();
    document.fonts?.load(schrift(40)).catch(() => {});
    requestAnimationFrame(bild);
})();
