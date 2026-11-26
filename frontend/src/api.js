export const URL_API = 'http://localhost:3000';

// Función común: hace la petición, envía el token si hay sesión y
// convierte los errores del backend en un mensaje legible.
async function pedir(ruta, { metodo = 'GET', cuerpo, formulario } = {}) {
  const cabeceras = {};
  const token = localStorage.getItem('token');
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  const opciones = { method: metodo, headers: cabeceras };
  if (formulario) {
    opciones.body = formulario; // el navegador pone solo el Content-Type
  } else if (cuerpo) {
    cabeceras['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(cuerpo);
  }

  const respuesta = await fetch(URL_API + ruta, opciones);
  const datos = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const mensaje = datos?.message;
    const error = new Error(Array.isArray(mensaje) ? mensaje.join('. ') : mensaje || 'Ocurrió un error');
    error.estado = respuesta.status;
    throw error;
  }
  return datos;
}

// Objetos

export function pedirObjetos(filtros) {
  const parametros = new URLSearchParams();
  Object.entries(filtros).forEach(([clave, valor]) => {
    if (valor) parametros.set(clave, valor);
  });
  return pedir(`/objetos?${parametros}`);
}
export const pedirObjeto = (id) => pedir(`/objetos/${id}`);
export const pedirMisObjetos = () => pedir('/objetos/mias');
export const pedirContacto = (id) => pedir(`/objetos/${id}/contacto`);
export const publicarObjeto = (formulario) => pedir('/objetos', { metodo: 'POST', formulario });
// Pide a la IA (vía el backend) una descripción de la foto. Devuelve solo el texto.
export async function describirFoto(archivo) {
  const formulario = new FormData();
  formulario.append('imagen', archivo); // el backend espera el campo "imagen"
  const datos = await pedir('/objetos/describir-foto', { metodo: 'POST', formulario });
  return datos.descripcion;
}
export const marcarResuelto = (id) => pedir(`/objetos/${id}/resolver`, { metodo: 'PATCH' });
export const eliminarObjeto = (id) => pedir(`/objetos/${id}`, { metodo: 'DELETE' });
// Reportes (el panel y descartar son solo para el administrador)
export const reportarObjeto = (objetoId, motivo) =>
  pedir('/reportes', { metodo: 'POST', cuerpo: { objetoId, motivo } });
export const pedirPanelAdmin = () => pedir('/reportes');
export const descartarReportes = (objetoId) => pedir(`/reportes/${objetoId}`, { metodo: 'DELETE' });

// Cuentas
export const registrarse = (datos) => pedir('/autenticacion/registro', { metodo: 'POST', cuerpo: datos });
export const iniciarSesion = (datos) => pedir('/autenticacion/login', { metodo: 'POST', cuerpo: datos });
export const pedirUsuarioActual = () => pedir('/autenticacion/yo');

// Las fotos llegan como "/uploads/abc.jpg": hay que anteponer la dirección del backend.
export const urlImagen = (ruta) => (ruta ? URL_API + ruta : null);