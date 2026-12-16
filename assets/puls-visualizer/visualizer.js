/* Puls-Visualizer – Wallpaper für AstrieOS, angelehnt an den Startbildschirm von osu!lazer (eigener Code, eigenes Logo).
 *
 *   - Dreiecke schweben im Logo nach oben, bei lauter Musik schneller
 *   - Das Logo pulsiert auf jedem Beat (window.astrieWallpaper, genau mit osu!-Beatmap, sonst aus dem Bass)
 *   - Balken rund ums Logo folgen der Musik
 *   - Hintergrund: das Bild der laufenden osu!-Beatmap (oder das Cover), abgedunkelt und auf Wunsch unscharf
 *   - Auf dem Logo: das Astrie-A oder ein eigener Name mit bis zu vier Wörtern
 *   - Auf Wunsch im Stil von Material 3 Expressive (Regler „m3…“, Formen und Farben aus material.js)
 *   - Schriften: mitgelieferte (schrift/), eine auf dem Gerät installierte oder eine eigene Datei
 *   - Kiai: auf jedem Beat ein kurzer weißer Blitz im Logo und an den Seiten, höchstens 3 pro Sekunde
 *
 * Läuft auch in Wallpaper Engine, dann ohne Kiai und mit einem aus dem Bass erkannten Takt. */
