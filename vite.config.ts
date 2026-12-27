import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Paginas que deben abrir sin internet. El resto se guarda conforme se visita.
const PAGINAS_SIN_INTERNET = ['RutinasView', 'RetoView', 'OracionView', 'HomeComunidad', 'SearchView'];
const ARCHIVOS_FIJOS = ['/inicio.js', '/fa-icons.css', '/logo-diosmasgym-sm.webp', '/logo-diosmasgym-md.webp', '/logo-juan614-v2-sm.webp', '/logo-juan614-v2-md.webp', '/icon-192.png'];

// Escribe /precache.json: la lista de archivos que public/sw-v3.js guarda en el telefono
const listaSinInternet = (): Plugin => ({
  name: 'lista-sin-internet',
  apply: 'build',
  generateBundle(_, bundle) {
    const archivos = new Set<string>();
    const agregar = (nombre: string) => {
      const c = bundle[nombre];
      if (!c || c.type !== 'chunk' || archivos.has(nombre)) return;
      archivos.add(nombre);
      c.viteMetadata?.importedCss.forEach(css => archivos.add(css));
      c.imports.forEach(agregar);
    };
    const encontradas = new Set<string>();
    for (const c of Object.values(bundle)) {
      if (c.type !== 'chunk') continue;
      const pagina = PAGINAS_SIN_INTERNET.find(p => c.facadeModuleId?.endsWith(`/components/${p}.tsx`));
      if (pagina) encontradas.add(pagina);
      if (c.isEntry || pagina) agregar(c.fileName);
    }
    const faltan = PAGINAS_SIN_INTERNET.filter(p => !encontradas.has(p));
    if (faltan.length) this.error(`precache.json: no se encontraron las paginas ${faltan.join(', ')}`);
    this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify([...ARCHIVOS_FIJOS, ...[...archivos].map(a => `/${a}`)]) });
  },
});

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      base: '/',
      server: {
        port: 3099,
        host: '0.0.0.0',
      },
      plugins: [react(), listaSinInternet()],
      css: {
        postcss: './postcss.config.js',
      },
      define: {
        // AI Keys are now strictly handled by serverless functions.
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      build: {
        // Chunk splitting para reducir el bundle inicial
        rollupOptions: {
          output: {
            manualChunks: {
              'react-vendor': ['react', 'react-dom', 'react-router-dom'],
              'charts': ['recharts'],
            }
          }
        },
        // Comprimir assets
        cssCodeSplit: true,
        assetsInlineLimit: 4096,
      }
    };
});
