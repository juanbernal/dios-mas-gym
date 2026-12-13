// Llave de sesión del panel /admin.
// Se guarda en localStorage: dura las 8 horas que firma el servidor aunque cierres la pestaña
// o el navegador, así no hay que iniciar sesión a cada rato. Pasadas las 8 horas se pide otra vez.
// Solo se aceptan sesiones firmadas ("gs1."), que traen su vencimiento; nunca la clave tal cual.
const KEY = 'admin_key';

// Limpia lo que dejaban las versiones anteriores (la clave en texto plano y la sesión por pestaña).
try {
  localStorage.removeItem('admin_password');
  localStorage.removeItem('admin_session');
  const dePestana = sessionStorage.getItem(KEY);
  if (dePestana) {
    if (dePestana.startsWith('gs1.') && !localStorage.getItem(KEY)) localStorage.setItem(KEY, dePestana);
    sessionStorage.removeItem(KEY);
  }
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
    const value = localStorage.getItem(KEY) || '';
    if (value && (!value.startsWith('gs1.') || isExpiredAdminKey(value))) {
      localStorage.removeItem(KEY);
      return '';
    }
    return value;
  } catch {
    return '';
  }
};

export const setAdminKey = (value: string): void => {
  try { localStorage.setItem(KEY, value); } catch { /* sin storage */ }
};

export const clearAdminKey = (): void => {
  try { localStorage.removeItem(KEY); } catch { /* sin storage */ }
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
