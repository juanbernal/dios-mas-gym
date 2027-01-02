// Lector del catalogo de /api/music. Lo usan check-releases y la publicacion automatica en redes.

// Parse CSV robusto: comillas, comas y SALTOS DE LINEA dentro de un campo (la columna
// Letra trae la letra completa). Antes se partia por renglones y el catalogo se cortaba
// en la primera letra: solo se leian ~4 canciones por artista.
export const parseCatalogCSV = (text: string): any[] => {
    const rows: string[][] = [];
    let row: string[] = [];
    let field = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (inQuotes) {
            if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
            else if (c === '"') inQuotes = false;
            else field += c;
        } else if (c === '"') inQuotes = true;
        else if (c === ',') { row.push(field.trim()); field = ''; }
        else if (c === '\n' || c === '\r') {
            if (c === '\r' && text[i + 1] === '\n') i++;
            row.push(field.trim()); field = '';
            rows.push(row); row = [];
        } else field += c;
    }
    if (field || row.length) { row.push(field.trim()); rows.push(row); }
    if (rows.length < 2) return [];

    // Buscar la fila de encabezados
    let headerIdx = rows.findIndex(r => r.some(v => /^(nombre|artista)$/i.test(v)));
    if (headerIdx < 0) headerIdx = 0;
    const lines = rows.map(r => r);
    const parseCSVLine = (r: string[]) => r;

    const headers = parseCSVLine(lines[headerIdx]);
    const results: any[] = [];
    
    for (let i = headerIdx + 1; i < lines.length; i++) {
        const line = lines[i];
        if (!line.some(v => v) || line[0] === '---') continue;
        const vals = parseCSVLine(line);
        const entry: any = {};
        headers.forEach((h, idx) => {
            const key = h.toLowerCase();
            const val = vals[idx] || '';
            if (key === 'nombre') entry.name = val;
            else if (key === 'artista') entry.artist = val;
            else if (key.includes('url') || key === 'url spotify' || key === 'url youtube') { if (!entry.url) entry.url = val; }
            else if (key.includes('portada')) entry.cover = val;
            else if (key === 'fecha') entry.date = val;
            else if (key === 'tipo') entry.type = val;
        });
        // Positional fallbacks
        if (!entry.name) entry.name = vals[0] || '';
        if (!entry.artist) entry.artist = vals[1] || '';
        if (!entry.url) entry.url = vals[2] || '';
        if (!entry.cover) entry.cover = vals[3] || '';
        if (!entry.date) entry.date = vals[5] || '';
        entry.album = vals[7] || ''; // disco de YouTube Music, sin encabezado
        
        if (entry.name && entry.url && !entry.url.includes('spotify.com/artist')) {
            results.push(entry);
        }
    }
    return results;
};
