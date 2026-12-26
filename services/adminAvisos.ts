// Avisos al celular para el dueño (nueva oración, testimonio o venta).
// Usa OneSignal, que ya está en el sitio: este dispositivo recibe la etiqueta avisos_admin = 1
// y el servidor (api/_avisos.ts) manda los avisos solo a los dispositivos con esa etiqueta.
import { syncFetch } from './adminSync';

const TAG = 'avisos_admin';
const LOCAL = 'admin_avisos_v1';

type Estado = 'activos' | 'inactivos' | 'bloqueados' | 'no-disponible';

const conOneSignal = <T>(fn: (os: any) => Promise<T> | T, timeoutMs = 6000): Promise<T> =>
  new Promise((resolve, reject) => {
    const w = window as any;
    if (!w.OneSignalDeferred) return reject(new Error('OneSignal no está cargado'));
    const timer = window.setTimeout(() => reject(new Error('OneSignal no respondió')), timeoutMs);
    w.OneSignalDeferred.push(async (os: any) => {
      try { resolve(await fn(os)); } catch (e) { reject(e); } finally { window.clearTimeout(timer); }
    });
  });

export const estadoAvisos = async (): Promise<Estado> => {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'no-disponible';
  if (Notification.permission === 'denied') return 'bloqueados';
  try {
    return await conOneSignal(async os => {
      const permiso = !!os.Notifications?.permission;
      const tags = (await os.User?.getTags?.()) || {};
      return permiso && (tags[TAG] === '1' || localStorage.getItem(LOCAL) === '1') ? 'activos' : 'inactivos';
    }, 3000);
  } catch {
    return localStorage.getItem(LOCAL) === '1' && Notification.permission === 'granted' ? 'activos' : 'inactivos';
  }
};

export const activarAvisos = async (): Promise<Estado> => {
  if (!('Notification' in window)) return 'no-disponible';
  return conOneSignal(async os => {
    if (!os.Notifications?.permission) await os.Notifications?.requestPermission?.();
    if (Notification.permission === 'denied') return 'bloqueados';
    if (!os.Notifications?.permission) return 'inactivos';
    os.User?.addTag?.(TAG, '1');
    localStorage.setItem(LOCAL, '1');
    return 'activos';
  }, 60000);
};

export const desactivarAvisos = async (): Promise<Estado> => {
  localStorage.removeItem(LOCAL);
  await conOneSignal(os => { os.User?.removeTag?.(TAG); }).catch(() => {});
  return 'inactivos';
};

// Manda un aviso real por OneSignal, solo a este dispositivo. No usa la base de datos.
export const enviarAvisoDePrueba = async (): Promise<void> => {
  const id = await conOneSignal<string | undefined>(os => os.User?.PushSubscription?.optedIn ? os.User.PushSubscription.id : undefined);
  if (!id) throw new Error('Este dispositivo no está suscrito. Apaga y vuelve a prender los avisos.');
  const res = await syncFetch('/api/send-notification', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      soloPrueba: true,
      testPlayerId: id,
      title: '🔔 Aviso de prueba',
      message: 'Los avisos funcionan. Tócame: debo abrir tus rutinas.',
      url: 'https://www.diosmasgym.com/rutinas',
    }),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error || `Error ${res.status}`);
};
