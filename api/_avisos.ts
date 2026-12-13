// Avisos para el dueño del sitio (nueva oración, testimonio o venta).
// Vercel no publica como función los archivos de api/ que empiezan con "_": este solo se importa.
//
// Llegan por dos caminos, cada uno opcional:
//   1. Notificación push de OneSignal, solo a los dispositivos donde activaste
//      "Avisos en este dispositivo" en el panel (etiqueta avisos_admin = 1).
//   2. Telegram, si existen TELEGRAM_BOT_TOKEN y TELEGRAM_CHAT_ID (como antes).
// Si uno falla, el otro se manda igual; nunca rompe la petición del visitante.

export const AVISOS_TAG = 'avisos_admin';

async function pushOneSignal(titulo: string, texto: string, url: string): Promise<void> {
  const appId = (process.env.ONESIGNAL_APP_ID || '').trim();
  const apiKey = (process.env.ONESIGNAL_REST_API_KEY || '').trim();
  if (!appId || !apiKey) return;
  try {
    const r = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Basic ${apiKey}` },
      body: JSON.stringify({
        app_id: appId,
        filters: [{ field: 'tag', key: AVISOS_TAG, relation: '=', value: '1' }],
        headings: { en: titulo, es: titulo },
        contents: { en: texto, es: texto },
        url,
        large_icon: 'https://www.diosmasgym.com/icon-192.png',
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error('[avisos] OneSignal', r.status, await r.text().catch(() => ''));
  } catch (e) {
    console.error('[avisos] OneSignal:', (e as any)?.message);
  }
}

async function telegram(texto: string): Promise<void> {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chat = (process.env.TELEGRAM_CHAT_ID || '').trim();
  if (!token || !chat) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: texto, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (e) {
    console.error('[avisos] Telegram:', (e as any)?.message);
  }
}

// titulo: lo que se ve en grande en el celular. texto: el detalle. ruta: a dónde lleva al tocarlo.
export async function avisarAdmin(titulo: string, texto: string, ruta = '/admin'): Promise<void> {
  const url = `https://www.diosmasgym.com${ruta}`;
  const corto = texto.length > 180 ? `${texto.slice(0, 177)}…` : texto;
  await Promise.all([
    pushOneSignal(titulo, corto, url),
    telegram(`${titulo}\n\n${texto}\n\n${url}`),
  ]);
}
