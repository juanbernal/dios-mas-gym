/**
 * El UNICO service worker registrado en el sitio (alcance "/").
 * OneSignal exige que se llame asi y que viva en la raiz del dominio.
 *
 *  1. sw-v3.js: cache, abrir sin internet y avisos propios. Va primero a proposito:
 *     atiende sus avisos antes que OneSignal.
 *  2. OneSignal: las notificaciones. Si no se puede bajar, lo demas sigue funcionando.
 */
importScripts('/sw-v3.js');
try {
  importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');
  self.__ONESIGNAL_CARGADO__ = true;
} catch (e) {
  console.warn('[SW] OneSignal no se pudo cargar:', e && e.message);
}
