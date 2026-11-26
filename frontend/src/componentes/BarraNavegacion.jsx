import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useSesion } from '../ProveedorSesion.jsx';

export default function BarraNavegacion() {
  const { usuario, cerrarSesion } = useSesion();
  const navegar = useNavigate();

  return (
    <header className="barra-navegacion">
      <div className="contenedor barra-interior">
        <Link to="/" className="marca">Ubika</Link>
        <nav>
          <NavLink to="/" end>Inicio</NavLink>
          <NavLink to="/publicar">Publicar objeto</NavLink>
          {usuario && <NavLink to="/mis-publicaciones">Mis publicaciones</NavLink>}
          {usuario?.rol === 'ADMIN' && <NavLink to="/admin">Administrador</NavLink>}

          {usuario ? (
            <button className="enlace-boton" onClick={() => { cerrarSesion(); navegar('/'); }}>
              Cerrar sesión ({usuario.nombre})
            </button>
          ) : (
            <>
              <NavLink to="/ingresar">Iniciar sesión</NavLink>
              <NavLink to="/registro">Crear cuenta</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}