// Llave de sesión del panel /admin.
// Se guarda en sessionStorage: se borra al cerrar la pestaña o el navegador, así que cada vez
// que se vuelve a abrir el panel se pide iniciar sesión (Google o clave). Además el servidor
// la hace caducar a las 8 horas. Antes se guardaba la clave tal cual en localStorage para siempre.
const KEY = 'admin_key';

// Limpia lo que dejaban las versiones anteriores (la clave en texto plano en localStorage).
try {
  localStorage.removeItem('admin_password');
  localStorage.removeItem('admin_session');
} catch { /* sin storage */ }

// Las sesiones firmadas ("gs1.<datos>.<firma>") traen su vencimiento: si ya pasó, no sirven.
export const isExpiredAdminKey = (value: string): boolean => {
  if (!value.startsWith('gs1.')) return false;
  try {
    const payload = value.slice(4).split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    const data = JSON.parse(atob(payload));
    return typeof data?.x !== 'number' || data.x * 1000 < Date.now();
  } catch {
    return true;
  }
};

export const getAdminKey = (): string => {
  try {
    const value = sessionStorage.getItem(KEY) || '';
    if (value && isExpiredAdminKey(value)) {
      sessionStorage.removeItem(KEY);
      return '';
    }
    return value;
  } catch {
    return '';
  }
};

export const setAdminKey = (value: string): void => {
  try { sessionStorage.setItem(KEY, value); } catch { /* sin storage */ }
};

export const clearAdminKey = (): void => {
  try { sessionStorage.removeItem(KEY); } catch { /* sin storage */ }
};

// Hora en que vence la sesión actual (solo las sesiones firmadas la traen).
export const getAdminSessionExpiry = (): Date | null => {
  const value = getAdminKey();
  if (!value.startsWith('gs1.')) return null;
  try {
    const payload = value.slice(4).split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    const data = JSON.parse(atob(payload));
    return typeof data?.x === 'number' ? new Date(data.x * 1000) : null;
  } catch {
    return null;
  }
};

// Cerrar sesión desde cualquier parte del panel: borra la llave y avisa a AdminAuthWrapper.
export const ADMIN_LOGOUT_EVENT = 'admin-logout';
export const logoutAdmin = (): void => {
  clearAdminKey();
  try { (window as any).google?.accounts?.id?.disableAutoSelect?.(); } catch { /* sin Google */ }
  window.dispatchEvent(new Event(ADMIN_LOGOUT_EVENT));
};
