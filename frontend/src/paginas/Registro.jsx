import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSesion } from '../ProveedorSesion.jsx';

export default function Registro() {
  const { crearCuenta } = useSesion();
  const navegar = useNavigate();
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');

  async function enviar(evento) {
    evento.preventDefault();
    try {
      await crearCuenta(nombre, correo, contrasena);
      navegar('/');
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <form className="formulario" onSubmit={enviar}>
      <h1>Crear cuenta</h1>
      <label>Nombre
        <input required minLength={2} maxLength={50} value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </label>
      <label>Correo
        <input type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
      </label>
      <label>Contraseña (mínimo 8 caracteres)
        <input type="password" required minLength={8} maxLength={72} value={contrasena} onChange={(e) => setContrasena(e.target.value)} />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="boton">Crear cuenta</button>
      <p className="apagado">¿Ya tienes cuenta? <Link to="/ingresar">Inicia sesión</Link></p>
    </form>
  );
}