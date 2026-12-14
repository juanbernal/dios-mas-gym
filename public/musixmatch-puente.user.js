// ==UserScript==
// @name         Diosmasgym → Musixmatch (puente de letras)
// @namespace    https://www.diosmasgym.com
// @version      1.4.0
// @description  Lleva la letra que eliges en Admin > Letras al editor de Musixmatch Pro. Tú la revisas y la envías.
// @match        https://www.diosmasgym.com/*
// @match        https://diosmasgym.com/*
// @match        http://localhost:3099/*
// @match        https://*.musixmatch.com/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_setClipboard
// @grant        GM_xmlhttpRequest
// @connect      www.diosmasgym.com
// @run-at       document-idle
// @downloadURL  https://www.diosmasgym.com/musixmatch-puente.user.js
// @updateURL    https://www.diosmasgym.com/musixmatch-puente.user.js
// ==/UserScript==

/* Cómo funciona
 * 1. En diosmasgym.com (Admin > Letras) el botón "Enviar a Musixmatch" manda la letra limpia a este script,
 *    que la guarda en Tampermonkey (GM_setValue sirve entre sitios distintos).
 * 2. En el editor de Musixmatch Pro el panel sale siempre (abajo a la derecha): busca solo tu letra por
 *    el nombre de la canción abierta. También puedes buscarla a mano en el panel.
 *    "Rellenar" la mete en el cuadro donde hiciste clic (o en el más grande de la página).
 * 3. Tú revisas y pulsas Enviar en Musixmatch. Este script NUNCA envía nada por su cuenta.
 */
