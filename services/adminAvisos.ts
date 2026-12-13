// Avisos al celular para el dueño (nueva oración, testimonio o venta).
// Usa OneSignal, que ya está en el sitio: este dispositivo recibe la etiqueta avisos_admin = 1
// y el servidor (api/_avisos.ts) manda los avisos solo a los dispositivos con esa etiqueta.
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
