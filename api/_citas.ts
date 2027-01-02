// Los versículos guardan la cita en mayúsculas: "1 CORINTIOS 9:27" pasa a "1 Corintios 9:27"
export const citaNormal = (cita: string): string => cita.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
