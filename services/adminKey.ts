// Marca de sesión del panel /admin.
// La sesión de verdad vive en una cookie HttpOnly que JavaScript no puede leer. Aquí se guarda solo
// una marca sin firma ("gs1.<datos>."): dice cuándo vence (8 horas) para saber si mostrar el panel.
// Quien se la lleve no puede entrar con ella.
const KEY = 'admin_key';

// Limpia lo que dejaban las versiones anteriores (la clave en texto plano y la sesión por pestaña).
try {
  localStorage.removeItem('admin_password');
  localStorage.removeItem('admin_session');
  sessionStorage.removeItem(KEY);
  // Sesiones de antes de la cookie: traían la firma y servían para entrar. Se borran (hay que entrar una vez más).
  if (/^gs1\.[^.]+\.[^.]+/.test(localStorage.getItem(KEY) || '')) localStorage.removeItem(KEY);
} catch { /* sin storage */ }

// Las sesiones firmadas ("gs1.<datos>.") traen su vencimiento: si ya pasó, no sirven.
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
  // La cookie solo la puede borrar el servidor
  fetch('/api/common?action=admin-logout', { method: 'POST', keepalive: true }).catch(() => {});
  try { (window as any).google?.accounts?.id?.disableAutoSelect?.(); } catch { /* sin Google */ }
  window.dispatchEvent(new Event(ADMIN_LOGOUT_EVENT));
};
