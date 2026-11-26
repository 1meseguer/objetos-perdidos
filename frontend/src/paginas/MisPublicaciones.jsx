import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { pedirMisObjetos } from '../api.js';
import TarjetaObjeto from '../componentes/TarjetaObjeto.jsx';

export default function MisPublicaciones() {
  const [objetos, setObjetos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    pedirMisObjetos().then(setObjetos).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!objetos) return <p>Cargando…</p>;

  return (
    <>
      <h1>Mis publicaciones</h1>
      {objetos.length === 0 ? (
        <p className="vacio">
          Aún no has publicado nada. <Link to="/publicar">Publica tu primer objeto</Link>.
        </p>
      ) : (
        <div className="grid">
          {objetos.map((o) => <TarjetaObjeto key={o.id} objeto={o} />)}
        </div>
      )}
    </>
  );
}