(function () {
  'use strict';
  const VERSION = '1.4.0';
  const CLAVE = 'dmg_letra_musixmatch';
  const CLAVE_FALTANTES = 'dmg_faltantes_musixmatch'; // canciones sin letra según Musixmatch Pro
  const CLAVE_IDS = 'dmg_ids_musixmatch'; // título de la canción → commontrack_id (para abrir su editor directo)
  const VIGENCIA = 24 * 60 * 60 * 1000; // una letra preparada vale por un día

  // ── Lado Diosmasgym: recibir la letra del panel ──
  if (!/musixmatch\.com$/.test(location.hostname)) {
    document.documentElement.dataset.dmgMxmPuente = VERSION;
    window.postMessage({ fuente: 'dmg-puente', tipo: 'musixmatch-puente-listo', version: VERSION }, location.origin);
    // Lista de faltantes leída en Musixmatch Pro: se entrega al panel cuando la pide
    const darFaltantes = () => {
      const f = GM_getValue(CLAVE_FALTANTES, null);
      if (f && Array.isArray(f.titulos)) window.postMessage({ fuente: 'dmg-puente', tipo: 'musixmatch-faltantes', titulos: f.titulos, ts: f.ts }, location.origin);
    };
    const darIds = () => {
      const ids = GM_getValue(CLAVE_IDS, null);
      if (ids && typeof ids === 'object' && Object.keys(ids).length) window.postMessage({ fuente: 'dmg-puente', tipo: 'musixmatch-ids', ids }, location.origin);
    };
    darFaltantes(); darIds();
    window.addEventListener('message', (e) => {
      const d = e.data;
      // En Tampermonkey "window" es otro objeto (sandbox): se valida por origen, no por e.source
      if (e.origin !== location.origin || !d || d.fuente !== 'dmg-admin') return;
      if (d.tipo === 'pedir-faltantes') { darFaltantes(); darIds(); return; }
      if (d.tipo !== 'musixmatch-letra') return;
      if (typeof d.letra !== 'string' || !d.letra.trim()) return;
      GM_setValue(CLAVE, { titulo: String(d.titulo || ''), artista: String(d.artista || ''), letra: d.letra, ts: Date.now() });
    });
    return;
  }

  // ── Lado Musixmatch: panel para rellenar el editor ──
  const enEditor = () => /^\/studio\//.test(location.pathname);
  // Guarda el commontrack_id de cada canción que se ve (editor abierto o filas de Distribute)
  const guardarIds = (nuevos) => {
    const ids = GM_getValue(CLAVE_IDS, {}) || {};
    let cambio = false;
    for (const [t, v] of Object.entries(nuevos)) if (t && v > 0 && ids[t] !== v) { ids[t] = v; cambio = true; }
    if (cambio) GM_setValue(CLAVE_IDS, ids);
  };
  const idDelEditor = () => {
    if (!enEditor()) return;
    const id = Number(new URLSearchParams(location.search).get('commontrack_id'));
    const titulo = (document.title.split(' · ')[0] || '').trim(); // "Canción · Artista - Musixmatch Studio"
    if (id > 0 && titulo && !/musixmatch/i.test(titulo)) guardarIds({ [titulo]: id });
  };
  setInterval(idDelEditor, 3000);
  // En Distribute cada fila trae su canción en los datos de React (si el navegador deja leerlos)
  const idDeFila = (el) => {
    try {
      for (let e = el, i = 0; e && i < 3; e = e.parentElement, i++) {
        const k = Object.keys(e).find((x) => x.startsWith('__reactFiber'));
        let f = k && e[k];
        for (let j = 0; f && j < 40; j++, f = f.return) {
          const t = f.memoizedProps && (f.memoizedProps.track || f.memoizedProps.item);
          if (t && t.commontrack_id && t.track_name) return { titulo: String(t.track_name), id: Number(t.commontrack_id) };
        }
      }
    } catch (e) { /* sin acceso */ }
    return null;
  };
  const enviada = (() => { const d = GM_getValue(CLAVE, null); return d && d.letra && Date.now() - (d.ts || 0) < VIGENCIA ? d : null; })();
  if (!enviada && !/^pro\./.test(location.hostname)) return;

  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\s*[([][^)\]]*[)\]]/g, '').replace(/[^a-z0-9]/g, '');

  // Todas tus letras publicadas en diosmasgym.com (se piden una vez)
  let letras = null;
  const cargarLetras = () => new Promise((ok) => {
    if (letras) return ok(letras);
    GM_xmlhttpRequest({
      method: 'GET', url: 'https://www.diosmasgym.com/api/lyrics', responseType: 'json', timeout: 20000,
      onload: (r) => {
        let j = r.response; if (typeof j === 'string') { try { j = JSON.parse(j); } catch (e) { j = null; } }
        letras = ((j && j.lyrics) || []).filter((l) => l && l.title && String(l.content || '').trim().length > 20)
          .map((l) => ({ titulo: String(l.title), artista: String(l.artist || ''), letra: String(l.content), n: norm(l.title) }));
        ok(letras);
      },
      onerror: () => ok([]), ontimeout: () => ok([]),
    });
  });

  // Canción abierta en el editor: un texto corto de la página que coincida con el título de una letra tuya
  const detectar = () => {
    if (!letras || !letras.length) return null;
    // Una letra que se llama como el artista ("Diosmasgym") no cuenta: ese texto sale en todas las páginas
    const artistas = new Set(letras.map((l) => norm(l.artista)).concat(['diosmasgym', 'juan614']));
    const candidatas = letras.filter((l) => !artistas.has(l.n));
    const porNombre = new Map(candidatas.map((l) => [l.n, l]));
    const textos = [...document.querySelectorAll('body *')]
      .filter((e) => e.children.length === 0 && !host.contains(e))
      .map((e) => (e.textContent || '').trim()).filter((t) => t.length > 1 && t.length < 120);
    for (const t of textos) { const l = porNombre.get(norm(t)); if (l) return l; }
    for (const t of textos) {
      const nt = norm(t); if (nt.length < 6) continue;
      // Títulos recortados ("No estas solo.. Dios te…"): solo si casi todo el título coincide
      const l = candidatas.find((x) => {
        const corto = Math.min(x.n.length, nt.length), largo = Math.max(x.n.length, nt.length);
        return corto >= 8 && corto / largo >= 0.7 && (nt.startsWith(x.n) || x.n.startsWith(nt));
      });
      if (l) return l;
    }
    return null;
  };

  // ¿Algún texto corto de la página es este título (o casi)?
  const enPagina = (n) => {
    if (!n) return false;
    return [...document.querySelectorAll('body *')]
      .filter((e) => e.children.length === 0 && !host.contains(e))
      .some((e) => {
        const t = (e.textContent || '').trim(); if (t.length < 2 || t.length > 120) return false;
        const nt = norm(t); if (nt === n) return true;
        const corto = Math.min(nt.length, n.length), largo = Math.max(nt.length, n.length);
        return corto >= 8 && corto / largo >= 0.7 && (nt.startsWith(n) || n.startsWith(nt));
      });
  };

  const esEditable = (el) => !!el && el.nodeType === 1 && (
    el.tagName === 'TEXTAREA' ||
    (el.tagName === 'INPUT' && /^(text|search|)$/i.test(el.type || '')) ||
    el.isContentEditable
  );
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 40 && r.height > 15 && getComputedStyle(el).visibility !== 'hidden'; };
  const area = (el) => { const r = el.getBoundingClientRect(); return r.width * r.height; };

  // Recordar el último cuadro donde hiciste clic (al pulsar el botón del panel se pierde el foco)
  let ultimo = null;
  document.addEventListener('focusin', (e) => {
    const el = e.composedPath ? e.composedPath()[0] : e.target;
    if (esEditable(el) && !host.contains(el)) ultimo = el;
  }, true);

  const buscarCuadro = () => {
    if (ultimo && ultimo.isConnected && visible(ultimo)) return ultimo;
    const candidatos = [...document.querySelectorAll('textarea, [contenteditable=""], [contenteditable="true"]')]
      .filter((el) => !host.contains(el) && visible(el))
      .sort((a, b) => area(b) - area(a));
    return candidatos[0] || null;
  };

  const rellenar = (el, texto) => {
    el.focus();
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      el.select();
      const ok = document.execCommand('insertText', false, texto);
      if (!ok || el.value !== texto) {
        // Editores hechos con React: usar el "setter" nativo para que se enteren del cambio
        const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, texto);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return;
    }
    // Cuadros "contenteditable": seleccionar todo y pegar como si fuera Ctrl+V
    const sel = window.getSelection();
    const rango = document.createRange();
    rango.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(rango);
    const dt = new DataTransfer();
    dt.setData('text/plain', texto);
    const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    if (!ev.defaultPrevented) document.execCommand('insertText', false, texto);
  };

  // Panel (en Shadow DOM para que el estilo de Musixmatch no lo toque)
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647';
  const raiz = host.attachShadow({ mode: 'open' });
  raiz.innerHTML = `
    <style>
      .p{font:13px system-ui,sans-serif;background:#0b0b0b;color:#fff;border:1px solid #00ffcc66;border-radius:14px;padding:12px;width:310px;box-shadow:0 10px 30px #0008}
      .mini{font:700 12px system-ui,sans-serif;background:#0b0b0b;color:#00ffcc;border:1px solid #00ffcc66;border-radius:999px;padding:8px 12px;cursor:pointer}
      .t{font-weight:800;margin:0 0 2px}.s{color:#fff9;font-size:12px;margin:0 0 10px}
      .b{display:flex;gap:6px;flex-wrap:wrap}
      button{font:700 12px system-ui,sans-serif;border:0;border-radius:9px;padding:7px 10px;cursor:pointer;background:#ffffff1a;color:#fff}
      button.x{background:#00ffcc;color:#000}
      button:disabled{opacity:.4;cursor:default}
      input{width:100%;box-sizing:border-box;margin:8px 0 0;background:#000;color:#fff;border:1px solid #ffffff30;border-radius:8px;padding:6px 8px;font:12px system-ui,sans-serif}
      ul{list-style:none;margin:4px 0 0;padding:0;max-height:150px;overflow:auto}
      li{padding:5px 6px;border-radius:6px;cursor:pointer;font-size:12px}li:hover{background:#ffffff14}
      .m{color:#00ffcc;font-size:12px;margin:8px 0 0;min-height:1em}
    </style>
    <button class="mini" id="abrir" style="display:none">🎵 Diosmasgym</button>
    <div class="p" id="panel">
      <p class="t" id="titulo">🎵 Buscando tu letra…</p>
      <p class="s" id="sub">Diosmasgym → Musixmatch</p>
      <div class="b">
        <button class="x" id="r" disabled>Rellenar editor</button>
        <button id="c" disabled>Copiar</button>
        <button id="h" title="Minimizar">–</button>
      </div>
      <button class="x" id="f" style="display:none;margin-top:8px;width:100%">📥 Llevar faltantes a mi página</button>
      <input id="q" placeholder="¿Otra canción? Busca tu letra…">
      <ul id="lista"></ul>
      <p class="m" id="m"></p>
    </div>`;
  document.body.appendChild(host);
  const $ = (id) => raiz.getElementById(id);
  const msg = (t) => { $('m').textContent = t; };

  let actual = null;   // letra elegida
  let manual = false;  // la eligió a mano: no cambiarla al detectar
  const elegir = (l, aMano) => {
    actual = l; manual = manual || !!aMano;
    $('r').disabled = $('c').disabled = !l;
    if (!l) { $('titulo').textContent = '🎵 No encontré tu letra para esta canción'; $('sub').textContent = 'Búscala abajo por el título'; return; }
    $('titulo').textContent = '🎵 ' + l.titulo;
    $('sub').textContent = `${l.artista} · ${l.letra.split('\n').filter((x) => x.trim()).length} líneas · de diosmasgym.com`;
    msg('Haz clic en el cuadro de la letra y pulsa Rellenar.');
  };

  $('r').onclick = () => {
    if (!actual) return;
    const el = buscarCuadro();
    if (!el) {
      GM_setClipboard(actual.letra, 'text');
      msg('No encontré el cuadro de la letra. Ya la copié: haz clic en el cuadro y pega con Ctrl+V.');
      return;
    }
    rellenar(el, actual.letra);
    msg('Listo. Revisa la letra y pulsa Send en Musixmatch.');
  };
  $('c').onclick = () => { if (actual) { GM_setClipboard(actual.letra, 'text'); msg('Copiada. Pégala con Ctrl+V.'); } };
  $('h').onclick = () => { $('panel').style.display = 'none'; $('abrir').style.display = ''; };
  $('abrir').onclick = () => { $('panel').style.display = ''; $('abrir').style.display = 'none'; };
  // ── Lista "Missing lyrics or sync" de Musixmatch Pro → Admin > Letras ──
  const RE_FALTANTES = /^(missing lyrics|letras faltantes|faltan letras)/i;
  const ventanaFaltantes = () => {
    const h = [...document.querySelectorAll('body *')].find((e) => e.children.length === 0 && !host.contains(e) && RE_FALTANTES.test((e.textContent || '').trim()));
    let d = h;
    for (let i = 0; i < 8 && d; i++) { if ((d.innerText || '').length > 300) return d; d = d.parentElement; }
    return null;
  };
  const leerFaltantes = async (v) => {
    const sc = [v, ...v.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY));
    let antes = -1;
    for (let i = 0; i < 150; i++) { // bajar hasta que ya no cargue más
      if (sc) sc.scrollTop = sc.scrollHeight;
      await new Promise((r) => setTimeout(r, 600));
      const n = v.innerText.length;
      if (n === antes && i > 4) break;
      antes = n;
    }
    const lineas = v.innerText.split('\n').map((x) => x.trim()).filter(Boolean);
    const titulos = [];
    for (let i = 0; i < lineas.length - 1; i++) if (/ · \d{4}$/.test(lineas[i + 1])) { titulos.push(lineas[i]); i++; }
    return [...new Set(titulos)];
  };
  // Página Distribute: cada lanzamiento (de la más nueva a la más vieja) se abre para ver sus canciones
  // y se guardan las que dicen "Lyrics not sent". Aquí salen las canciones de la distribuidora nueva.
  const enDistribute = () => /^\/artist\/distribute\/artist\//.test(location.pathname);
  const RE_LANZAMIENTO = /^\d+ songs? • /;
  const leerDistribute = async () => {
    const vistos = new Map(); // título -> estado, en el orden de la página
    const leer = () => {
      const L = document.body.innerText.split('\n').map((x) => x.trim()).filter(Boolean);
      let dentro = false;
      for (let i = 0; i < L.length - 1; i++) {
        if (RE_LANZAMIENTO.test(L[i])) { dentro = true; continue; }
        if (dentro && /^lyrics not sent$/i.test(L[i + 1]) && !RE_LANZAMIENTO.test(L[i]) && !vistos.has(L[i])) vistos.set(L[i], 'falta');
      }
      const ids = {};
      document.querySelectorAll('body *').forEach((e) => {
        if (e.children.length || !/^(lyrics not sent|lyrics sent|transcribe)$/i.test((e.textContent || '').trim())) return;
        const r = idDeFila(e); if (r) ids[r.titulo] = r.id;
      });
      guardarIds(ids);
    };
    // Bajar hasta el final para que carguen todos los lanzamientos
    for (let i = 0, antes = -1; i < 40; i++) {
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise((r) => setTimeout(r, 700));
      const n = document.body.innerText.length; if (n === antes) break; antes = n;
    }
    const cabeceras = [...document.querySelectorAll('body *')]
      .filter((e) => e.children.length === 0 && !host.contains(e) && RE_LANZAMIENTO.test((e.textContent || '').trim()));
    let k = 0;
    for (const c of cabeceras) {
      let t = c.parentElement;
      for (let i = 0; i < 4 && t; i++) { if (getComputedStyle(t).cursor === 'pointer') break; t = t.parentElement; }
      leer(); if (t) t.click();
      await new Promise((r) => setTimeout(r, 1200));
      leer();
      msg(`Revisando lanzamientos… ${++k}/${cabeceras.length}`);
    }
    return [...vistos.keys()];
  };

  $('f').onclick = async () => {
    const v = ventanaFaltantes();
    if (!v && !enDistribute()) { msg('Abre "Distribute" en Musixmatch Pro (o "See the … missing lyrics" en tu inicio).'); return; }
    $('f').disabled = true; msg('Leyendo la lista completa…');
    const titulos = v ? await leerFaltantes(v) : await leerDistribute();
    $('f').disabled = false;
    if (!titulos.length) { msg('No pude leer canciones en esa lista.'); return; }
    // Si en las últimas horas leíste la lista de otro artista (Diosmasgym / Juan 614), se juntan
    const previa = GM_getValue(CLAVE_FALTANTES, null);
    const juntar = previa && Array.isArray(previa.titulos) && Date.now() - (previa.ts || 0) < 6 * 60 * 60 * 1000;
    const todas = juntar ? [...new Set([...titulos, ...previa.titulos])] : titulos; // lo recién leído va primero
    GM_setValue(CLAVE_FALTANTES, { titulos: todas, ts: Date.now() });
    msg(`Listo: ${titulos.length} canciones de esta lista${juntar ? ` (${todas.length} en total con la anterior)` : ''}. Abre Admin > Letras en diosmasgym.com para verlas.`);
  };
  setInterval(() => {
    const hay = enDistribute() || !!ventanaFaltantes();
    $('f').style.display = hay ? '' : 'none';
    if (hay && $('panel').style.display === 'none') { $('panel').style.display = ''; $('abrir').style.display = 'none'; }
  }, 1500);

  $('q').oninput = () => {
    const q = norm($('q').value);
    const ul = $('lista'); ul.innerHTML = '';
    if (q.length < 2 || !letras) return;
    letras.filter((l) => l.n.includes(q) || norm(l.letra).includes(q)).slice(0, 12).forEach((l) => {
      const li = document.createElement('li');
      li.textContent = `${l.titulo} · ${l.artista}`;
      li.onclick = () => { elegir(l, true); ul.innerHTML = ''; $('q').value = ''; };
      ul.appendChild(li);
    });
  };

  // La letra enviada desde Admin > Letras manda; si no hay, se detecta por la canción abierta
  if (enviada) elegir({ titulo: enviada.titulo, artista: enviada.artista, letra: enviada.letra, n: norm(enviada.titulo) }, false);
  if (!enEditor() && !enviada) { $('panel').style.display = 'none'; $('abrir').style.display = ''; }
  cargarLetras().then(() => {
    if (!letras.length) { if (!actual) msg('No pude leer tus letras de diosmasgym.com.'); return; }
    let ultimaRuta = '';
    const revisar = () => {
      if (manual) return;
      const ruta = location.href;
      const det = enEditor() ? detectar() : null;
      // La letra enviada desde tu panel manda si su título aparece en la canción abierta
      const enviadaAqui = enviada && enEditor() && enPagina(norm(enviada.titulo));
      if (det && !enviadaAqui && (!actual || actual.n !== det.n)) elegir(det, false);
      else if (enviadaAqui && actual && actual.n !== norm(enviada.titulo)) elegir({ titulo: enviada.titulo, artista: enviada.artista, letra: enviada.letra, n: norm(enviada.titulo) }, false);
      // Aviso si la letra elegida no parece ser de la canción abierta
      if (actual && enEditor()) {
        const ok = enPagina(actual.n);
        $('titulo').style.color = ok ? '' : '#ffb020';
        if (!ok) msg('⚠ Esta letra no parece ser de la canción abierta. Revisa antes de rellenar.');
      }
      else if (!det && !actual && enEditor() && ruta !== ultimaRuta) elegir(null, false);
      ultimaRuta = ruta;
    };
    revisar();
    setInterval(revisar, 2500); // Musixmatch cambia de canción sin recargar la página
  });

  function escapar(s) { return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
})();
