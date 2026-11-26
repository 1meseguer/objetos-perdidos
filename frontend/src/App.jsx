import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useSesion } from './ProveedorSesion.jsx';
import BarraNavegacion from './componentes/BarraNavegacion.jsx';
import Inicio from './paginas/Inicio.jsx';
import Publicar from './paginas/Publicar.jsx';
import DetalleObjeto from './paginas/DetalleObjeto.jsx';
import Ingresar from './paginas/Ingresar.jsx';
import Registro from './paginas/Registro.jsx';
import MisPublicaciones from './paginas/MisPublicaciones.jsx';
import Administrador from './paginas/Administrador.jsx';

// Si no hay sesión, manda al login y recuerda a dónde quería ir.
function RutaProtegida({ children, soloAdmin = false }) {
  const { usuario } = useSesion();
  const ubicacion = useLocation();

    if (!usuario) return <Navigate to="/ingresar" replace state={{ desde: ubicacion.pathname + ubicacion.search }} />;
  if (soloAdmin && usuario.rol !== 'ADMIN') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <>
      <BarraNavegacion />
      <main className="contenedor">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/objeto/:id" element={<DetalleObjeto />} />
          <Route path="/ingresar" element={<Ingresar />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/publicar" element={<RutaProtegida><Publicar /></RutaProtegida>} />
          <Route path="/mis-publicaciones" element={<RutaProtegida><MisPublicaciones /></RutaProtegida>} />
          <Route path="/admin" element={<RutaProtegida soloAdmin><Administrador /></RutaProtegida>} />
          <Route path="*" element={<h1>Página no encontrada</h1>} />
        </Routes>
      </main>
    </>
  );
}