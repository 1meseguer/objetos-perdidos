import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { pedirObjetos } from '../api.js';
import BarraBusqueda from '../componentes/BarraBusqueda.jsx';
import BarraFiltros from '../componentes/BarraFiltros.jsx';
import TarjetaObjeto from '../componentes/TarjetaObjeto.jsx';

export default function Inicio() {
  const { state } = useLocation();
  const [objetos, setObjetos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [tipo, setTipo] = useState('');
  const [categoria, setCategoria] = useState('');
  const [lugar, setLugar] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // Cada vez que cambia un filtro se vuelve a pedir la lista al backend.
  // El temporizador espera 300 ms después de la última tecla para no
  // hacer una petición por cada letra que se escribe.
  useEffect(() => {
    const temporizador = setTimeout(() => {
      setCargando(true);
      pedirObjetos({ busqueda, tipo, categoria, lugar })
        .then((datos) => { setObjetos(datos); setError(''); })
        .catch((e) => setError(e.message))
        .finally(() => setCargando(false));
    }, 300);

    return () => clearTimeout(temporizador);
  }, [busqueda, tipo, categoria, lugar]);

  return (
    <>
      {state?.aviso && <p className="aviso">{state.aviso}</p>}

      <section className="presentacion">
        <h1>¿Qué pasó?</h1>
        <div className="botones-accion">
          <Link to="/publicar?tipo=PERDIDO" className="boton-grande boton-perdi">Perdí algo</Link>
          <Link to="/publicar?tipo=ENCONTRADO" className="boton-grande boton-encontre">Encontré algo</Link>
        </div>
        <p className="apagado">Si perdiste algo, busca primero aquí abajo: quizá ya lo encontraron.</p>
      </section>

      <BarraBusqueda valor={busqueda} alCambiar={setBusqueda} />
      <BarraFiltros
        tipo={tipo}
        categoria={categoria}
        lugar={lugar}
        alCambiarTipo={setTipo}
        alCambiarCategoria={setCategoria}
        alCambiarLugar={setLugar}
      />

      {error && <p className="error">{error}</p>}
      {cargando ? (
        <p>Cargando…</p>
      ) : objetos.length === 0 ? (
        <p className="vacio">No hay objetos con estos filtros.</p>
      ) : (
        <>
          <p className="apagado contador">{objetos.length} {objetos.length === 1 ? 'publicación' : 'publicaciones'}</p>
          <div className="grid">
            {objetos.map((o) => <TarjetaObjeto key={o.id} objeto={o} />)}
          </div>
        </>
      )}
    </>
  );
}