// Respaldo del progreso: todo lo de Rutinas y del Reto vive en el teléfono.
// Esto lo guarda en un archivo para pasarlo a otro teléfono o recuperarlo si se borra.

const CLAVES = [
  'dg_rutinas_hist', 'dg_rutinas_meta', 'dg_rutinas_favs', 'dg_rutinas_log',
  'dg_rutinas_sesion', 'dg_rutinas_voz', 'dg_rutinas_mias', 'dg_plan_semanal', 'dmg_reto30_v1',
];
const TIPO = 'diosmasgym-rutinas';

export function crearRespaldo(): { nombre: string; texto: string; entrenos: number } {
  const datos: Record<string, string> = {};
  for (const k of CLAVES) {
    try { const v = localStorage.getItem(k); if (v !== null) datos[k] = v; } catch { /* nada */ }
  }
  let entrenos = 0;
  try { entrenos = JSON.parse(datos.dg_rutinas_hist || '[]').length || 0; } catch { /* nada */ }
  const d = new Date();
  const fecha = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return {
    nombre: `respaldo-rutinas-diosmasgym-${fecha}.json`,
    texto: JSON.stringify({ tipo: TIPO, version: 1, creado: d.toISOString(), datos }),
    entrenos,
  };
}

export async function descargarRespaldo(): Promise<number> {
  const { nombre, texto, entrenos } = crearRespaldo();
  const archivo = new File([texto], nombre, { type: 'application/json' });
  // En el celular se ofrece compartir (guardar en Drive, mandarse por WhatsApp, etc.)
  const nav = navigator as any;
  if (nav.canShare?.({ files: [archivo] })) {
    try { await nav.share({ files: [archivo], title: 'Respaldo de mis rutinas' }); return entrenos; } catch (e: any) { if (e?.name === 'AbortError') return -1; }
  }
  const url = URL.createObjectURL(archivo);
  const a = document.createElement('a');
  a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return entrenos;
}

// Recupera un respaldo. El historial se junta con el actual (sin duplicar); lo demás se reemplaza.
export async function restaurarRespaldo(f: File): Promise<{ entrenos: number }> {
  let json: any;
  try { json = JSON.parse(await f.text()); } catch { throw new Error('El archivo no es un respaldo válido'); }
  if (json?.tipo !== TIPO || typeof json.datos !== 'object') throw new Error('Este archivo no es un respaldo de rutinas de Diosmasgym');
  const datos: Record<string, string> = json.datos;
  for (const k of CLAVES) {
    if (typeof datos[k] !== 'string') continue;
    if (k === 'dg_rutinas_hist') {
      let actual: any[] = [], nuevo: any[] = [];
      try { actual = JSON.parse(localStorage.getItem(k) || '[]'); } catch { /* nada */ }
      try { nuevo = JSON.parse(datos[k]); } catch { /* nada */ }
      const clave = (e: any) => `${e?.id}|${e?.fecha}|${e?.hora}|${e?.minutos}`;
      const vistos = new Set<string>();
      const junto = [...(Array.isArray(nuevo) ? nuevo : []), ...(Array.isArray(actual) ? actual : [])]
        .filter(e => { const c = clave(e); if (vistos.has(c)) return false; vistos.add(c); return true; })
        .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)) || (b.hora ?? 0) - (a.hora ?? 0))
        .slice(0, 400);
      localStorage.setItem(k, JSON.stringify(junto));
    } else if (k === 'dg_rutinas_mias') {
      let actual: any[] = [], nuevo: any[] = [];
      try { actual = JSON.parse(localStorage.getItem(k) || '[]'); } catch { /* nada */ }
      try { nuevo = JSON.parse(datos[k]); } catch { /* nada */ }
      const ids = new Set((Array.isArray(nuevo) ? nuevo : []).map((r: any) => r?.id));
      localStorage.setItem(k, JSON.stringify([...(Array.isArray(nuevo) ? nuevo : []), ...(Array.isArray(actual) ? actual : []).filter((r: any) => !ids.has(r?.id))]));
    } else {
      localStorage.setItem(k, datos[k]);
    }
  }
  let entrenos = 0;
  try { entrenos = JSON.parse(localStorage.getItem('dg_rutinas_hist') || '[]').length; } catch { /* nada */ }
  return { entrenos };
}
