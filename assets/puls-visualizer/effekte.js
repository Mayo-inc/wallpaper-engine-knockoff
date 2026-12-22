/* Effekte für den Puls-Visualizer: Masken zum Ausblenden (Verlauf, Pixel, Punkte …) und Farbverläufe fürs Logo.
 *
 * Eine Maske ist ein Bild, dessen Deckkraft sagt, was sichtbar bleibt. Sie wird einmal berechnet und dann behalten:
 * Pro Bild kostet ein Effekt nur ein bis zwei Kopien auf der Grafikkarte. */
window.Effekte = (() => {
    'use strict';
    const TAU = Math.PI * 2;
    const klemm = (w, a, b) => Math.max(a, Math.min(b, w));

    // ------------------------------------------------------------------ Masken

    /** Wie weit ist der Punkt (0–1, 0–1) vom Ende weg, an dem ausgeblendet wird? 0 = am Ende */
    const RICHTUNG = {
        oben: (x, y) => y, unten: (x, y) => 1 - y, links: x => x, rechts: x => 1 - x,
        beide: (x, y) => 2 * Math.min(y, 1 - y), seiten: x => 2 * Math.min(x, 1 - x),
        rand: (x, y) => 1 - Math.hypot(x - 0.5, y - 0.5) * 2, mitte: (x, y) => Math.hypot(x - 0.5, y - 0.5) * 2
    };
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(x => (x + 0.5) / 16);
    /** Fester Zufall je Kästchen, 0–1 */
    function zufall(i, j, s) {
        let h = Math.imul(i + 1, 374761393) ^ Math.imul(j + 1, 668265263) ^ Math.imul(s + 1, 974634777);
        h = Math.imul(h ^ h >>> 13, 1274126177);
        return ((h ^ h >>> 16) >>> 0) / 4294967296;
    }
    /** Aus Deckung (0–1) wird Deckkraft je Kästchen */
    const KAESTCHEN = {
        verlauf: d => d,
        pixel: (d, i, j, s) => d > zufall(i, j, s) * 0.98 + 0.01 ? 1 : 0,
        pixelweich: (d, i, j, s) => d <= 0 ? 0 : d >= 1 ? 1 : klemm(d + (zufall(i, j, s) - 0.5) * 1.1 * Math.min(1, 4 * d * (1 - d)), 0, 1),
        raster: (d, i, j) => d > BAYER[(j & 3) * 4 + (i & 3)] ? 1 : 0
    };
    /** Formen, die mit der Deckung wachsen. Alle laufen im Uhrzeigersinn, damit Überlappungen gefüllt bleiben. */
    const FORMEN = {
        punkte(p, x, y, b, h, d) { const r = Math.sqrt(d) * 0.72 * Math.max(b, h); p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); },
        rauten(p, x, y, b, h, d) { const u = b * d * 1.03, v = h * d * 1.03; p.moveTo(x, y - v); p.lineTo(x + u, y); p.lineTo(x, y + v); p.lineTo(x - u, y); p.closePath(); },
        linien(p, x, y, b, h, d) { p.rect(x - b / 2 - 0.5, y - h * d / 2, b + 1, h * d); }
    };

    const speicher = new Map();                     // Platz → { grund, masken: Map }
    /** o: art, breite, hoehe, spalten, zeilen, saat und deckung(x, y) mit x, y von 0 bis 1.
     *  „grund“ beschreibt alles, was gleich bleibt, „stufe“ das, was sich mit der Musik ändert. */
    function maske(platz, grund, stufe, o) {
        let s = speicher.get(platz);
        if (!s || s.grund !== grund) speicher.set(platz, s = { grund, masken: new Map() });
        let c = s.masken.get(stufe);
        if (c) return c;
        if (s.masken.size >= 8) s.masken.delete(s.masken.keys().next().value);
        s.masken.set(stufe, c = document.createElement('canvas'));
        const { art, spalten, zeilen, deckung } = o, fn = KAESTCHEN[art];
        if (fn) {                                    // ein Bildpunkt je Kästchen, beim Zeichnen vergrößert
            c.width = spalten;
            c.height = zeilen;
            const x = c.getContext('2d'), bild = x.createImageData(spalten, zeilen);
            for (let j = 0, n = 3; j < zeilen; j++) for (let i = 0; i < spalten; i++, n += 4)
                bild.data[n] = Math.round(255 * fn(deckung((i + 0.5) / spalten, (j + 0.5) / zeilen), i, j, o.saat || 0));
            x.putImageData(bild, 0, 0);
            return c;
        }
        c.width = Math.ceil(o.breite);
        c.height = Math.ceil(o.hoehe);
        const x = c.getContext('2d');
        x.beginPath();
        if (art === 'dreiecke') {                    // lückenloses Muster: abwechselnd Spitze oben und unten
            const a = o.breite / spalten, n = Math.max(1, Math.round(o.hoehe / (a * 1.732))), h = o.hoehe / n;
            for (let j = 0; j < n; j++) for (let i = -1; i <= spalten; i++) {
                const auf = (i + j) & 1 ? 1 : -1, mx = (i + 0.5) * a, my = (j + 0.5) * h + auf * h / 6;
                const d = deckung(klemm(mx / o.breite, 0, 1), klemm(my / o.hoehe, 0, 1));
                if (d < 0.02) continue;
                const k = d * 1.04;
                x.moveTo(mx, my - auf * h * 2 / 3 * k);
                x.lineTo(mx + auf * a * k, my + auf * h / 3 * k);
                x.lineTo(mx - auf * a * k, my + auf * h / 3 * k);
                x.closePath();
            }
        } else {
            const b = o.breite / spalten, h = o.hoehe / zeilen, form = FORMEN[art] || FORMEN.punkte;
            for (let j = 0; j < zeilen; j++) for (let i = 0; i < spalten; i++) {
                const d = deckung((i + 0.5) / spalten, (j + 0.5) / zeilen);
                if (d > 0.985) x.rect(i * b - 0.5, j * h - 0.5, b + 1, h + 1);
                else if (d > 0.015) form(x, (i + 0.5) * b, (j + 0.5) * h, b, h, d);
            }
        }
        x.fill();
        return c;
    }
    const weich = t => { t = klemm(t, 0, 1); return t * t * (3 - 2 * t); };

    // ------------------------------------------------------------------ Farbverläufe

    const hex = t => t.split(' ').map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)));
    const FARBEN = {
        sonne: hex('ff9a3d f0436f 7b2ff0'), feuer: hex('ffb52e f2541b 8f1230'), ozean: hex('27c4e8 2b6be6 2a2a9c'), eis: hex('8fd6ff 5b9bea 5a5fc7'),
        wald: hex('8fd14f 1f9d6b 0e4f5c'), beere: hex('ff6fae b03ad6 4a1f8f'), neon: hex('00d9bd 7a3cff ff2e93'),
        regenbogen: hex('f0436f ff9a3d e8c62b 35b86b 2b8be6 8a3cf0')
    };
    /** art: linear, radial oder kegel. winkel in Bogenmaß, 0 = von oben nach unten */
    function verlauf(g, art, x, y, r, farben, winkel) {
        const css = f => `rgb(${f[0]},${f[1]},${f[2]})`;
        let v, liste = farben;
        if (art === 'kegel' && g.createConicGradient) {
            v = g.createConicGradient(winkel - TAU / 4, x, y);
            liste = [...farben, farben[0]];          // damit keine Kante entsteht
        } else if (art === 'radial') v = g.createRadialGradient(x, y, 0, x, y, r);
        else { const dx = -Math.sin(winkel) * r, dy = Math.cos(winkel) * r; v = g.createLinearGradient(x - dx, y - dy, x + dx, y + dy); }
        liste.forEach((f, i) => v.addColorStop(i / (liste.length - 1), css(f)));
        return v;
    }

    /** Welche Farbe hat der Verlauf an dieser Stelle? x, y von der Mitte aus, in Radien. Passt genau zu verlauf(). */
    function farbeBei(art, farben, winkel, x, y) {
        const n = farben.length;
        if (n === 1 || art === 'flach') return farben[0];
        const kegel = art === 'kegel', enden = kegel ? n : n - 1;
        const t = kegel ? (((Math.atan2(y, x) - winkel + TAU / 4) / TAU) % 1 + 1) % 1 : klemm(art === 'radial' ? Math.hypot(x, y) : (y * Math.cos(winkel) - x * Math.sin(winkel) + 1) / 2, 0, 1);
        const i = Math.min(enden - 1, Math.floor(t * enden)), u = t * enden - i, a = farben[i], b = farben[(i + 1) % n];
        return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    }

    return { zufall, farbeBei, RICHTUNG, FARBEN, hart: art => art === 'pixel' || art === 'pixelweich' || art === 'raster', maske, weich, verlauf };
})();
