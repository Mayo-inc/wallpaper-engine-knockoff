/* Puls-Visualizer – Wallpaper für AstrieOS, angelehnt an den Startbildschirm von osu!lazer (eigener Code, eigenes Logo).
 *
 *   - Dreiecke schweben im Logo nach oben, bei lauter Musik schneller
 *   - Das Logo pulsiert auf jedem Beat (window.astrieWallpaper, genau mit osu!-Beatmap, sonst aus dem Bass)
 *   - Balken rund ums Logo folgen der Musik
 *   - Hintergrund: das Bild der laufenden osu!-Beatmap (oder das Cover), abgedunkelt und auf Wunsch unscharf
 *   - Auf dem Logo: das Astrie-A oder ein eigener Name mit bis zu vier Wörtern
 *   - Auf Wunsch im Stil von Material 3 Expressive (Regler „m3…“, Formen und Farben aus material.js)
 *   - Ausblenden als Verlauf, Pixel, Raster, Punkte … und Logo und Hintergrund einfarbig oder als Farbverlauf (effekte.js)
 *   - Schriften: mitgelieferte (schrift/), eine auf dem Gerät installierte oder eine eigene Datei
 *   - Kiai: auf jedem Beat ein kurzer weißer Blitz im Logo und an den Seiten, höchstens 3 pro Sekunde
 *
 * Läuft auch in Wallpaper Engine, dann ohne Kiai und mit einem aus dem Bass erkannten Takt. */
