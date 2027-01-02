import React, { useEffect } from 'react';

const SECCIONES: { titulo: string; id?: string; texto: string[] }[] = [
  { titulo: 'Qué datos recibimos', texto: [
    'Muro de oración y testimonios: lo que escribes en el formulario. Lo revisamos antes de publicarlo.',
    'Tienda: nombre, correo, teléfono y dirección, para enviarte tu pedido. El pago lo procesa Mercado Pago; nosotros no vemos ni guardamos los datos de tu tarjeta.',
    'Avisos: si aceptas las notificaciones, OneSignal guarda un identificador de tu dispositivo para poder mandártelas.',
    'Visitas: usamos Google Analytics para saber qué páginas se ven más.',
    'Tus rutinas, tu reto y tus preferencias se guardan en tu propio dispositivo.',
  ] },
  { titulo: 'Con quién se comparten', texto: [
    'Solo con los servicios que hacen funcionar el sitio: Vercel y Neon (alojamiento y base de datos), Printful (fabricación y envío de pedidos), Mercado Pago, OneSignal y Google. Los videos son de YouTube, que tiene su propia política.',
    'No vendemos tus datos.',
  ] },
  { titulo: 'Facebook e Instagram', texto: [
    'El sitio se conecta con Meta solo para publicar nuestra música en nuestras propias páginas. No pedimos ni guardamos datos de Facebook o Instagram de los visitantes.',
  ] },
  { titulo: 'Cómo borrar tus datos', id: 'borrar-datos', texto: [
    'Escríbenos por mensaje directo en Instagram a @diosmasgym y dinos qué quieres borrar: una oración, un testimonio o los datos de un pedido.',
    'Para quitar las notificaciones, desactívalas en los ajustes de tu navegador. Para borrar tus rutinas, borra los datos del sitio en tu dispositivo.',
  ] },
];

const PrivacidadView: React.FC = () => {
  useEffect(() => {
    document.title = 'Privacidad | Diosmasgym';
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);
  return (
    <section className="min-h-screen bg-[#0b0a08]">
      <div className="max-w-3xl mx-auto px-5 py-16 md:py-24 text-white">
        <h1 className="font-serif uppercase text-4xl md:text-6xl">Privacidad</h1>
        <p className="mt-4 text-white/60">Qué datos usa diosmasgym.com y cómo pedir que los borremos. Actualizado en enero de 2027.</p>
        {SECCIONES.map(s => (
          <div key={s.titulo} id={s.id} className="mt-12 scroll-mt-28">
            <h2 className="font-serif uppercase text-2xl text-[#f2b33d]">{s.titulo}</h2>
            {s.texto.map(t => <p key={t} className="mt-4 leading-relaxed text-white/80">{t}</p>)}
          </div>
        ))}
      </div>
    </section>
  );
};

export default PrivacidadView;
