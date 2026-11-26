import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSesion } from '../ProveedorSesion.jsx';

export default function Ingresar() {
  const { entrar } = useSesion();
  const navegar = useNavigate();
  const { state } = useLocation();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');

  async function enviar(evento) {
    evento.preventDefault();
    try {
      await entrar(correo, contrasena);
      navegar(state?.desde || '/'); // vuelve a la página que quería visitar
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <form className="formulario" onSubmit={enviar}>
      <h1>Iniciar sesión</h1>
      {state?.desde && <p className="aviso">Inicia sesión para continuar.</p>}
      <label>Correo
        <input type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
      </label>
      <label>Contraseña
        <input type="password" required value={contrasena} onChange={(e) => setContrasena(e.target.value)} />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="boton">Entrar</button>
      <p className="apagado">¿No tienes cuenta? <Link to="/registro">Créala aquí</Link></p>
    </form>
  );
}