(() => {
    'use strict';
    const leinwand = document.getElementById('bild');
    const g = leinwand.getContext('2d', { alpha: false });
    const TAU = Math.PI * 2;
    const klemm = (w, a, b) => Math.max(a, Math.min(b, w));
    const M = window.Material;

    // ------------------------------------------------------------------ Einstellungen

    const e = {
        farben: 'material', farbe: '0.56 0.42 0.88', hintergrund: 'verlauf', groesse: 100, puls: 100, welle: true,
        bild: 'beides', bilddunkel: 55, bildblur: 0, bildzoom: true,
        inhalt: 'a', name: 'Astrie OS', namezeilen: 'auto', schrift: 'modern', schriftdicke: 800, namegroesse: 100, namedreh: 0, nameabstand: 0,
        namegross: false, namefarbe: 'weiss', namefarbe2: '1 0.85 0.4', nameeffekt: 'schatten', nametakt: true,
        dreieckart: 'solid', dreiecklinie: 100, dreieckende: 45, dreiecke: 50, dreieckgroesse: 100, tempo: 100, hintendreiecke: true, balkenart: 'dicht', balken: 100,
        blitz: 60, seiten: true, immer: false, titel: true, maus: 40,
        schriftdatei: '', schriftgeraet: '', titelschrift: true,
        m3: false, m3form: 'wechsel', m3formen: 'gemischt', m3wechsel: 'takt', m3feder: 65, m3dreh: 50, m3schatten: true, m3rand: 'ton', m3palette: 'ausdruck', m3modus: 'dunkel',
        m3teile: 'formen', m3balken: 'pillen', m3karte: true, m3dicke: 60
    };
    window.wallpaperPropertyListener = {
        applyUserProperties(p) {
            for (const [k, v] of Object.entries(p)) if (k in e) e[k] = v.value;
            bildHolen();
            schriftLaden();
            schriftMass = null;
            farbenSetzen();
            dreieckeSetzen();
            if (e.m3) logoForm(e.m3form === 'wechsel' ? M.AUSWAHL[e.m3formen].includes(lf.b) ? lf.b : zufallsForm() : e.m3form);
        }
    };

    // ------------------------------------------------------------------ Farben

    let material = '#8f6be0';
    const F = {};
    const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const mischen = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
    const weRgb = w => String(w).trim().split(/\s+/).map(x => Math.round(klemm(Number(x) || 0, 0, 1) * 255));
    const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

    function farbenSetzen() {
        let basis = [224, 84, 152];
        if (e.farben === 'material') basis = hexRgb(material);
        else if (e.farben === 'eigen') basis = weRgb(e.farbe);
        else if (e.farben === 'bild') basis = liedbild.farbe || hexRgb(material);
        F.text = [255, 255, 255];
        warDunkel = istDunkel();
        if (e.m3 && e.m3palette !== 'aus') { farbenM3(basis); hintergrundBild = null; return; }
        // Sehr helle Farben abdunkeln, sonst geht das weiße Logo unter.
        const hell = (basis[0] * 0.3 + basis[1] * 0.59 + basis[2] * 0.11) / 255;
        F.logo = hell > 0.52 ? mischen(basis, [0, 0, 0], (hell - 0.52) * 1.5) : basis;
        F.logoTief = mischen(F.logo, [16, 6, 30], 0.35);
        F.hell = mischen(basis, [255, 255, 255], 0.45);
        F.stufen = [mischen(F.logo, F.logoTief, 0.45), F.logo, mischen(F.logo, F.hell, 0.35), mischen(F.logo, F.hell, 0.15)].map(c => css(c));
        F.grund = mischen(F.logo, [10, 7, 16], e.hintergrund === 'verlauf' ? 0.62 : 0.86);
        F.tief = mischen(F.logo, [8, 6, 13], 0.93);
        F.bunt = [F.hell, mischen(F.logo, F.hell, 0.5), F.hell];
        F.zweit = F.logoTief;
        F.karte = mischen(F.logo, [12, 8, 18], 0.75);
        F.aufHell = mischen(F.logo, [12, 8, 18], 0.8);
        F.hinten = [css(F.logo, 0.1), css(F.hell, 0.06), css(F.logo, 0.16)];
        hintergrundBild = null;
    }
    const istDunkel = () => e.m3modus === 'dunkel' || e.m3modus === 'zeit' && (new Date().getHours() < 7 || new Date().getHours() >= 19);
    let warDunkel = true;
    /** Farbtöne wie Material You: Haupt-, Neben- und dritte Farbe in festen Helligkeiten */
    function farbenM3(basis) {
        const [, , h] = M.zuLch(basis), pal = M.PALETTE[e.m3palette] || M.PALETTE.ausdruck, d = warDunkel;
        const ton = (i, L, mal = 1) => M.lch(L, pal[i][1] * mal, h + pal[i][0] * Math.PI / 180);
        F.logo = ton(0, 0.55);
        F.logoTief = ton(0, 0.43);
        F.hell = d ? ton(0, 0.84) : ton(0, 0.46);
        F.stufen = [ton(0, 0.49), ton(1, 0.56), ton(2, 0.55), ton(0, 0.6), ton(2, 0.48)].map(c => css(c));
        F.bunt = [F.hell, d ? ton(1, 0.79) : ton(1, 0.54), d ? ton(2, 0.81) : ton(2, 0.53)];
        F.zweit = d ? ton(2, 0.45) : ton(2, 0.8);
        F.grund = d ? ton(0, 0.25, 0.45) : ton(0, 0.93, 0.3);
        F.tief = d ? ton(2, 0.14, 0.3) : ton(2, 0.965, 0.15);
        F.text = d ? [255, 255, 255] : ton(0, 0.24, 0.5);
        F.karte = d ? ton(0, 0.29, 0.4) : ton(0, 0.9, 0.35);
        F.aufHell = d ? ton(0, 0.26) : ton(0, 0.98, 0.1);
        F.hinten = [css(ton(0, d ? 0.5 : 0.8), 0.3), css(ton(1, d ? 0.46 : 0.84), 0.3), css(ton(2, d ? 0.48 : 0.82), 0.34)];
    }

    // ------------------------------------------------------------------ Bild zum Lied

    const liedbild = { neu: null, alt: null, um: -1e9, farbe: null, angemeldet: false };

    /** Kräftigste Farbe eines Bildes – für „Farben: aus dem Bild“ */
    function farbeAus(bild) {
        const c = document.createElement('canvas');
        c.width = c.height = 24;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(bild, 0, 0, 24, 24);
        const p = x.getImageData(0, 0, 24, 24).data, eimer = new Map();
        for (let i = 0; i < p.length; i += 4) {
            const r = p[i], gr = p[i + 1], b = p[i + 2], max = Math.max(r, gr, b), min = Math.min(r, gr, b), satt = max ? (max - min) / max : 0;
            const k = (r >> 5) << 6 | (gr >> 5) << 3 | b >> 5, w = satt * satt * (max / 255) + 0.02, q = eimer.get(k) || [0, 0, 0, 0];
            q[0] += w; q[1] += r * w; q[2] += gr * w; q[3] += b * w;
            eimer.set(k, q);
        }
        const [w, r, gr, b] = [...eimer.values()].sort((a, z) => z[0] - a[0])[0];
        const f = [r / w, gr / w, b / w], max = Math.max(...f, 1);
        return f.map(v => Math.round(v * Math.max(1, 150 / max)));         // sehr dunkle Bilder etwas aufhellen
    }

    /** Erst anmelden, wenn es gebraucht wird: Solange das Wallpaper das Bild zeigt, legt AstrieOS es nicht selbst darüber. */
    function bildHolen() {
        if (liedbild.angemeldet || e.bild === 'aus' && e.farben !== 'bild') return;
        liedbild.angemeldet = true;
        window.astrieWallpaper?.on('bild', async b => {
            let bild = null;
            if (b.bild) try { bild = await createImageBitmap(b.bild); } catch { /* unlesbar */ }
            liedbild.alt = liedbild.neu;
            liedbild.neu = bild && { bild, art: b.art, fertig: null };
            liedbild.um = performance.now();
            liedbild.farbe = bild ? farbeAus(bild) : null;
            if (e.farben === 'bild') farbenSetzen();
        });
    }

    /** Abdunkeln und Unschärfe einmal vorrechnen, danach kostet das Bild fast nichts. */
    function bildFertig(q) {
        const merkmal = `${B}|${H}|${e.bilddunkel}|${e.bildblur}|${F.tief}`;
        if (q.merkmal === merkmal) return q.fertig;
        q.merkmal = merkmal;
        const c = q.fertig = document.createElement('canvas'), x = c.getContext('2d');
        c.width = Math.max(1, Math.round(B * 0.75));
        c.height = Math.max(1, Math.round(H * 0.75));
        const blur = e.bildblur / 100 * c.height * 0.045, rand = blur * 2;
        const f = Math.max((c.width + rand * 2) / q.bild.width, (c.height + rand * 2) / q.bild.height), b = q.bild.width * f, h = q.bild.height * f;
        if (blur > 0.4) x.filter = `blur(${blur}px)`;
        x.drawImage(q.bild, (c.width - b) / 2, (c.height - h) / 2, b, h);
        x.filter = 'none';
        x.fillStyle = css(F.tief, e.bilddunkel / 100);
        x.fillRect(0, 0, c.width, c.height);
        return c;
    }
    function bildZeichnen(jetzt, schlag) {
        if (e.bild === 'aus') return;
        const a = klemm((jetzt - liedbild.um) / 900, 0, 1);
        const passt = q => q && (e.bild === 'beides' || q.art === 'beatmap');
        const malen = (q, deckung) => {
            if (!passt(q) || deckung <= 0) return;
            const z = 1.03 + (e.bildzoom ? schlag * 0.012 * e.puls / 100 : 0), b = B * z, h = H * z;
            g.globalAlpha = deckung;
            g.drawImage(bildFertig(q), (B - b) / 2 - maus.x * e.maus / 100 * B * 0.02, (H - h) / 2 - maus.y * e.maus / 100 * H * 0.02, b, h);
            g.globalAlpha = 1;
        };
        if (a < 1) malen(liedbild.alt, passt(liedbild.neu) ? 1 : 1 - a);
        else if (liedbild.alt) { liedbild.alt.bild.close?.(); liedbild.alt = null; }
        malen(liedbild.neu, a);
    }

    // ------------------------------------------------------------------ Musik

    const BALKEN = 200;                      // wie viele rund ums Logo
    const roh = new Float32Array(64);
    const hoehe = new Float32Array(BALKEN);
    const musik = { laut: 0, bass: 0, spitze: 0.02, zuletzt: 0, versatz: 0, versatzUhr: 0 };

    window.wallpaperRegisterAudioListener?.(w => {
        let spitze = 0, bass = 0;
        for (let i = 0; i < 64; i++) {
            roh[i] = (w[i] + w[64 + i]) / 2 * (1 + i * 0.05);     // Höhen sind in Musik viel leiser
            if (roh[i] > spitze) spitze = roh[i];
            if (i < 10) bass += roh[i] / 10;
        }
        // An die Lautstärke des Lieds anpassen
        musik.spitze = Math.max(spitze, musik.spitze * 0.996, 0.004);
        let summe = 0;
        for (let i = 0; i < 64; i++) summe += roh[i] /= musik.spitze;
        musik.laut += (Math.min(1, summe / 64 * 3.2) * (spitze > 0.002 ? 1 : 0) - musik.laut) * 0.35;
        musik.bass = bass / musik.spitze;
        musik.zuletzt = performance.now();
        if (!window.astrieWallpaper) bassTakt(musik.bass);
    });

    // ------------------------------------------------------------------ Takt und Kiai

    const takt = { spielt: false, um: -1e9, laenge: 1000, erster: false, kiai: false, nr: 0 };
    let blitzUm = -1e9, blitzSeite = 0;
    const wellen = [];

    function beat(laenge, erster, seit = 0) {
        const jetzt = performance.now();
        takt.um = jetzt - seit;
        takt.laenge = klemm(laenge || 500, 200, 2000);
        takt.erster = erster;
        takt.nr++;
        if (e.m3) formTakt(erster);
        if (e.welle && wellen.length < 5) wellen.push({ um: takt.um, stark: takt.spielt ? (erster ? 1 : 0.55) : 0.3 });
        // Höchstens 3 Blitze pro Sekunde, auch bei sehr schnellen Liedern (Schutz bei Lichtempfindlichkeit).
        if (takt.spielt && (takt.kiai || e.immer) && e.blitz > 0 && jetzt - blitzUm >= 334) {
            blitzUm = takt.um;
            blitzSeite = erster ? 2 : takt.nr & 1;          // 2 = beide Seiten
        }
    }
    window.astrieWallpaper?.on('takt', t => {
        takt.spielt = t.spielt;
        takt.kiai = t.spielt && (t.genau ? t.kiai : takt.kiai);
        if (t.spielt) beat(t.laenge, t.erster, t.seit);
    });
    window.astrieWallpaper?.on('kiai', k => { if (k.art !== 'fontaene') takt.kiai = k.an; });
    window.astrieWallpaper?.on('farben', f => { material = f.an ? f.akzent : '#8f6be0'; farbenSetzen(); });

    let bassSchnitt = 0;
    function bassTakt(bass) {                                // ohne AstrieOS (Wallpaper Engine)
        const jetzt = performance.now();
        takt.spielt = musik.laut > 0.03;
        if (bass > bassSchnitt * 1.25 + 0.04 && jetzt - takt.um > 280) beat(jetzt - takt.um, takt.nr % 4 === 3);
        bassSchnitt += (bass - bassSchnitt) * 0.1;
    }

    const lied = { titel: '', kuenstler: '', um: -1e9, ort: 0, dauer: 0, ortUm: 0, an: false };
    window.wallpaperRegisterMediaPropertiesListener?.(m => {
        if (m.title === lied.titel && m.artist === lied.kuenstler) return;
        Object.assign(lied, { titel: m.title, kuenstler: m.artist, um: performance.now() });
    });

    window.wallpaperRegisterMediaTimelineListener?.(m => { lied.ort = m.position; lied.dauer = m.duration; lied.ortUm = performance.now(); });
    window.wallpaperRegisterMediaPlaybackListener?.(m => {
        const an = m.state === 1, jetzt = performance.now();
        if (lied.an && !an) lied.ort += (jetzt - lied.ortUm) / 1000;
        lied.an = an;
        lied.ortUm = jetzt;
    });
    const fortschritt = jetzt => lied.dauer ? klemm((lied.ort + (lied.an ? (jetzt - lied.ortUm) / 1000 : 0)) / lied.dauer, 0, 1) : 0;

    // ------------------------------------------------------------------ Expressive: das Logo als Form

    const lf = { a: 'cookie9', b: 'cookie9', t: 1, tV: 0, tZ: 1, s: 1, sV: 0, sZ: 1, w: 0, liste: null, um: 0, innen: 0.9 };
    const radien = new Float32Array(M.PUNKTE).fill(1);
    function zufallsForm() {
        const l = M.AUSWAHL[e.m3formen] || M.AUSWAHL.gemischt;
        let n;
        do n = l[Math.floor(Math.random() * l.length)]; while (l.length > 1 && n === lf.b);
        return n;
    }
    function logoForm(ziel, kraft = 1) {
        if (!M.FORM[ziel] || ziel === lf.b) return;
        lf.liste = lf.t < 0.98 ? radien.slice() : null;       // mitten im Verwandeln: von der jetzigen Mischung aus weiter
        Object.assign(lf, { a: lf.b, b: ziel, t: 0, tV: 0, um: performance.now() });
        lf.sV += 1.6 * kraft;
    }
    function formTakt(erster) {
        if (e.m3form !== 'wechsel') return;
        if (!takt.spielt) { if (e.m3wechsel !== 'kiai' && performance.now() - lf.um > 5500) logoForm(zufallsForm(), 0.5); return; }
        if (e.m3wechsel === 'beat' || takt.kiai || e.m3wechsel === 'takt' && erster || e.m3wechsel === 'zeit' && performance.now() - lf.um > 7500) logoForm(zufallsForm());
    }
    function logoRechnen(dt, schlag) {
        M.federn(lf, 't', dt, e.m3feder);
        M.federn(lf, 's', dt, e.m3feder);
        // Ein Herz auf dem Kopf ist keins mehr: Es wiegt sich nur
        if (lf.b === 'herz') lf.w += (Math.round(lf.w / TAU) * TAU + Math.sin(performance.now() / 1100) * 0.16 * Math.min(1, e.m3dreh / 50) - lf.w) * (1 - Math.exp(-dt * 5));
        else lf.w += dt * e.m3dreh / 100 * (0.25 + musik.laut * 0.5 + schlag * 0.9);
        const a = lf.liste || M.FORM[lf.a], b = M.FORM[lf.b];
        let min = 9;
        for (let i = 0; i < M.PUNKTE; i++) { radien[i] = a[i] + (b[i] - a[i]) * lf.t; if (radien[i] < min) min = radien[i]; }
        lf.innen += (klemm(min, 0.62, 1) - lf.innen) * Math.min(1, dt * 8);      // so viel Platz hat der Name
    }
    /** Abstand vom Rand der Form zur Mitte, in Richtung w */
    const randBei = w => { const p = (((w - lf.w) / TAU % 1) + 1) % 1 * M.PUNKTE, i = Math.floor(p) % M.PUNKTE; return radien[i] + (radien[(i + 1) % M.PUNKTE] - radien[i]) * (p - Math.floor(p)); };
    /** Umriss des Logos: Kreis, oder mit Expressive die Form */
    function logoPfad(mx, my, r, mehr = 0) {
        g.beginPath();
        if (e.m3) M.pfad(g, radien, mx, my, r * lf.s, lf.w + mehr); else g.arc(mx, my, r, 0, TAU);
    }

    // ------------------------------------------------------------------ Dreiecke

    const neu = (unten, gross) => ({ x: Math.random(), y: unten ? 1 + Math.random() * 0.25 : Math.random() * 1.2, g: gross * (0.45 + Math.random() ** 2 * 1.1), t: Math.random() });
    let innen = [], hinten = [];
    function dreieckeSetzen() {
        const passend = (liste, n, gross) => {
            while (liste.length < n) liste.push(neu(false, gross));
            liste.length = n;
            return liste.sort((a, b) => b.g - a.g);          // große hinten
        };
        innen = passend(innen, Math.round(e.dreiecke * 0.6), 0.26);
        hinten = passend(hinten, e.hintendreiecke ? Math.round(6 + e.dreiecke * 0.28) : 0, 0.22);
    }
    function dreieckeZeichnen(liste, x, y, b, h, masse, farbe, dt, schub, linie = '') {
        const gr = e.dreieckgroesse / 100, ende = e.dreieckende / 100;
        g.lineJoin = 'round';
        for (const d of liste) {
            const s = d.g * masse * gr;
            d.y -= dt * schub * (0.35 + (d.g / 0.26) * 0.4) * masse / h * 0.16;      // große schweben schneller, das gibt Tiefe
            if (d.y * h + s < 0) Object.assign(d, neu(true, 1), { g: d.g });
            const mx = x + d.x * b, my = y + d.y * h;
            // Zum Ende hin ausblenden: oben weich verschwinden statt abgeschnitten werden, unten kurz einblenden.
            const mitte = (my + s * 0.6 - y) / h;
            const deckung = klemm(ende > 0 ? mitte / ende : 1, 0, 1) * klemm((1.12 - mitte) / 0.16, 0, 1);
            if (deckung <= 0.01) continue;
            g.globalAlpha = deckung * deckung * (3 - 2 * deckung);
            const form = e.m3 && (e.m3teile === 'formen' || e.m3teile === 'gemischt' && d.t * 13 % 1 < 0.5);
            if (form) {
                const namen = M.AUSWAHL[e.m3formen] || M.AUSWAHL.gemischt, pfad = M.PFAD[namen[Math.floor(d.t * 97 % 1 * namen.length)]];
                const gr2 = s * 0.46, w = d.t * 40 + (d.t < 0.5 ? -1 : 1) * d.y * 2.2, c = Math.cos(w) * gr2, si = Math.sin(w) * gr2, f = farbe[Math.floor(d.t * farbe.length)];
                g.setTransform(c, si, -si, c, mx, my + s * 0.55);
                if (e.dreieckart === 'umriss' || e.dreieckart === 'gemischt' && d.t * 7 % 1 < 0.5) {
                    g.strokeStyle = linie || f;
                    g.lineWidth = Math.max(1, masse * 0.007 * e.dreiecklinie / 100) / gr2;
                    g.stroke(pfad);
                } else { g.fillStyle = f; g.fill(pfad); }
                g.setTransform(1, 0, 0, 1, 0, 0);
                continue;
            }
            g.beginPath();
            g.moveTo(mx, my);
            g.lineTo(mx + s * 0.577, my + s);
            g.lineTo(mx - s * 0.577, my + s);
            g.closePath();
            const f = farbe[Math.floor(d.t * farbe.length)];
            if (e.dreieckart === 'umriss' || e.dreieckart === 'gemischt' && d.t * 7 % 1 < 0.5) {
                g.strokeStyle = linie || f;
                g.lineWidth = Math.max(1, masse * 0.007 * e.dreiecklinie / 100);
                g.stroke();
            } else {
                g.fillStyle = f;
                g.fill();
            }
        }
        g.globalAlpha = 1;
    }

    // ------------------------------------------------------------------ Zeichnen

    let B = 0, H = 0, hintergrundBild = null;
    const maus = { x: 0, y: 0, zx: 0, zy: 0 };
    addEventListener('mousemove', m => { maus.zx = m.clientX / innerWidth - 0.5; maus.zy = m.clientY / innerHeight - 0.5; });

    function groesse() {
        const f = Math.min(2, devicePixelRatio || 1), b = Math.round(innerWidth * f), h = Math.round(innerHeight * f);
        if (b === B && h === H) return;
        schriftMass = null;
        B = leinwand.width = Math.max(1, b);
        H = leinwand.height = Math.max(1, h);
        hintergrundBild = null;
    }
    /** Verlauf einmal vorzeichnen: jedes Bild neu wäre auf schwachen Rechnern das Teuerste. */
    function grund() {
        if (hintergrundBild) return hintergrundBild;
        const c = hintergrundBild = document.createElement('canvas');
        c.width = Math.max(1, B >> 1);
        c.height = Math.max(1, H >> 1);
        const x = c.getContext('2d');
        if (e.hintergrund === 'schwarz') { x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); return c; }
        const v = x.createRadialGradient(c.width / 2, c.height / 2, 0, c.width / 2, c.height / 2, Math.hypot(c.width, c.height) / 2);
        v.addColorStop(0, css(F.grund));
        v.addColorStop(1, css(F.tief));
        x.fillStyle = v;
        x.fillRect(0, 0, c.width, c.height);
        return c;
    }

    function balkenZeichnen(mx, my, r, dt, jetzt) {
        if (e.balkenart === 'aus') return;
        if (e.m3 && e.m3balken !== 'normal') { balkenM3(mx, my, r, dt, jetzt); return; }
        // Balken wandern langsam ums Logo, so schlägt der Bass nicht immer an derselben Stelle aus.
        musik.versatzUhr += dt;
        while (musik.versatzUhr > 0.05) { musik.versatzUhr -= 0.05; musik.versatz = (musik.versatz + 1) % BALKEN; }
        const still = jetzt - musik.zuletzt > 400 || !takt.spielt;
        const kiai = takt.kiai ? 1.25 : 1, abfall = Math.exp(-dt * 5.5);
        for (let i = 0; i < BALKEN; i++) {
            const q = (i + musik.versatz) % BALKEN;
            const ziel = still || q >= 64 * 1.6 ? 0 : roh[Math.floor(q / 1.6)] * kiai;
            hoehe[i] = Math.max(ziel, hoehe[i] * abfall);
        }
        const runden = e.balkenart === 'dicht' ? 5 : 2, lang = r * 1.05 * e.balken / 100, halb = r * TAU / BALKEN * 0.36;
        g.fillStyle = css(F.hell, e.balkenart === 'dicht' ? 0.22 : 0.6);
        // Viele einzelne Rechtecke: Die Grafikkarte fasst sie zusammen. Eine große Form aus 1000 Balken müsste die CPU rastern.
        for (let k = 0; k < runden; k++) for (let i = 0; i < BALKEN; i++) {
            const l = hoehe[i] * lang;
            if (l < 1.5) continue;
            const w = (i / BALKEN + k / runden) * TAU, c = Math.cos(w), s = Math.sin(w);
            g.setTransform(c, s, -s, c, mx, my);
            g.fillRect(r * (e.m3 ? randBei(w) * 0.96 : 0.96), -halb, l, halb * 2);
        }
        g.setTransform(1, 0, 0, 1, 0, 0);
    }

    const STAEBE = 72, hoeheM3 = new Float32Array(STAEBE / 2);
    /** Expressive-Balken: wenige dicke, rund und links wie rechts gleich. Sie schmiegen sich an die Form. */
    function balkenM3(mx, my, r, dt, jetzt) {
        const still = jetzt - musik.zuletzt > 400 || !takt.spielt, auf = 1 - Math.exp(-dt * 26), ab = 1 - Math.exp(-dt * 6);
        for (let i = 0; i < STAEBE / 2; i++) {
            const b = i * 1.6, j = Math.floor(b), ziel = still ? 0 : Math.max(roh[j], roh[j + 1]) * (takt.kiai ? 1.2 : 1);
            hoeheM3[i] += (ziel - hoeheM3[i]) * (ziel > hoeheM3[i] ? auf : ab);
        }
        const weg = (e.m3schatten ? 1.24 : 1.1) * lf.s, dick = r * 0.052;
        if (e.m3balken === 'welle') {
            // Welliger Ring wie die Fortschrittsanzeige: bunt bis zur Stelle im Lied, danach leise und glatt
            const bis = lied.dauer ? fortschritt(jetzt) : 1, R = r * (e.m3schatten ? 1.42 : 1.3), hub = r * (0.02 + musik.laut * 0.09) * e.balken / 100 * (still ? 0.35 : 1), n = 18;
            const stueck = (von, nach, wellig) => {
                g.beginPath();
                for (let k = 0, zahl = Math.max(2, Math.ceil((nach - von) * 260)); k <= zahl; k++) {
                    const w = (von + (nach - von) * k / zahl) * TAU - TAU / 4, ra = R + (wellig ? Math.sin(w * n - jetzt / 320) * hub : 0);
                    g.lineTo(mx + Math.cos(w) * ra, my + Math.sin(w) * ra);
                }
                g.stroke();
            };
            g.lineCap = g.lineJoin = 'round';
            g.lineWidth = dick;
            if (bis < 0.985) { g.strokeStyle = css(F.hell, 0.25); stueck(bis + 0.015, 0.985, false); }
            if (bis > 0.004) { g.strokeStyle = css(F.hell); stueck(0, bis, true); }
            return;
        }
        const lang = r * 0.75 * e.balken / 100;
        g.lineCap = 'round';
        g.lineWidth = dick;
        for (let f = 0; f < 3; f++) {
            g[e.m3balken === 'punkte' ? 'fillStyle' : 'strokeStyle'] = css(F.bunt[f]);
            g.beginPath();
            for (let i = 0; i < STAEBE / 2; i++) {
                if (Math.floor(i / 4) % 3 !== f) continue;
                const l = hoeheM3[i] * lang;
                for (const seite of [1, -1]) {
                    const w = TAU / 4 + seite * (i + 0.5) / STAEBE * TAU, c = Math.cos(w), s = Math.sin(w), a = r * (randBei(w) * weg + 0.04);
                    if (e.m3balken === 'punkte') {
                        const d = a + l * 0.7, p = dick * (0.35 + hoeheM3[i] * 0.75);
                        g.moveTo(mx + c * d + p, my + s * d);
                        g.arc(mx + c * d, my + s * d, p, 0, TAU);
                    } else { g.moveTo(mx + c * a, my + s * a); g.lineTo(mx + c * (a + l + 0.1), my + s * (a + l + 0.1)); }
                }
            }
            if (e.m3balken === 'punkte') g.fill(); else g.stroke();
        }
    }

    function astrieA(mx, my, r) {
        g.strokeStyle = '#fff';
        g.lineCap = g.lineJoin = 'round';
        g.lineWidth = r * 0.17;
        g.beginPath();
        g.moveTo(mx - r * 0.34, my + r * 0.46);
        g.lineTo(mx, my - r * 0.4);
        g.lineTo(mx + r * 0.34, my + r * 0.46);
        g.moveTo(mx - r * 0.19, my + r * 0.17);
        g.lineTo(mx + r * 0.19, my + r * 0.17);
        g.stroke();
        g.lineWidth = r * 0.035;
        g.beginPath();
        g.ellipse(mx - r * 0.02, my - r * 0.3, r * 0.5, r * 0.22, -0.44, 0, TAU);
        g.stroke();
    }

    // ------------------------------------------------------------------ Eigener Name

    const SCHRIFT = {
        modern: 'system-ui, "Segoe UI", Roboto, sans-serif', rund: '"Arial Rounded MT Bold", "Nunito", "Quicksand", "Varela Round", ui-rounded, system-ui, sans-serif',
        klassisch: 'Georgia, "Times New Roman", serif', technik: 'ui-monospace, "Cascadia Code", Consolas, "DejaVu Sans Mono", monospace', locker: '"Comic Sans MS", "Comic Neue", cursive'
    };
    /** Mitgelieferte Schriften (schrift/OFL.txt): Datei und erlaubte Dicken */
    const DATEI = {
        flexrund: ['GoogleSansFlex-Rund', 300, 900], flexbreit: ['GoogleSansFlex-Breit', 300, 900], flexschmal: ['GoogleSansFlex-Schmal', 300, 900], unbounded: ['Unbounded', 200, 900],
        fredoka: ['Fredoka', 300, 700], bungee: ['Bungee'], pacifico: ['Pacifico'], monocraft: ['Monocraft'], jetbrains: ['JetBrainsMono-ExtraBold']
    };
    const geladen = new Map();                       // Adresse → Name der Schrift, sobald sie da ist
    /** Holt nur die gewählte Schrift. Bis sie da ist (oder wenn sie kaputt ist), gilt „Modern“. */
    async function schriftLaden() {
        const d = DATEI[e.schrift], adresse = d ? `schrift/${d[0]}.woff2` : e.schrift === 'datei' ? e.schriftdatei : '';
        if (!adresse || geladen.has(adresse)) return;
        const name = `Puls${geladen.size}`;
        geladen.set(adresse, '');
        try {
            let quelle;
            try { const a = await fetch(d ? adresse : `file:///${adresse}`); if (!a.ok) throw new Error(); quelle = await a.arrayBuffer(); }
            catch { quelle = `url("${d ? adresse : `file:///${adresse}`}")`; }        // Wallpaper Engine: dort darf fetch keine Dateien lesen
            const art = new FontFace(name, quelle, d?.[1] ? { weight: `${d[1]} ${d[2]}` } : {});
            await art.load();
            document.fonts.add(art);
            geladen.set(adresse, name);
            schriftMass = null;
        } catch (fehler) { console.warn('Schrift:', adresse, fehler); }
    }
    function schriftFamilie() {
        if (e.schrift === 'geraet') { const n = String(e.schriftgeraet).replace(/["\\;{}]/g, '').trim(); return n ? `"${n}", ${SCHRIFT.modern}` : SCHRIFT.modern; }
        const d = DATEI[e.schrift], name = geladen.get(d ? `schrift/${d[0]}.woff2` : e.schrift === 'datei' ? e.schriftdatei : '');
        return name ? `${name}, ${SCHRIFT.modern}` : SCHRIFT[e.schrift] || SCHRIFT.modern;
    }
    const schriftart = (px, dicke = e.schriftdicke) => `${dicke} ${px}px ${schriftFamilie()}`;
    const titelart = (px, dicke) => e.titelschrift ? schriftart(px, Math.min(dicke, 700)) : `${dicke} ${px}px system-ui, sans-serif`;
    /** Höchstens vier Wörter, jedes höchstens 16 Zeichen */
    const woerter = () => {
        const w = String(e.name).trim().split(/\s+/).filter(Boolean).slice(0, 4).map(x => [...x].slice(0, 16).join(''));
        return e.namegross ? w.map(x => x.toLocaleUpperCase()) : w;
    };
    const abstand = px => { if ('letterSpacing' in g) g.letterSpacing = `${px * e.nameabstand / 100}px`; };

    /** Wörter so auf Zeilen verteilen, dass sie am größten in den Kreis passen. Maße gelten für Schriftgröße 100. */
    let schriftMass = null;
    function nameMessen() {
        const w = woerter();
        g.font = schriftart(100);
        abstand(100);
        const breite = t => g.measureText(t).width, luecke = breite(' ') || 28;
        const kandidaten = [];
        const teilen = (rest, zeilen) => { if (!rest.length) { kandidaten.push(zeilen); return; } for (let n = 1; n <= rest.length; n++) teilen(rest.slice(n), [...zeilen, rest.slice(0, n)]); };
        if (e.namezeilen === 'eine') kandidaten.push([w]);
        else if (e.namezeilen === 'wort') kandidaten.push(w.map(x => [x]));
        else teilen(w, []);
        let best = null;
        for (const zeilen of kandidaten) {
            const b = zeilen.map(z => z.reduce((s, x) => s + breite(x), 0) + luecke * (z.length - 1)), zh = 92, h = zeilen.length * zh;
            // Jede Ecke jeder Zeile muss im Kreis liegen (Radius 1 → Maß in Schrift-Einheiten)
            let r = 1;
            b.forEach((x, i) => { const oben = Math.abs(-h / 2 + i * zh), unten = Math.abs(-h / 2 + (i + 1) * zh); r = Math.max(r, Math.hypot(x / 2, Math.max(oben, unten) - 14)); });
            if (!best || r < best.r) best = { r, zeilen: zeilen.map((z, i) => ({ w: z.map(t => ({ t, b: breite(t) })), b: b[i] })), luecke, zh };
        }
        abstand(0);
        return schriftMass = best || { r: 1, zeilen: [], luecke: 0, zh: 92 };
    }

    function nameZeichnen(mx, my, r, schlag, blitz) {
        const farbe = e.namefarbe === 'hell' ? css(F.hell) : e.namefarbe === 'eigen' ? css(weRgb(e.namefarbe2)) : '#fff';
        g.save();
        g.translate(mx, my);
        g.rotate(e.namedreh * Math.PI / 180);
        g.textBaseline = 'middle';
        g.lineJoin = 'round';
        const stift = (t, x, y, px) => {
            if (e.nameeffekt === 'umriss') {
                g.lineWidth = px * 0.06;
                g.strokeStyle = farbe;
                g.strokeText(t, x, y);
                return;
            }
            if (e.nameeffekt === 'schatten') { g.fillStyle = css(F.logoTief, 0.75); g.fillText(t, x + px * 0.045, y + px * 0.06); }
            if (e.nameeffekt === 'leuchten') { g.lineWidth = px * (0.1 + schlag * 0.12); g.strokeStyle = css(F.hell, 0.35 + blitz * 0.5); g.strokeText(t, x, y); }
            g.fillStyle = farbe;
            g.fillText(t, x, y);
        };
        if (e.namezeilen === 'kreis') {
            // Einmal am Rand entlang, oben in der Mitte beginnend
            const text = woerter().join(' '), zeichen = [...text];
            let px = r * 0.3 * e.namegroesse / 100;
            g.font = schriftart(px);
            const weit = () => zeichen.map(z => g.measureText(z).width + px * e.nameabstand / 100);
            let b = weit(), radius = r * 0.7, summe = b.reduce((s, x) => s + x, 0);
            if (summe > radius * TAU * 0.92) { px *= radius * TAU * 0.92 / summe; g.font = schriftart(px); b = weit(); summe = b.reduce((s, x) => s + x, 0); }
            g.textAlign = 'center';
            let w = -summe / radius / 2;
            zeichen.forEach((z, i) => {
                w += b[i] / radius / 2;
                g.save();
                g.rotate(w);
                stift(z, 0, -radius * (1 + (e.nametakt ? schlag * 0.03 : 0)), px);
                g.restore();
                w += b[i] / radius / 2;
            });
        } else {
            const m = schriftMass || nameMessen(), px = r * 0.86 / m.r * 100 * Math.min(1.6, e.namegroesse / 100), k = px / 100;
            // Expressive: Im Takt wird die Schrift dicker (geht mit Schriften, die jede Dicke können)
            const dicker = e.m3 && DATEI[e.schrift]?.[1] ? Math.round(schlag * e.m3dicke / 100 * 14) * 25 : 0;
            g.font = schriftart(px, dicker ? klemm(e.schriftdicke - 150 + dicker, 300, 900) : e.m3 && e.m3dicke && DATEI[e.schrift]?.[1] ? Math.max(300, e.schriftdicke - 150) : e.schriftdicke);
            abstand(px);
            g.textAlign = 'center';
            let nr = 0;
            m.zeilen.forEach((z, i) => {
                let x = -z.b * k / 2;
                const y = (i - (m.zeilen.length - 1) / 2) * m.zh * k;
                for (const wort of z.w) {
                    // Die Wörter hüpfen der Reihe nach, bei jedem Beat ein anderes
                    const dran = e.nametakt && takt.nr % Math.max(1, m.zeilen.reduce((s, q) => s + q.w.length, 0)) === nr++;
                    stift(wort.t, x + wort.b * k / 2, y - (dran ? schlag * px * 0.16 : 0), px);
                    x += (wort.b + m.luecke) * k;
                }
            });
            abstand(0);
        }
        g.restore();
    }

    function seitenBlitz(staerke) {
        const breite = B * 0.26;
        for (const seite of [0, 1]) {
            if (blitzSeite !== 2 && blitzSeite !== seite) continue;
            const x = seite ? B : 0, v = g.createLinearGradient(x, 0, seite ? B - breite : breite, 0);
            v.addColorStop(0, css(mischen(F.hell, [255, 255, 255], 0.5), staerke));
            v.addColorStop(1, css(F.hell, 0));
            g.fillStyle = v;
            g.fillRect(seite ? B - breite : 0, 0, breite, H);
        }
    }

    const kuerzen = (t, b) => { if (g.measureText(t).width <= b) return t; let n = t.length; while (n > 1 && g.measureText(`${t.slice(0, n)}…`).width > b) n--; return `${t.slice(0, n)}…`; };
    let wellig = 0, hoch = 0;
    /** Expressive-Karte mit Titel und welligem Fortschritt */
    function karteZeichnen(jetzt, k, dt) {
        const h = k * 0.1, b = Math.min(B * 0.8, k * 0.58), auf = 1 - (1 - klemm((jetzt - lied.um) / 500, 0, 1)) ** 3;
        const x = (B - b) / 2, y = H - k * 0.135 - h + (1 - auf) * h, kx = x + h * 0.55, ky = y + h / 2, q = h * 0.11;
        g.globalAlpha = auf;
        g.fillStyle = css(F.karte);
        g.beginPath();
        g.roundRect(x, y, b, h, h * 0.36);
        g.fill();
        g.fillStyle = css(F.hell);
        g.beginPath();
        M.pfad(g, M.FORM.cookie9, kx, ky, h * 0.3 * (1 + musik.laut * 0.2), jetzt / 1600);
        g.fill();
        g.fillStyle = css(F.aufHell);
        g.beginPath();
        if (lied.an) { g.rect(kx - q, ky - q, q * 0.7, q * 2); g.rect(kx + q * 0.3, ky - q, q * 0.7, q * 2); } else { g.moveTo(kx - q * 0.7, ky - q); g.lineTo(kx + q, ky); g.lineTo(kx - q * 0.7, ky + q); }
        g.fill();
        const tx = x + h * 1.05, tb = b - h * 1.4;
        g.textAlign = 'left';
        g.textBaseline = 'alphabetic';
        g.font = titelart(h * 0.235, 700);
        g.fillStyle = css(F.text);
        const titel = kuerzen(lied.titel, tb), breite = g.measureText(titel).width;
        g.fillText(titel, tx, y + h * 0.4);
        g.font = titelart(h * 0.17, 500);
        g.fillStyle = css(F.text, 0.65);
        if (lied.kuenstler && tb - breite > h * 0.8) g.fillText(kuerzen(lied.kuenstler, tb - breite - h * 0.15), tx + breite + h * 0.14, y + h * 0.4);
        const ly = y + h * 0.7, ende = tx + tb * fortschritt(jetzt);
        wellig += ((lied.an ? 1 : 0) - wellig) * Math.min(1, dt * 5);      // wird beim Anhalten glatt
        g.lineCap = 'round';
        g.lineWidth = h * 0.055;
        g.strokeStyle = css(F.text, 0.22);
        if (ende + h * 0.12 < tx + tb) { g.beginPath(); g.moveTo(ende + h * 0.12, ly); g.lineTo(tx + tb, ly); g.stroke(); }
        g.strokeStyle = css(F.hell);
        g.beginPath();
        const hub = h * 0.05 * wellig * (1 + musik.laut), lang = h * 0.36;
        for (let p = tx; p <= ende; p += 3) g.lineTo(p, ly + Math.sin((p - tx) / lang * TAU - jetzt / 260) * hub);
        g.stroke();
        g.globalAlpha = 1;
    }

    let zuletzt = 0;
    function bild(jetzt) {
        requestAnimationFrame(bild);
        const dt = klemm((jetzt - (zuletzt || jetzt)) / 1000, 0, 0.1);
        zuletzt = jetzt;
        jetzt = performance.now();
        groesse();
        // Ohne Musik atmet das Logo ruhig weiter.
        if (!takt.spielt && jetzt - takt.um > 2000) beat(2000, false);
        if (!takt.spielt) musik.laut *= Math.exp(-dt * 2);

        const weich = 1 - Math.exp(-dt * 5);
        maus.x += (maus.zx - maus.x) * weich;
        maus.y += (maus.zy - maus.y) * weich;
        const seit = (jetzt - takt.um) / 1000, klein = Math.min(B, H * 1.1);
        // Schnell hoch, weich zurück. Schnelle Lieder klingen schneller ab.
        const schlag = Math.min(1, seit / 0.03) * Math.exp(-seit * (takt.laenge < 400 ? 8 : 5.5)) * (takt.erster ? 1 : 0.65) * (takt.kiai ? 1.5 : 1) * (takt.spielt ? 1 : 0.35);
        // Mit Musik-Karte rückt das Logo etwas hoch und wird kleiner, damit sich beide nicht überdecken
        const karte = e.m3 && e.m3karte && e.titel && lied.titel && B > H * 0.8;
        hoch += ((karte ? 1 : 0) - hoch) * weich;
        const r = klein * 0.2 * (1 - hoch * 0.1) * e.groesse / 100 * (1 + (schlag * 0.07 + musik.laut * 0.05) * e.puls / 100);
        const mx = B / 2 - maus.x * e.maus / 100 * B * 0.03, my = H * (0.5 - hoch * 0.085) - maus.y * e.maus / 100 * H * 0.03;
        if (e.m3) logoRechnen(dt, schlag);
        if (e.m3 && e.m3modus === 'zeit' && istDunkel() !== warDunkel) farbenSetzen();
        const schub = e.tempo / 100 * (1 + musik.laut * 4 + schlag * 3 + (takt.kiai ? 1.5 : 0));

        g.drawImage(grund(), 0, 0, B, H);
        bildZeichnen(jetzt, schlag);
        if (hinten.length) dreieckeZeichnen(hinten, -maus.x * e.maus / 100 * B * 0.015, 0, B, H, klein, F.hinten, dt, schub * 0.7, css(F.hell, 0.28));

        const blitzAlter = (jetzt - blitzUm) / 1000, blitz = blitzAlter < 0.6 ? Math.exp(-blitzAlter * 8) * e.blitz / 100 : 0;
        if (blitz > 0.01 && e.seiten) seitenBlitz(blitz * 0.55);

        if (e.m3 && e.m3schatten) {                   // zweite Form dahinter, dreht sich gegen die erste
            g.fillStyle = css(F.zweit);
            logoPfad(mx, my, r * 1.14, -2 * lf.w);
            g.fill();
        }
        balkenZeichnen(mx, my, r, dt, jetzt);

        for (let i = wellen.length - 1; i >= 0; i--) {
            const w = wellen[i], a = (jetzt - w.um) / 900;
            if (a >= 1) { wellen.splice(i, 1); continue; }
            g.strokeStyle = css(F.hell, (1 - a) ** 2 * 0.5 * w.stark);
            g.lineWidth = Math.max(1, r * 0.05 * (1 - a));
            logoPfad(mx, my, r * (1 + a * 0.55));
            g.stroke();
        }

        // Logo: Scheibe, Dreiecke darin, Blitz, weißer Rand
        g.save();
        logoPfad(mx, my, r);
        g.fillStyle = css(F.logoTief);
        g.fill();
        g.clip();
        const R = e.m3 ? r * 1.25 : r;               // Zacken ragen über den Kreis hinaus
        dreieckeZeichnen(innen, mx - R, my - R, R * 2, R * 2, R * 2, F.stufen, dt, schub);
        if (blitz > 0.01) { g.fillStyle = `rgba(255,255,255,${Math.min(0.85, blitz)})`; g.fillRect(mx - R, my - R, R * 2, R * 2); }
        g.restore();
        if (!e.m3 || e.m3rand !== 'keiner') {
            g.strokeStyle = e.m3 && e.m3rand === 'ton' ? css(F.hell) : '#fff';
            g.lineWidth = r * (e.m3 ? 0.06 : 0.085);
            g.lineJoin = 'round';
            logoPfad(mx, my, r);
            g.stroke();
        }
        const platz = e.m3 ? r * lf.s * Math.min(1, lf.innen * 1.06) : r;
        if (e.inhalt === 'a') astrieA(mx, my, platz);
        else if (e.inhalt === 'name') nameZeichnen(mx, my, platz, schlag, blitz);

        // Am Handy steht das Lied schon auf der Startseite, dort wäre der Titel hinter den Symbolen.
        if (karte) karteZeichnen(jetzt, klein, dt);
        else if (e.titel && lied.titel && B > H * 0.8) {
            const a = klemm((jetzt - lied.um) / 600, 0, 1), gr = Math.max(13, klein * 0.026);
            g.textAlign = 'center';
            g.textBaseline = 'alphabetic';
            g.fillStyle = css(F.text, 0.92 * a);
            g.font = titelart(gr, 700);
            const y = Math.min(H - gr * 5.5, my + r * 2.05);
            g.fillText(lied.titel, B / 2, y, B * 0.8);
            g.fillStyle = css(F.text, 0.62 * a);
            g.font = titelart(gr * 0.78, 400);
            if (lied.kuenstler) g.fillText(lied.kuenstler, B / 2, y + gr * 1.25, B * 0.8);
        }
    }
    bildHolen();
    farbenSetzen();
    dreieckeSetzen();
    requestAnimationFrame(bild);
})();