(() => {
    'use strict';
    const leinwand = document.getElementById('bild');
    const haupt = leinwand.getContext('2d', { alpha: false });
    let g = haupt;                           // worauf gerade gezeichnet wird, siehe ebene()
    const TAU = Math.PI * 2;
    const klemm = (w, a, b) => Math.max(a, Math.min(b, w));
    const M = window.Material, E = window.Effekte;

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
        logoart: 'passend', logofarben: 'passend', logofarbe1: '0.95 0.35 0.6', logofarbe2: '0.45 0.25 0.9', logodrei: false, logofarbe3: '0.15 0.6 0.95', logowinkel: 0, logodrehen: 0, logokontrast: 50, balkenfarbe: 'passend',
        fadeart: 'einzeln', faderichtung: 'oben', fadelaenge: 65, fadezelle: 14, fademusik: 40, fadeflimmern: false, fadelogo: true, fadefuellung: false, fadehinten: true, fadebalken: false, pixeldreiecke: false,
        dreieckmuster: 'schweben', dreieckfarbe: 'farbe', dreieckfarbe2: '1 0.8 0.3', dreieckdeckung: 100, dreieckstreu: 50, dreieckecken: 0, dreieckspitze: 'oben', dreieckrichtung: 'hoch', dreieckdreh: 0, dreiecktakt: 0,
        hintenfuellung: 'aus', hintenfuellart: 'linear', hintenfarben: 'ozean', hintenfarbe1: '0.15 0.3 0.8', hintenfarbe2: '0.6 0.2 0.7', hintenwinkel: 0, hintendrehen: 0, hintendunkel: 35, hintenstaerke: 100,
        hintendichte: 100, hintenwie: 'gleich', hintenmuster: 'schweben', hintenfarbe: 'farbe', hintenfarbe3: '1 0.8 0.3', hintenart: 'solid', hintenlinie: 100, hintendeckung: 100, hintengroesse: 100, hintenstreu: 50,
        hintenecken: 0, hintenspitze: 'oben', hintenrichtung: 'hoch', hintentempo: 100, hintendreh: 0, hintentakt: 0, fadehintenfuellung: false,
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
    const css = (c, a = c[3] ?? 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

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
        F.stufen = [mischen(F.logo, F.logoTief, 0.45), F.logo, mischen(F.logo, F.hell, 0.35), mischen(F.logo, F.hell, 0.15)];
        F.grund = mischen(F.logo, [10, 7, 16], e.hintergrund === 'verlauf' ? 0.62 : 0.86);
        F.tief = mischen(F.logo, [8, 6, 13], 0.93);
        F.bunt = [F.hell, mischen(F.logo, F.hell, 0.5), F.hell];
        F.zweit = F.logoTief;
        F.karte = mischen(F.logo, [12, 8, 18], 0.75);
        F.aufHell = mischen(F.logo, [12, 8, 18], 0.8);
        F.hinten = [[...F.logo, 0.1], [...F.hell, 0.06], [...F.logo, 0.16]];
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
        F.stufen = [ton(0, 0.49), ton(1, 0.56), ton(2, 0.55), ton(0, 0.6), ton(2, 0.48)];
        F.bunt = [F.hell, d ? ton(1, 0.79) : ton(1, 0.54), d ? ton(2, 0.81) : ton(2, 0.53)];
        F.zweit = d ? ton(2, 0.45) : ton(2, 0.8);
        F.grund = d ? ton(0, 0.25, 0.45) : ton(0, 0.93, 0.3);
        F.tief = d ? ton(2, 0.14, 0.3) : ton(2, 0.965, 0.15);
        F.text = d ? [255, 255, 255] : ton(0, 0.24, 0.5);
        F.karte = d ? ton(0, 0.29, 0.4) : ton(0, 0.9, 0.35);
        F.aufHell = d ? ton(0, 0.26) : ton(0, 0.98, 0.1);
        F.hinten = [[...ton(0, d ? 0.5 : 0.8), 0.3], [...ton(1, d ? 0.46 : 0.84), 0.3], [...ton(2, d ? 0.48 : 0.82), 0.34]];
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
        hinten = passend(hinten, e.hintendreiecke ? Math.min(170, Math.round((6 + e.dreiecke * 0.28) * e.hintendichte / 100)) : 0, 0.22);
    }
    /** Dreiecke im Logo und im Hintergrund haben dieselben Regler. Der Hintergrund kann die vom Logo mitbenutzen. */
    const imLogo = () => ({ muster: e.dreieckmuster, farbe: e.dreieckfarbe, eigen: e.dreieckfarbe2, art: e.dreieckart, linie: e.dreiecklinie, deckung: e.dreieckdeckung / 100, groesse: e.dreieckgroesse / 100, streu: e.dreieckstreu / 50,
        ecken: e.dreieckecken, spitze: e.dreieckspitze, richtung: e.dreieckrichtung, tempo: e.tempo / 100, dreh: e.dreieckdreh / 100, takt: e.dreiecktakt / 100 });
    const imHintergrund = () => e.hintenwie === 'gleich' ? imLogo() : { muster: e.hintenmuster, farbe: e.hintenfarbe, eigen: e.hintenfarbe3, art: e.hintenart, linie: e.hintenlinie, deckung: e.hintendeckung / 100, groesse: e.hintengroesse / 100, streu: e.hintenstreu / 50,
        ecken: e.hintenecken, spitze: e.hintenspitze, richtung: e.hintenrichtung, tempo: e.hintentempo / 100, dreh: e.hintendreh / 100, takt: e.hintentakt / 100 };

    // Dreieck mit Höhe 1 um seinen Schwerpunkt, fertig als Pfad
    const DX = 0.577, OBEN = -2 / 3, UNTEN = 1 / 3, dreieckPfade = new Map();
    function dreieckPfad(ecken) {
        let p = dreieckPfade.get(ecken);
        if (p) return p;
        dreieckPfade.set(ecken, p = new Path2D());
        const q = ecken / 100 * 0.3;
        p.moveTo(DX / 2, (OBEN + UNTEN) / 2);
        for (const [x, y, nx, ny] of [[DX, UNTEN, -DX, UNTEN], [-DX, UNTEN, 0, OBEN], [0, OBEN, DX, UNTEN]]) if (q) p.arcTo(x, y, nx, ny, q); else p.lineTo(x, y);
        p.closePath();
        return p;
    }
    const vieleck = (...p) => { const v = new Path2D(); p.forEach(([x, y], i) => i ? v.lineTo(x, y) : v.moveTo(x, y)); v.closePath(); return v; };
    const FACETTE = [vieleck([0, OBEN], [0, 0], [-DX, UNTEN]), vieleck([0, OBEN], [DX, UNTEN], [0, 0])];
    const STREIFEN = (() => {
        const v = new Path2D();
        for (let i = 0; i < 5; i++) {
            const a = i / 5 + 0.02, b = a + 0.12;
            v.moveTo(-DX * a, OBEN + a); v.lineTo(DX * a, OBEN + a); v.lineTo(DX * b, OBEN + b); v.lineTo(-DX * b, OBEN + b); v.closePath();
        }
        return v;
    })();
    /** Zeichnet eine Form im gewählten Stil. Die Leinwand ist schon so verschoben, dass die Form Höhe 1 (k = Bildpunkte) hat. */
    function formMalen(pfad, istDreieck, art, f, deckung, strich, k, linie) {
        const farbe = css(f);
        g.globalAlpha = deckung;
        const rand = (breite = 1, c = farbe) => { g.strokeStyle = c; g.lineWidth = strich * breite / k; g.stroke(pfad); };
        if (art === 'umriss') { rand(1, linie ? css(linie) : farbe); return; }
        if (art === 'doppelt') {
            rand();
            g.scale(0.52, 0.52);
            rand(1.9);
            return;
        }
        if (art === 'streifen' && istDreieck) { g.fillStyle = farbe; g.fill(STREIFEN); return; }
        if (art === 'verlauf') {
            const v = g.createLinearGradient(0, istDreieck ? OBEN : -1, 0, istDreieck ? UNTEN : 1);
            v.addColorStop(0, farbe);
            v.addColorStop(1, css(f, 0));
            g.fillStyle = v;
            g.fill(pfad);
            return;
        }
        if (art === 'leuchten') { g.globalAlpha = deckung * 0.16; rand(9); g.globalAlpha = deckung * 0.28; rand(4); g.globalAlpha = deckung; }
        if (art === 'glas') g.globalAlpha = deckung * 0.55;
        g.fillStyle = farbe;
        g.fill(pfad);
        if (art === 'glas') { g.globalAlpha = deckung; rand(1, css(mischen(f, [255, 255, 255], 0.35), f[3] ?? 1)); }
        if (art === 'facetten' && istDreieck) {
            const a = f[3] ?? 1;
            g.fillStyle = `rgba(255,255,255,${0.24 * a})`; g.fill(FACETTE[0]);
            g.fillStyle = `rgba(0,0,0,${0.24 * a})`; g.fill(FACETTE[1]);
        }
    }

    let formUhr = 0;
    /** farbe(d, x, y): Farbe an dieser Stelle, x und y von der Mitte aus in Radien (radius). schub: Tempo durch die Musik */
    function dreieckeZeichnen(liste, x, y, b, h, masse, o, { farbe, radius, linie }, dt, schub, ende = e.dreieckende / 100) {
        g.lineJoin = 'round';
        const strich = Math.max(1, masse * 0.007 * o.linie / 100), glatt = dreieckPfad(o.art === 'facetten' ? 0 : o.ecken), mx = x + b / 2, my = y + h / 2;
        const stil = t => o.art === 'gemischt' ? t * 7 % 1 < 0.5 ? 'umriss' : 'solid' : o.art === 'bunt' ? ['solid', 'umriss', 'verlauf', 'facetten', 'streifen', 'doppelt'][Math.floor(t * 71 % 1 * 6)] : o.art;
        if (o.muster === 'mosaik') { mosaik(x, y, b, h, masse, o, farbe, radius, strich, glatt, stil, ende); return; }
        const quer = o.richtung === 'links' || o.richtung === 'rechts', aussen = o.richtung === 'aussen', weit = aussen ? Math.hypot(b, h) / 2 : quer ? b : h;
        const richtung = { hoch: 0, runter: TAU / 2, links: -TAU / 4, rechts: TAU / 4 }[o.richtung] || 0;
        for (const d of liste) {
            const mittel = liste === hinten ? 0.176 : 0.208;                          // mittlere Größe, siehe neu()
            const s0 = Math.max(mittel * 0.2, mittel + (d.g - mittel) * o.streu) * masse * o.groesse;
            d.y -= dt * schub * o.tempo * (0.35 + (d.g / 0.26) * 0.4) * masse / weit * 0.16;      // große schweben schneller, das gibt Tiefe
            if (d.y * weit + s0 < 0) Object.assign(d, neu(true, 1), { g: d.g });
            const lang = d.y * weit + s0 * 2 / 3;                                     // Weg bis zum Ziel
            // Zum Ende hin ausblenden: weich verschwinden statt abgeschnitten werden, am Anfang kurz einblenden.
            const mitte = (lang - s0 * 0.067) / weit, deckung = klemm(ende > 0 ? mitte / ende : 1, 0, 1) * klemm((1.12 - mitte) / 0.16, 0, 1);
            if (deckung <= 0.01) continue;
            let cx, cy, w = richtung;
            if (aussen) { w = d.x * TAU; const a = weit - lang; cx = mx + Math.sin(w) * a; cy = my - Math.cos(w) * a; }
            else if (quer) { cx = o.richtung === 'links' ? x + lang : x + b - lang; cy = y + d.x * h; }
            else { cx = x + d.x * b; cy = o.richtung === 'runter' ? y + h - lang : y + lang; }
            const s = s0 * (1 + fade.schlag * 0.4 * o.takt) * (aussen ? klemm(1.15 - lang / weit, 0.15, 1) : 1);
            const winkel = (o.spitze === 'unten' || o.spitze === 'gemischt' && d.t * 17 % 1 < 0.5 ? TAU / 2 : o.spitze === 'flug' ? w : 0) + formUhr * o.dreh * (d.t < 0.5 ? -1 : 1) * (0.4 + d.t);
            const form = e.m3 && (e.m3teile === 'formen' || e.m3teile === 'gemischt' && d.t * 13 % 1 < 0.5);
            let pfad = glatt, k = s;
            if (form) {
                const namen = M.AUSWAHL[e.m3formen] || M.AUSWAHL.gemischt;
                pfad = M.PFAD[namen[Math.floor(d.t * 97 % 1 * namen.length)]];
                k = s * 0.46;
                cy -= s * 0.117;
            }
            const dreh = form ? winkel + d.t * 40 + (d.t < 0.5 ? -1 : 1) * d.y * 2.2 : winkel, c = Math.cos(dreh) * k, si = Math.sin(dreh) * k;
            g.setTransform(c, si, -si, c, cx, cy);
            formMalen(pfad, !form, stil(d.t), farbe(d.t, (cx - mx) / radius, (cy - my) / radius), deckung * deckung * (3 - 2 * deckung) * o.deckung, strich, k, linie);
        }
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = 1;
    }
    /** Lückenlose Wand aus Dreiecken: Jedes schimmert für sich, und mit dem Beat läuft eine Welle von der Mitte nach außen. */
    function mosaik(x, y, b, h, masse, o, farbe, radius, strich, pfad, stil, ende) {
        let s = Math.max(4, masse * 0.13 * o.groesse);
        s = Math.max(s, Math.sqrt(b * h / (520 * DX)));                               // höchstens etwa 520 Stück
        const a = s * DX, mx = x + b / 2, my = y + h / 2, n = Math.ceil(b / 2 / a) + 1, zeilen = Math.ceil(h / 2 / s) + 1, seit = (performance.now() - takt.um) / 1000;
        for (let j = -zeilen; j < zeilen; j++) for (let i = -n; i <= n; i++) {
            const auf = (i + j) & 1 ? -1 : 1, cx = mx + i * a, cy = my + (j + 0.5) * s + auf * s / 6, t = E.zufall(i + 500, j + 500, 3);
            const hin = o.richtung === 'runter' ? 1 - (cy - y) / h : o.richtung === 'links' ? (cx - x) / b : o.richtung === 'rechts' ? 1 - (cx - x) / b : o.richtung === 'aussen' ? 1 - Math.hypot(cx - mx, cy - my) / Math.hypot(b, h) * 2 : (cy - y) / h;
            const rand = ende > 0 ? klemm(hin / ende, 0, 1) : 1;
            if (rand <= 0.01) continue;
            const weg = Math.hypot(cx - mx, cy - my) / Math.hypot(b, h) * 2, welle = o.takt * Math.exp(-(((seit * 1.6 - weg) * 6) ** 2)) * fade.stark;
            const schimmer = 0.5 + 0.5 * Math.sin(t * 60 + formUhr * o.tempo * (0.7 + t * 1.6));
            const k = s * (1 - welle * 0.35) * (1.01 - (o.streu * 0.12) * t * (o.art === 'solid' ? 0 : 1)), w = formUhr * o.dreh * (t < 0.5 ? -1 : 1) * (0.4 + t), c = Math.cos(w) * k, si = Math.sin(w) * k;
            g.setTransform(c, si, -si * auf, c * auf, cx, cy);
            formMalen(pfad, true, stil(t), farbe(t, (cx - mx) / radius, (cy - my) / radius), rand * o.deckung * klemm(0.3 + schimmer * 0.7 + welle, 0, 1), strich, k);
        }
        g.setTransform(1, 0, 0, 1, 0, 0);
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

    // ------------------------------------------------------------------ Logo-Farbe und Ausblenden

    const SCHWARZ = [0, 0, 0], WEISS = [255, 255, 255];
    const istVerlauf = art => art === 'linear' || art === 'radial' || art === 'kegel', logoVerlauf = () => istVerlauf(e.logoart);
    let verlaufUhr = 0, hintenUhr = 0;
    /** Womit das Logo gefüllt ist: { art, farben, winkel }, dazu fertige Farbstufen für die Dreiecke, wenn alles „passend“ ist */
    function logoFuellung() {
        if (e.logoart === 'passend') return { art: 'flach', farben: [F.logoTief], winkel: 0, stufen: F.stufen };
        if (e.logoart === 'flach') return { art: 'flach', farben: [weRgb(e.logofarbe1)], winkel: 0 };
        const farben = e.logofarben === 'eigen' ? [e.logofarbe1, e.logofarbe2, ...(e.logodrei ? [e.logofarbe3] : [])].map(weRgb) : E.FARBEN[e.logofarben] || [mischen(F.logo, F.hell, 0.45), F.logo, F.logoTief];
        return { art: e.logoart, farben, winkel: e.logowinkel * Math.PI / 180 + verlaufUhr };
    }
    /** Füllung vom Hintergrund, abgedunkelt. null = aus */
    function hintenFuellung() {
        if (e.hintenfuellung === 'aus') return null;
        const q = e.hintenfuellung === 'logo' ? logoFuellung() : {
            art: e.hintenfuellart, winkel: e.hintenwinkel * Math.PI / 180 + hintenUhr,
            farben: e.hintenfuellart === 'flach' ? [weRgb(e.hintenfarbe1)] : e.hintenfarben === 'eigen' ? [e.hintenfarbe1, e.hintenfarbe2].map(weRgb) : E.FARBEN[e.hintenfarben] || [mischen(F.logo, F.hell, 0.45), F.logo, F.logoTief]
        };
        const dunkel = c => mischen(c, SCHWARZ, e.hintendunkel / 100);
        return { ...q, farben: q.farben.map(dunkel), stufen: q.stufen?.map(dunkel) };
    }
    const fuellFarbe = (q, x, y, r) => istVerlauf(q.art) ? E.verlauf(g, q.art, x, y, r, q.farben, q.winkel) : css(q.farben[0]);
    /** Farbe je Dreieck. „farbe“: dieselbe wie die Füllung an dieser Stelle, nur etwas heller oder dunkler. */
    function dreieckFarbe(o, q) {
        const k = e.logokontrast / 100, aus = (liste, t) => liste[Math.floor(t * liste.length)];
        const HELL = [[...WEISS, 0.28 * k], [...SCHWARZ, 0.4 * k], [...WEISS, 0.5 * k], [...SCHWARZ, 0.22 * k]];
        const toenen = (c, t) => { const v = aus([0.44, -0.5, 0.8, -0.26], t) * k; if (v < 0) return mischen(c, SCHWARZ, -v);
            const voll = 255 / Math.max(...c, 1);                                     // erst kräftiger, dann nur wenig Weiß: so bleibt der Farbton
            return mischen(mischen(c, c.map(x => x * voll), v), WEISS, v * 0.42);
        };
        if (o.farbe === 'hell') return t => aus(HELL, t);
        if (o.farbe === 'eigen') { const c = weRgb(o.eigen); return t => toenen(c, t); }
        if (o.farbe === 'bunt') { const l = q.farben.length > 1 ? q.farben : F.bunt.concat(F.stufen); return t => aus(l, t * 31 % 1); }
        if (q.stufen) return t => aus(q.stufen, t);
        return (t, x, y) => toenen(E.farbeBei(q.art, q.farben, q.winkel, x, y), t);
    }

    const flaechen = {};
    function flaeche(name, b, h) {
        const c = flaechen[name] ||= document.createElement('canvas').getContext('2d');
        if (c.canvas.width !== b || c.canvas.height !== h) { c.canvas.width = b; c.canvas.height = h; } else c.clearRect(0, 0, b, h);
        return c;
    }
    /** Zeichnet erst auf eine eigene Fläche (b × h), blendet sie mit der Maske aus und legt sie dann ins Bild (ziel: x, y, Breite, Höhe).
     *  klein = [Spalten, Zeilen]: „malen“ zeichnet so grob, das gibt Pixel. „vorher“ zeichnet immer fein. */
    function ebene(name, b, h, ziel, { klein, maske, vorher, malen, nachher }) {
        const c = flaeche(name, b, h);
        g = c;
        try {
            if (vorher) vorher();
            if (klein) {
                g = flaeche(`${name}-klein`, ...klein);
                malen(...klein);
                g = c;
                g.imageSmoothingEnabled = false;
                g.drawImage(flaechen[`${name}-klein`].canvas, 0, 0, b, h);
            } else malen(b, h);
            if (nachher) nachher();
            if (maske) {
                g.globalCompositeOperation = 'destination-in';
                g.imageSmoothingEnabled = !E.hart(e.fadeart);
                g.drawImage(maske, 0, 0, b, h);
            }
            g.globalCompositeOperation = 'source-over';
        } finally { g = haupt; }
        g.drawImage(c.canvas, ...ziel);
    }

    const fade = { pegel: 0, saat: 0, um: 0, schlag: 0, stark: 0 };
    /** Kante folgt der Musik in Stufen, so reichen wenige fertige Masken. */
    function fadeRechnen(jetzt, schlag) {
        fade.schlag = schlag;
        fade.stark = takt.spielt ? takt.erster ? 1 : 0.7 : 0.35;
        fade.pegel = Math.round(klemm(musik.laut * 0.7 + schlag * 0.6, 0, 1) * 6) / 6 * e.fademusik / 100;
        if (e.fadeflimmern && takt.nr !== fade.nr && jetzt - fade.um > 334) { fade.nr = takt.nr; fade.um = jetzt; fade.saat = (fade.saat + 1) % 997; }      // wie beim Blitz: höchstens 3-mal pro Sekunde
    }
    /** fein: wie viele Bildpunkte der Fläche auf einen des Bildschirms kommen */
    const kaestchen = (b, h, fein = 1) => { const z = Math.max(2, e.fadezelle * Math.min(B, H) / 1080) * fein; return [Math.max(1, Math.round(b / z)), Math.max(1, Math.round(h / z))]; };
    /** weg(x, y): 0 am ausgeblendeten Ende, 1 am anderen */
    function fadeMaske(platz, b, h, weg, zusatz = '', pegel = fade.pegel, fein = 1) {
        const [spalten, zeilen] = e.fadeart === 'verlauf' ? [64, 64] : kaestchen(b, h, fein), saat = e.fadeflimmern ? fade.saat : 0;
        const lang = Math.max(0.01, e.fadelaenge / 100 * (1 - 0.65 * pegel));
        return E.maske(platz, `${e.fadeart}|${b}|${h}|${spalten}|${zeilen}|${e.fadelaenge}|${e.fademusik}|${zusatz}`, `${pegel}|${saat}`,
            { art: e.fadeart, breite: b, hoehe: h, spalten, zeilen, saat, deckung: (x, y) => E.weich(weg(x, y) / lang) });
    }
    const maskiert = wo => e.fadeart !== 'einzeln' && wo;
    const richtung = () => E.RICHTUNG[e.faderichtung] || E.RICHTUNG.oben;

    function hintenZeichnen(klein, dt, schub) {
        const x = -maus.x * e.maus / 100 * B * 0.015, mitMaske = maskiert(e.fadehinten), q = hintenFuellung(), o = imHintergrund(), ganz = q && mitMaske && e.fadehintenfuellung;
        const fuellen = (b, h) => { g.globalAlpha = e.hintenstaerke / 100; g.fillStyle = fuellFarbe(q, b / 2, h / 2, Math.hypot(b, h) / 2); g.fillRect(0, 0, b, h); g.globalAlpha = 1; };
        if (q && !ganz) fuellen(B, H);
        if (!e.hintendreiecke && !ganz) return;
        // Ohne Füllung sind die Dreiecke blass wie bisher, mit Füllung haben sie deren Farben.
        const farbe = q || o.farbe !== 'farbe' ? dreieckFarbe(o, q || logoFuellung()) : t => F.hinten[Math.floor(t * F.hinten.length)], linie = !q && o.farbe === 'farbe' ? [...F.hell, 0.28] : null;
        const malen = (b, h) => { if (e.hintendreiecke) dreieckeZeichnen(hinten, x * b / B, 0, b, h, klein * b / B, o, { farbe, linie, radius: Math.hypot(b, h) / 2 }, dt, schub, mitMaske ? 0 : undefined); };
        if (!mitMaske && !e.pixeldreiecke) { malen(B, H); return; }
        // Der ganze Bildschirm: hier bleibt die Kante stehen, sonst müsste ständig eine große Maske neu berechnet werden.
        // Halbe Auflösung reicht für die Dreiecke hinten und kostet schwache Grafikkarten nur ein Viertel.
        const b = Math.ceil(B / 2), h = Math.ceil(H / 2);
        ebene('hinten', b, h, [0, 0, B, H], { klein: e.pixeldreiecke && kaestchen(b, h, 0.5), maske: mitMaske && fadeMaske('hinten', b, h, richtung(), e.faderichtung, 0, 0.5), malen, vorher: ganz && (() => fuellen(b, h)) });
    }

    /** Fläche und Dreiecke im Logo. R = halbe Kantenlänge des Quadrats um die Form, fest = dasselbe ohne Puls */
    function logoFuellen(mx, my, r, R, fest, dt, schub) {
        const mitMaske = maskiert(e.fadelogo), ganz = mitMaske && e.fadefuellung, q = logoFuellung(), o = imLogo(), farbe = dreieckFarbe(o, q);
        if (!ganz) { g.fillStyle = fuellFarbe(q, mx, my, r); g.fill(); }
        g.clip();
        const malen = (b, h) => e.dreiecke && dreieckeZeichnen(innen, 0, 0, b, h, b, o, { farbe, radius: b / 2 * r / R }, dt, schub, mitMaske ? 0 : undefined);
        if (!mitMaske && !e.pixeldreiecke) { if (e.dreiecke) dreieckeZeichnen(innen, mx - R, my - R, R * 2, R * 2, R * 2, o, { farbe, radius: r }, dt, schub); return; }
        const b = Math.max(2, Math.ceil(fest * 2.2));
        ebene('logo', b, b, [mx - R, my - R, R * 2, R * 2], {
            klein: e.pixeldreiecke && kaestchen(b, b), malen, maske: mitMaske && fadeMaske('logo', b, b, richtung(), e.faderichtung),
            vorher: ganz && (() => { g.fillStyle = fuellFarbe(q, b / 2, b / 2, b / 2 * r / R); g.fillRect(0, 0, b, b); })
        });
    }

    function balkenEbene(mx, my, r, voll, dt, jetzt) {
        const ring = e.m3 && e.m3balken === 'welle', bunt = e.balkenfarbe === 'logo' && logoVerlauf(), mitMaske = maskiert(e.fadebalken) && !ring;
        if (e.balkenart === 'aus' || !bunt && !mitMaske) { balkenZeichnen(mx, my, r, dt, jetzt); return; }
        const fein = voll > 130 ? 0.66 : 1, fest = voll * fein;      // große Flächen etwas gröber, spart viel Grafikleistung
        const m3 = e.m3 && e.m3balken !== 'normal', von = m3 ? 1.1 : 0.96, lang = (m3 ? 0.95 : 1.05) * e.balken / 100;
        const halb = Math.min(fest * (e.m3 ? 1.75 : 1.1) + fest * lang * 1.3, Math.max(B, H) * 0.75 * fein), b = Math.max(2, Math.ceil(halb) * 2), k = r / fest;
        ebene('balken', b, b, [mx - b / 2 * k, my - b / 2 * k, b * k, b * k], {
            malen: () => balkenZeichnen(b / 2, b / 2, fest, dt, jetzt),
            nachher: bunt && (() => { g.globalCompositeOperation = 'source-in'; const q = logoFuellung(); q.farben = q.farben.map(f => mischen(f, WEISS, 0.25)); g.fillStyle = fuellFarbe(q, b / 2, b / 2, fest * (1 + lang * 0.8)); g.fillRect(0, 0, b, b); g.globalCompositeOperation = 'source-over'; }),
            maske: mitMaske && fadeMaske('balken', b, b, (x, y) => 1 - (Math.hypot(x - 0.5, y - 0.5) * b / fest - von) / Math.max(0.1, lang), `${fest}|${von}|${lang}`, fade.pegel, fein)
        });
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
        const schub = (1 + musik.laut * 4 + schlag * 3 + (takt.kiai ? 1.5 : 0));

        // Eine deckende Füllung verdeckt Verlauf und Bild: dann gar nicht erst zeichnen
        if (e.hintenfuellung === 'aus' || e.hintenstaerke < 100 || maskiert(e.fadehinten) && e.fadehintenfuellung) {
            g.drawImage(grund(), 0, 0, B, H);
            bildZeichnen(jetzt, schlag);
        }
        fadeRechnen(jetzt, schlag);
        const dreher = dt * (0.4 + musik.laut * 1.2 + schlag * 1.5) / 100;
        verlaufUhr = (verlaufUhr + dreher * e.logodrehen) % TAU;
        hintenUhr = (hintenUhr + dreher * e.hintendrehen) % TAU;
        formUhr += dt * (0.6 + musik.laut + schlag);
        if (hinten.length || e.hintenfuellung !== 'aus') hintenZeichnen(klein, dt, schub * 0.7);

        const blitzAlter = (jetzt - blitzUm) / 1000, blitz = blitzAlter < 0.6 ? Math.exp(-blitzAlter * 8) * e.blitz / 100 : 0;
        if (blitz > 0.01 && e.seiten) seitenBlitz(blitz * 0.55);

        if (e.m3 && e.m3schatten) {                   // zweite Form dahinter, dreht sich gegen die erste
            g.fillStyle = css(F.zweit);
            logoPfad(mx, my, r * 1.14, -2 * lf.w);
            g.fill();
        }
        const fest = klein * 0.2 * e.groesse / 100;      // Radius ohne Puls: So bleiben Masken und Flächen gleich groß
        balkenEbene(mx, my, r, fest, dt, jetzt);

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
        const zacken = e.m3 ? 1.25 : 1, R = r * zacken;      // Zacken ragen über den Kreis hinaus
        logoFuellen(mx, my, r, R, fest * zacken, dt, schub);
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
