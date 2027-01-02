import { put as blobPut, del as blobDel } from '@vercel/blob';
import { dbActiva } from './_db.js';
import { tokenVinculado } from './_metaVincular.js';

// Publicar en Instagram y en la pagina de Facebook con la API de Meta.
// Hay una sola cuenta para los dos artistas. El token de PAGINA sale de lo que se vincula en
// Admin > Redes en Automático (api/_metaVincular.ts) o, si no hay, de la variable META_PAGE_TOKEN.

export type Red = 'ig' | 'fb';
export type Resultados = Partial<Record<Red, { ok: boolean; id?: string; url?: string; error?: string }>>;

export async function tokenMeta(): Promise<string> {
  const guardado = dbActiva() ? await tokenVinculado().catch(() => '') : '';
  return guardado || (process.env.META_PAGE_TOKEN || '').trim();
}

export const versionMeta = (): string => (process.env.META_GRAPH_VERSION || 'v23.0').trim();

export async function graph(path: string, token: string, method: 'GET' | 'POST' = 'GET', params: Record<string, string> = {}): Promise<any> {
  const base = `https://graph.facebook.com/${versionMeta()}`;
  const body = new URLSearchParams(token ? { ...params, access_token: token } : params);
  const r = method === 'GET'
    ? await fetch(`${base}${path}${path.includes('?') ? '&' : '?'}${body.toString()}`, { signal: AbortSignal.timeout(20000) })
    : await fetch(`${base}${path}`, { method: 'POST', body, signal: AbortSignal.timeout(60000) });
  const json: any = await r.json().catch(() => ({}));
  if (!r.ok || json.error) throw new Error(json?.error?.error_user_msg || json?.error?.message || `Meta respondio ${r.status}`);
  return json;
}

async function leerCuenta(token: string) {
  const me = await graph('/me?fields=id,name,instagram_business_account{id,username}', token);
  return {
    pageId: me.id as string, pageName: me.name as string,
    igId: me.instagram_business_account?.id as string | undefined,
    igUser: me.instagram_business_account?.username as string | undefined,
  };
}

export async function estadoCuenta(): Promise<{ connected: boolean; error?: string; pageName?: string; igId?: string; igUser?: string }> {
  const token = await tokenMeta();
  if (!token) return { connected: false };
  try { return { connected: true, ...(await leerCuenta(token)) }; }
  catch (e: any) { return { connected: false, error: e.message }; }
}

// Meta descarga la imagen desde una URL publica: se sube a Blob (o a ImgBB si Blob es privado)
export async function alojarImagen(jpg: Buffer): Promise<{ url: string; borrar: () => Promise<void> }> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const blob = await blobPut(`social/${Date.now()}.jpg`, jpg, { access: 'public', contentType: 'image/jpeg', addRandomSuffix: true });
      return { url: blob.url, borrar: async () => { try { await blobDel(blob.url); } catch { /* queda guardada */ } } };
    } catch (_) { /* tienda privada: probar ImgBB */ }
  }
  if (process.env.IMGBB_API_KEY) {
    const params = new URLSearchParams({ key: process.env.IMGBB_API_KEY.trim(), image: jpg.toString('base64') });
    const r = await fetch('https://api.imgbb.com/1/upload', { method: 'POST', body: params });
    const j: any = await r.json().catch(() => ({}));
    if (j?.success) return { url: j.data.url, borrar: async () => {} };
  }
  return { url: '', borrar: async () => {} };
}

// Lanza solo si el token no sirve; los fallos de cada red van en el resultado
export async function publicarEnMeta(p: { imageUrl: string; caption: string; targets: Red[] }): Promise<Resultados> {
  const token = await tokenMeta();
  const acc = await leerCuenta(token);
  const results: Resultados = {};

  if (p.targets.includes('fb')) {
    try {
      const r = await graph(`/${acc.pageId}/photos`, token, 'POST', { url: p.imageUrl, message: p.caption });
      const postId = r.post_id || r.id;
      results.fb = { ok: true, id: postId, url: `https://www.facebook.com/${postId}` };
    } catch (e: any) { results.fb = { ok: false, error: e.message }; }
  }

  if (p.targets.includes('ig')) {
    try {
      if (!acc.igId) throw new Error('La página no tiene una cuenta de Instagram profesional ligada');
      const container = await graph(`/${acc.igId}/media`, token, 'POST', { image_url: p.imageUrl, caption: p.caption });
      // Instagram procesa la imagen antes de dejar publicarla
      for (let i = 0; i < 15; i++) {
        const st = await graph(`/${container.id}?fields=status_code`, token);
        if (st.status_code === 'FINISHED') break;
        if (st.status_code === 'ERROR' || st.status_code === 'EXPIRED') throw new Error('Instagram no pudo procesar la imagen');
        await new Promise(r => setTimeout(r, 2000));
      }
      const pub = await graph(`/${acc.igId}/media_publish`, token, 'POST', { creation_id: container.id });
      let url: string | undefined;
      try { url = (await graph(`/${pub.id}?fields=permalink`, token)).permalink; } catch (_) { /* opcional */ }
      results.ig = { ok: true, id: pub.id, url };
    } catch (e: any) { results.ig = { ok: false, error: e.message }; }
  }
  return results;
}
