// Cuenta cuántas veces abres cada herramienta del panel (solo en este navegador, en localStorage).
// Sirve para ver en el panel cuáles usas de verdad y cuáles sobran.
const KEY = 'admin_tool_usage_v1';

export type ToolUsage = Record<string, { n: number; last: number }>;

export const readToolUsage = (): ToolUsage => {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; }
};

// Recibe la ruta completa (/admin/letras) y guarda la visita con la ruta corta (letras)
export const recordToolVisit = (pathname: string) => {
    const m = pathname.match(/^\/admin\/([a-z0-9-]+)/);
    if (!m) return;
    try {
        const usage = readToolUsage();
        const prev = usage[m[1]] || { n: 0, last: 0 };
        usage[m[1]] = { n: prev.n + 1, last: Date.now() };
        localStorage.setItem(KEY, JSON.stringify(usage));
    } catch { /* sin storage */ }
};
