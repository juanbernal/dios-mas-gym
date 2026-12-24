export type Sello = 'mando' | 'diosmasgym' | 'juan614' | 'ambos';

const ARCHIVOS = { mando: '/sello-mando.png', diosmasgym: '/logo-diosmasgym.png', juan614: '/logo-juan614-v2.png' };

const cargar = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No cargó ${src}`));
    img.src = src;
});

const lienzo = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
};

// Quita el aire transparente alrededor, para que el tamaño y la orilla sean los del logo de verdad
const sinAire = (img: HTMLImageElement): HTMLCanvasElement => {
    const c = lienzo(img.naturalWidth, img.naturalHeight);
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, c.width, c.height);
    const columnas = new Uint32Array(c.width), filas = new Uint32Array(c.height);
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        if (data[(y * c.width + x) * 4 + 3] > 60) { columnas[x]++; filas[y]++; }
    }
    // Pide varios puntos por fila o columna: así no cuentan las motas sueltas del archivo
    const lleno = (n: number) => n >= 6;
    const x0 = columnas.findIndex(lleno), y0 = filas.findIndex(lleno);
    if (x0 < 0 || y0 < 0) return c;
    const x1 = c.width - 1 - columnas.slice().reverse().findIndex(lleno), y1 = c.height - 1 - filas.slice().reverse().findIndex(lleno);
    const r = lienzo(x1 - x0 + 1, y1 - y0 + 1);
    r.getContext('2d')!.drawImage(c, -x0, -y0);
    return r;
};

// Diosmasgym | Juan 614, a la misma altura y con una línea dorada en medio
const juntar = (a: HTMLCanvasElement, b: HTMLCanvasElement): HTMLCanvasElement => {
    const h = 500, hueco = 60, linea = 6;
    const wa = a.width * h / a.height, wb = b.width * h / b.height;
    const c = lienzo(wa + wb + hueco * 2 + linea, h);
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(a, 0, 0, wa, h);
    ctx.fillStyle = '#c5a059';
    ctx.fillRect(wa + hueco, h * 0.1, linea, h * 0.8);
    ctx.drawImage(b, wa + hueco * 2 + linea, 0, wb, h);
    return c;
};

/** Carga los sellos; si uno falla, los demás siguen disponibles. */
export const cargarSellos = async (): Promise<Partial<Record<Sello, HTMLCanvasElement>>> => {
    const [mando, diosmasgym, juan614] = await Promise.all(
        [ARCHIVOS.mando, ARCHIVOS.diosmasgym, ARCHIVOS.juan614].map(src => cargar(src).then(sinAire).catch(() => undefined)));
    return { mando, diosmasgym, juan614, ambos: diosmasgym && juan614 ? juntar(diosmasgym, juan614) : undefined };
};
