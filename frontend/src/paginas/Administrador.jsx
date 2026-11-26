import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { descartarReportes, eliminarObjeto, pedirPanelAdmin } from '../api.js';
import { ETIQUETA_TIPO, MOTIVOS_REPORTE, fechaRelativa } from '../constantes.js';

export default function Administrador() {
  const [panel, setPanel] = useState(null);
  const [error, setError] = useState('');

  const cargar = () => pedirPanelAdmin().then(setPanel).catch((e) => setError(e.message));

  useEffect(() => { cargar(); }, []);

  async function descartar(id) {
    try {
      await descartarReportes(id);
      await cargar(); // vuelve a pedir el panel para que la lista se actualice
    } catch (e) {
      setError(e.message);
    }
  }

  async function eliminar(id) {
    if (!confirm('¿Eliminar esta publicación? No se puede deshacer.')) return;
    try {
      await eliminarObjeto(id);
      await cargar();
    } catch (e) {
      setError(e.message);
    }
  }

  if (!panel) return error ? <p className="error">{error}</p> : <p>Cargando…</p>;

  return (
    <>
      <h1>Panel de administrador</h1>
      {error && <p className="error">{error}</p>}

      <h2>Publicaciones reportadas ({panel.reportadas.length})</h2>
      {panel.reportadas.length === 0 ? (
        <p className="vacio">No hay publicaciones reportadas.</p>
      ) : (
        <ul className="panel-lista">
          {panel.reportadas.map((o) => (
            <li key={o.id} className={`panel-fila tarjeta-${o.tipo.toLowerCase()}`}>
              <div>
                <span className="tarjeta-tipo">{ETIQUETA_TIPO[o.tipo]}</span>{' '}
                <span className="etiqueta-reporte">
                  {o.totalReportes === 1 ? '1 reporte' : `${o.totalReportes} reportes`}
                </span>
                <h3><Link to={`/objeto/${o.id}`}>{o.titulo}</Link></h3>
                <p className="apagado">Publicado por {o.publicadoPor}</p>
                <p className="apagado">
                  Motivos: {o.motivos.map((m) => `${MOTIVOS_REPORTE[m.motivo]} (${m.cantidad})`).join(', ')}
                </p>
              </div>
              <div className="acciones">
                <button className="boton-secundario" onClick={() => descartar(o.id)}>Descartar reportes</button>
                <button className="boton-peligro" onClick={() => eliminar(o.id)}>Eliminar</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2>Todas las publicaciones ({panel.todas.length})</h2>
      <ul className="panel-lista">
        {panel.todas.map((o) => (
          <li key={o.id} className={`panel-fila tarjeta-${o.tipo.toLowerCase()}`}>
            <div>
              <span className="tarjeta-tipo">
                {ETIQUETA_TIPO[o.tipo]}{o.estado === 'RESUELTO' && ' · Resuelto'}
              </span>
              <h3><Link to={`/objeto/${o.id}`}>{o.titulo}</Link></h3>
              <p className="apagado">{o.publicadoPor} · {fechaRelativa(o.fecha)}</p>
            </div>
            <button className="boton-peligro" onClick={() => eliminar(o.id)}>Eliminar</button>
          </li>
        ))}
      </ul>
    </>
  );
}