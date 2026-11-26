import { createContext, useContext, useEffect, useState } from 'react';
import { iniciarSesion, pedirUsuarioActual, registrarse } from './api.js';

// Un "contexto" es un dato global de React: aquí guardamos quién tiene la sesión iniciada.
const ContextoSesion = createContext(null);

export function ProveedorSesion({ children }) {
  const [usuario, setUsuario] = useState(() => {
    try { return JSON.parse(localStorage.getItem('usuario')); } catch { return null; }
  });

  function guardarSesion({ token, usuario }) {
    localStorage.setItem('token', token);
    localStorage.setItem('usuario', JSON.stringify(usuario));
    setUsuario(usuario);
  }

  function cerrarSesion() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    setUsuario(null);
  }

  // Al abrir la página, comprueba que el token guardado siga siendo válido.
  // Solo cierra la sesión si el backend responde 401 (si está apagado, no).
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    pedirUsuarioActual()
      .then((u) => { setUsuario(u); localStorage.setItem('usuario', JSON.stringify(u)); })
      .catch((e) => { if (e.estado === 401) cerrarSesion(); });
  }, []);

  const entrar = async (correo, contrasena) =>
    guardarSesion(await iniciarSesion({ correo, contrasena }));
  const crearCuenta = async (nombre, correo, contrasena) =>
    guardarSesion(await registrarse({ nombre, correo, contrasena }));

  return (
    <ContextoSesion.Provider value={{ usuario, entrar, crearCuenta, cerrarSesion }}>
      {children}
    </ContextoSesion.Provider>
  );
}

export const useSesion = () => useContext(ContextoSesion);