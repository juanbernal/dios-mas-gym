import { put as blobPut, del as blobDel } from '@vercel/blob';

// Publicar en Instagram y en la pagina de Facebook con la API de Meta.
// Variables: META_PAGE_TOKEN (Diosmasgym) y META_PAGE_TOKEN_JUAN614 (opcional): token de PAGINA
// con pages_manage_posts, pages_read_engagement, instagram_basic e instagram_content_publish.

export type Cuenta = 'diosmasgym' | 'juan614';
export type Red = 'ig' | 'fb';
export type Resultados = Partial<Record<Red, { ok: boolean; id?: string; url?: string; error?: string }>>;
export const CUENTAS: Cuenta[] = ['diosmasgym', 'juan614'];

export const tokenDe = (cuenta: Cuenta): string => ((cuenta === 'juan614'
  ? process.env.META_PAGE_TOKEN_JUAN614
  : process.env.META_PAGE_TOKEN) || '').trim();

async function graph(path: string, token: string, method: 'GET' | 'POST' = 'GET', params: Record<string, string> = {}): Promise<any> {
  const base = `https://graph.facebook.com/${(process.env.META_GRAPH_VERSION || 'v23.0').trim()}`;
  const body = new URLSearchParams({ ...params, access_token: token });
  const r = method === 'GET'
    ? await fetch(`${base}${path}${path.includes('?') ? '&' : '?'}${body.toString()}`)
    : await fetch(`${base}${path}`, { method: 'POST', body });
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

export async function estadoCuentas(): Promise<Record<Cuenta, any>> {
  const out: any = {};
  await Promise.all(CUENTAS.map(async cuenta => {
    const token = tokenDe(cuenta);
    if (!token) { out[cuenta] = { connected: false }; return; }
    try { out[cuenta] = { connected: true, ...(await leerCuenta(token)) }; }
    catch (e: any) { out[cuenta] = { connected: false, error: e.message }; }
  }));
  return out;
}

// Meta descarga la imagen desde una URL publica: se sube a Blob (o a ImgBB si Blob es privado)
export async function alojarImagen(jpg: Buffer, cuenta: Cuenta): Promise<{ url: string; borrar: () => Promise<void> }> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const blob = await blobPut(`social/${cuenta}-${Date.now()}.jpg`, jpg, { access: 'public', contentType: 'image/jpeg', addRandomSuffix: true });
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
export async function publicarEnMeta(cuenta: Cuenta, p: { imageUrl: string; caption: string; targets: Red[] }): Promise<Resultados> {
  const token = tokenDe(cuenta);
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
