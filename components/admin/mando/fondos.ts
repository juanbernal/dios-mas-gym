// Fondos hechos por la herramienta, para crear una imagen de versículo sin tener foto.
export const FONDOS: { id: string; label: string; colores: [string, string, string] }[] = [
    { id: 'noche', label: 'Noche', colores: ['#3a3226', '#15120e', '#060504'] },
    { id: 'oro', label: 'Oro', colores: ['#a87a2c', '#3a270c', '#0a0703'] },
    { id: 'amanecer', label: 'Amanecer', colores: ['#e39a4f', '#7a2f2b', '#160a14'] },
    { id: 'cielo', label: 'Cielo', colores: ['#3d6ea3', '#12294a', '#050b16'] },
    { id: 'vino', label: 'Vino', colores: ['#8a2430', '#330a12', '#0a0204'] },
    { id: 'olivo', label: 'Olivo', colores: ['#5d6b3a', '#1f2814', '#080a05'] },
    { id: 'acero', label: 'Acero', colores: ['#6d747d', '#262a30', '#090a0c'] },
    { id: 'arena', label: 'Arena', colores: ['#f7ecd6', '#e2cda4', '#b8965f'] },
];

export const cssFondo = (c: [string, string, string]) => `radial-gradient(circle at 50% 25%, ${c[0]}, ${c[1]} 50%, ${c[2]})`;

const LADO = 2700;

export const crearFondo = (id: string): Promise<File> => new Promise((resolve, reject) => {
    const fondo = FONDOS.find(f => f.id === id) || FONDOS[0];
    const c = document.createElement('canvas');
    c.width = LADO; c.height = LADO;
    const ctx = c.getContext('2d');
    if (!ctx) { reject(new Error('El navegador no pudo crear el lienzo')); return; }
    const g = ctx.createRadialGradient(LADO / 2, LADO * 0.25, 0, LADO / 2, LADO * 0.25, LADO * 0.95);
    g.addColorStop(0, fondo.colores[0]); g.addColorStop(0.5, fondo.colores[1]); g.addColorStop(1, fondo.colores[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, LADO, LADO);
    // Grano fino: evita las bandas del degradado al comprimir en redes
    const t = document.createElement('canvas');
    t.width = 256; t.height = 256;
    const tctx = t.getContext('2d');
    if (tctx) {
        const d = tctx.createImageData(256, 256);
        for (let i = 0; i < d.data.length; i += 4) {
            const v = Math.random() < 0.5 ? 0 : 255;
            d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
            d.data[i + 3] = Math.random() * 14;
        }
        tctx.putImageData(d, 0, 0);
        const patron = ctx.createPattern(t, 'repeat');
        if (patron) { ctx.fillStyle = patron; ctx.fillRect(0, 0, LADO, LADO); }
    }
    c.toBlob(b => b ? resolve(new File([b], `fondo-${fondo.id}.jpg`, { type: 'image/jpeg' })) : reject(new Error('No se pudo crear el fondo')), 'image/jpeg', 0.95);
});
