// Una sola ventana emergente por visita.
// Estrenos, "instala la app" y redes sociales compiten por aparecer; la primera que pide turno
// se muestra y las demas esperan a la siguiente visita. El turno dura lo que dura la pestaña abierta.
const KEY = 'dmg_popup_turno';

export function pedirTurnoPopup(nombre: string): boolean {
  try {
    const actual = sessionStorage.getItem(KEY);
    if (actual && actual !== nombre) return false;
    sessionStorage.setItem(KEY, nombre);
    return true;
  } catch {
    // Sin sessionStorage (modo privado estricto) se deja pasar
    return true;
  }
}
