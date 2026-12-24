// Tipografías de Mando Ejecutivo. Se cargan solo al abrir la herramienta para no hacer más pesado el sitio.
export const FUENTES: Record<string, { label: string; css: string; weight: string; mayus?: boolean }> = {
    elegante: { label: 'Elegante', css: '"Playfair Display", Georgia, serif', weight: 'italic 600' },
    clasica: { label: 'Clásica', css: 'Cinzel, Georgia, serif', weight: '600' },
    cartel: { label: 'Cartel', css: 'Anton, Oswald, sans-serif', weight: '400', mayus: true },
    fuerte: { label: 'Fuerte', css: 'Montserrat, Inter, sans-serif', weight: '900' },
    limpia: { label: 'Limpia', css: 'Inter, Arial, sans-serif', weight: '600' },
    manuscrita: { label: 'Manuscrita', css: '"Dancing Script", "Segoe Script", cursive', weight: '700' },
};

const HOJA = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@600&family=Dancing+Script:wght@700&family=Montserrat:ital,wght@0,400;0,600;0,700;0,800;0,900;1,600;1,900&family=Playfair+Display:ital,wght@0,600;1,600&display=swap';

// El canvas no espera a las fuentes: hay que pedirlas antes de dibujar
const PESOS = [
    'italic 600 40px "Playfair Display"', '600 40px Cinzel', '400 40px Anton', '700 40px "Dancing Script"', '600 40px Inter',
    '400 40px Montserrat', '700 40px Montserrat', '800 40px Montserrat', '900 40px Montserrat',
    'italic 600 40px Montserrat', 'italic 900 40px Montserrat',
];

let carga: Promise<void> | null = null;
export const cargarFuentes = (): Promise<void> => {
    if (carga) return carga;
    carga = new Promise<void>(resolve => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = HOJA;
        link.onload = () => resolve();
        link.onerror = () => resolve(); // sin conexión: se usan las del sistema
        document.head.appendChild(link);
    }).then(async () => {
        await Promise.all(PESOS.map(f => document.fonts.load(f, 'Aáñ').catch(() => [])));
    });
    return carga;
};
