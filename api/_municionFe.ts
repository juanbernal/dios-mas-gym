// Versículos y fondos del Centro de Munición de Fe. Los usan el panel y las publicaciones automáticas.
export interface VersiculoPredefinido {
  versiculo: string;
  cita: string;
  categoria: string;
}

export const VERSICULOS_PREDEFINIDOS: VersiculoPredefinido[] = [
  {
    versiculo: "Mira que te mando que te esfuerces y seas valiente; no temas ni desmayes, porque Jehová tu Dios estará contigo en dondequiera que vayas.",
    cita: "JOSUÉ 1:9",
    categoria: "Valentía / Esfuerzo"
  },
  {
    versiculo: "No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia.",
    cita: "ISAÍAS 41:10",
    categoria: "Fortaleza"
  },
  {
    versiculo: "Todo lo puedo en Cristo que me fortalece.",
    cita: "FILIPENSES 4:13",
    categoria: "Fortaleza"
  },
  {
    versiculo: "Jehová es mi luz y mi salvación; ¿de quién temeré? Jehová es la fortaleza de mi vida; ¿de quién he de atemorizarme?",
    cita: "SALMOS 27:1",
    categoria: "Confianza"
  },
  {
    versiculo: "El hierro con hierro se afila, y el hombre con el rostro de su amigo se afila.",
    cita: "PROVERBIOS 27:17",
    categoria: "Disciplina"
  },
  {
    versiculo: "No nos cansemos, pues, de hacer bien; porque a su tiempo segaremos, si no desmayamos.",
    cita: "GÁLATAS 6:9",
    categoria: "Perseverancia"
  },
  {
    versiculo: "Porque no nos ha dado Dios espíritu de cobardía, sino de poder, de amor y de dominio propio.",
    cita: "2 TIMOTEO 1:7",
    categoria: "Valentía"
  },
  {
    versiculo: "Pero los que esperan a Jehová tendrán nuevas fuerzas; levantarán alas como las águilas; correrán, y no se cansarán; caminarán, y no se fatigarán.",
    cita: "ISAÍAS 40:31",
    categoria: "Fortaleza"
  },
  {
    versiculo: "Él da esfuerzo al cansado, y multiplica las fuerzas al que no tiene ningunas.",
    cita: "ISAÍAS 40:29",
    categoria: "Fortaleza"
  },
  {
    versiculo: "Dios es el que me ciñe de fuerza, y hace perfecto mi camino.",
    cita: "SALMOS 18:32",
    categoria: "Fuerza / Fe"
  },
  {
    versiculo: "Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias.",
    cita: "FILIPENSES 4:6",
    categoria: "Paz"
  },
  {
    versiculo: "Sino que golpeo mi cuerpo, y lo pongo en servidumbre, no sea que habiendo sido heraldo para otros, yo mismo venga a ser eliminado.",
    cita: "1 CORINTIOS 9:27",
    categoria: "Disciplina"
  },
  {
    versiculo: "Mas gracias sean dadas a Dios, que nos da la victoria por medio de nuestro Señor Jesucristo.",
    cita: "1 CORINTIOS 15:57",
    categoria: "Victoria"
  },
  {
    versiculo: "Antes, en todas estas cosas somos más que vencedores por medio de aquel que nos amó.",
    cita: "ROMANOS 8:37",
    categoria: "Victoria"
  },
  {
    versiculo: "Echando toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros.",
    cita: "1 PEDRO 5:7",
    categoria: "Paz"
  }
];

export const FONDO_ESTILOS = [
  { id: 'carbon', name: '🖤 Negro Carbón', bgClass: 'bg-[#05070a]' },
  { id: 'diosmasgym', name: '⚜️ Cruz Diosmasgym', bgClass: 'bg-[#05070a]', watermark: '/logo-diosmasgym.png' },
  { id: 'juan614', name: '🤠 Juan 614', bgClass: 'bg-[#05070a]', watermark: '/logo-juan614-v2.png' },
  { id: 'dual', name: '⚔️ Diosmasgym × Juan 614', bgClass: 'bg-[#05070a]', isDual: true },
  { id: 'mando', name: '🛡️ Mando Ejecutivo', bgClass: 'bg-[#05070a]', watermark: '/sello-mando.png' },
  { id: 'metal', name: '⚡ Grano de Acero', bgClass: 'bg-gradient-to-b from-[#080b11] to-[#030406]', grain: true },
  { id: 'sangre', name: '🩸 Sangre Real', bgClass: 'bg-gradient-to-br from-[#1a0505] to-[#050000]', grain: true },
  { id: 'abismo', name: '🌊 Abismo Profundo', bgClass: 'bg-gradient-to-tr from-[#000a14] to-[#01152a]', grain: true },
  { id: 'oro_imperial', name: '👑 Oro Imperial', bgClass: 'bg-gradient-to-br from-[#141108] to-[#050402]', grain: true },
  { id: 'neon_cyber', name: '🟣 Neón Cyber', bgClass: 'bg-gradient-to-b from-[#0f0514] to-[#05010a]', grain: true },
  { id: 'bosque', name: '🌲 Bosque Oscuro', bgClass: 'bg-gradient-to-b from-[#051109] to-[#020503]', grain: true }
];
