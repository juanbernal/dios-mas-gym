// ==UserScript==
// @name         Diosmasgym → Musixmatch (puente de letras)
// @namespace    https://www.diosmasgym.com
// @version      1.0.0
// @description  Lleva la letra que eliges en Admin > Letras al editor de Musixmatch Pro. Tú la revisas y la envías.
// @match        https://www.diosmasgym.com/*
// @match        https://diosmasgym.com/*
// @match        http://localhost:3099/*
// @match        https://*.musixmatch.com/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_deleteValue
// @grant        GM_setClipboard
// @run-at       document-idle
// @downloadURL  https://www.diosmasgym.com/musixmatch-puente.user.js
// @updateURL    https://www.diosmasgym.com/musixmatch-puente.user.js
// ==/UserScript==

/* Cómo funciona
 * 1. En diosmasgym.com (Admin > Letras) el botón "Enviar a Musixmatch" manda la letra limpia a este script,
 *    que la guarda en Tampermonkey (GM_setValue sirve entre sitios distintos).
 * 2. En musixmatch.com aparece un panel abajo a la derecha con la canción. "Rellenar" mete la letra en el
 *    cuadro de texto donde hiciste clic (o en el más grande de la página).
 * 3. Tú revisas y pulsas Enviar en Musixmatch. Este script NUNCA envía nada por su cuenta.
 */
(function () {
  'use strict';
  const VERSION = '1.0.0';
  const CLAVE = 'dmg_letra_musixmatch';
  const VIGENCIA = 24 * 60 * 60 * 1000; // una letra preparada vale por un día

  // ── Lado Diosmasgym: recibir la letra del panel ──
  if (!/musixmatch\.com$/.test(location.hostname)) {
    document.documentElement.dataset.dmgMxmPuente = VERSION;
    window.postMessage({ fuente: 'dmg-puente', tipo: 'musixmatch-puente-listo', version: VERSION }, location.origin);
    window.addEventListener('message', (e) => {
      const d = e.data;
      if (e.source !== window || !d || d.fuente !== 'dmg-admin' || d.tipo !== 'musixmatch-letra') return;
      if (typeof d.letra !== 'string' || !d.letra.trim()) return;
      GM_setValue(CLAVE, { titulo: String(d.titulo || ''), artista: String(d.artista || ''), letra: d.letra, ts: Date.now() });
    });
    return;
  }

  // ── Lado Musixmatch: panel para rellenar el editor ──
  const datos = GM_getValue(CLAVE, null);
  if (!datos || !datos.letra || Date.now() - (datos.ts || 0) > VIGENCIA) return;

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
      return true;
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
    return true;
  };

  // Panel (en Shadow DOM para que el estilo de Musixmatch no lo toque)
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647';
  const raiz = host.attachShadow({ mode: 'open' });
  const lineas = datos.letra.split('\n').filter((l) => l.trim()).length;
  raiz.innerHTML = `
    <style>
      .p{font:13px system-ui,sans-serif;background:#0b0b0b;color:#fff;border:1px solid #00ffcc66;border-radius:14px;padding:12px;width:310px;box-shadow:0 10px 30px #0008}
      .t{font-weight:800;margin:0 0 2px}.s{color:#fff9;font-size:12px;margin:0 0 10px}
      .b{display:flex;gap:6px;flex-wrap:wrap}
      button{font:700 12px system-ui,sans-serif;border:0;border-radius:9px;padding:7px 10px;cursor:pointer;background:#ffffff1a;color:#fff}
      button.x{background:#00ffcc;color:#000}
      .m{color:#00ffcc;font-size:12px;margin:8px 0 0;min-height:1em}
    </style>
    <div class="p">
      <p class="t">🎵 ${escapar(datos.titulo || 'Letra')}</p>
      <p class="s">${escapar(datos.artista)} · ${lineas} líneas · de diosmasgym.com</p>
      <div class="b">
        <button class="x" id="r">Rellenar editor</button>
        <button id="c">Copiar</button>
        <button id="o" title="Quitar esta letra del panel">Ya la envié</button>
        <button id="h" title="Ocultar">✕</button>
      </div>
      <p class="m" id="m">Haz clic en el cuadro de la letra y pulsa Rellenar.</p>
    </div>`;
  document.body.appendChild(host);

  const msg = (t) => { raiz.getElementById('m').textContent = t; };
  raiz.getElementById('r').onclick = () => {
    const el = buscarCuadro();
    if (!el) {
      GM_setClipboard(datos.letra, 'text');
      msg('No encontré el cuadro de la letra. Ya la copié: haz clic en el cuadro y pega con Ctrl+V.');
      return;
    }
    rellenar(el, datos.letra);
    msg('Listo. Revisa la letra y pulsa Enviar en Musixmatch.');
  };
  raiz.getElementById('c').onclick = () => { GM_setClipboard(datos.letra, 'text'); msg('Copiada. Pégala con Ctrl+V.'); };
  raiz.getElementById('o').onclick = () => { GM_deleteValue(CLAVE); host.remove(); };
  raiz.getElementById('h').onclick = () => host.remove();

  function escapar(s) { return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
})();
