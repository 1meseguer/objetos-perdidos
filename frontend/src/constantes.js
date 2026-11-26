export const CATEGORIAS = [
  'Electrónicos', 'Documentos', 'Llaves', 'Ropa', 'Mochilas y bolsas', 'Otros',
];

// Debe ser igual a backend/src/objetos/lugares.ts. "Otro" va al final.
export const LUGARES = [
  'Biblioteca',
  'Cafetería',
  'Edificio E1',
  'Edificio E55',
  'Laboratorio',
  'Canchas',
  'Gimnasio',
  'Estacionamiento',
  'Áreas verdes',
  'Otro',
];

export const DONDE_ESTA = [
  'Lo tengo yo', 'Lo entregué en dirección', 'Lo dejé donde lo encontré',
];

export const ETIQUETA_TIPO = { PERDIDO: 'Perdido', ENCONTRADO: 'Encontrado' };

// "2026-11-24" -> "24 de noviembre de 2026"
export function formatearFecha(fecha) {
  return new Date(`${fecha}T00:00:00`).toLocaleDateString('es-MX', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
}

// "2026-11-24" -> "hoy", "ayer", "hace 3 días", "hace 2 semanas"…
export function fechaRelativa(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const dias = Math.round((hoy - new Date(anio, mes - 1, dia)) / 86400000);

  if (dias < 0) return formatearFecha(fecha); // fecha futura: se muestra completa
  if (dias === 0) return 'hoy';
  if (dias === 1) return 'ayer';
  if (dias < 7) return `hace ${dias} días`;
  if (dias < 30) {
    const semanas = Math.floor(dias / 7);
    return semanas === 1 ? 'hace 1 semana' : `hace ${semanas} semanas`;
  }
  const meses = Math.floor(dias / 30);
  return meses === 1 ? 'hace 1 mes' : `hace ${meses} meses`;
}

// "Biblioteca · Segundo piso". Si eligió "Otro", solo se muestra el detalle.
export function textoLugar(objeto) {
  if (objeto.lugar === 'Otro') return objeto.lugarDetalle;
  return objeto.lugarDetalle ? `${objeto.lugar} · ${objeto.lugarDetalle}` : objeto.lugar;
}

// Debe ser igual a backend/src/reportes/motivos.ts (las claves) y al CHECK de esquema.sql.
export const MOTIVOS_REPORTE = {
  SPAM: 'Spam o publicidad',
  INAPROPIADO: 'Contenido inapropiado',
  DATOS_PERSONALES: 'Muestra datos personales',
  OTRO: 'Otro motivo',
};