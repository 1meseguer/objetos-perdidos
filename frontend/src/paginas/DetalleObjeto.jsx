import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { eliminarObjeto, marcarResuelto, pedirContacto, pedirObjeto, reportarObjeto, urlImagen } from '../api.js';
import { useSesion } from '../ProveedorSesion.jsx';
import { ETIQUETA_TIPO, MOTIVOS_REPORTE, fechaRelativa, formatearFecha, textoLugar } from '../constantes.js';
import IconoCategoria from '../componentes/IconoCategoria.jsx';

export default function DetalleObjeto() {
  const { id } = useParams(); // el número de la dirección: /objeto/5
  const { usuario } = useSesion();
  const navegar = useNavigate();
  const [objeto, setObjeto] = useState(null);
  const [contacto, setContacto] = useState('');
  const [error, setError] = useState('');
  const [errorAccion, setErrorAccion] = useState('');

  // Reportar una publicación
  const [abrirReporte, setAbrirReporte] = useState(false);
  const [motivo, setMotivo] = useState('SPAM');
  const [avisoReporte, setAvisoReporte] = useState('');

  useEffect(() => {
    pedirObjeto(id).then(setObjeto).catch((e) => setError(e.message));
  }, [id]);

  const verContacto = () =>
    pedirContacto(id).then((d) => setContacto(d.contacto)).catch((e) => setErrorAccion(e.message));

  const resolver = () =>
    marcarResuelto(id)
      .then(() => setObjeto({ ...objeto, estado: 'RESUELTO' }))
      .catch((e) => setErrorAccion(e.message));

  async function eliminar() {
    if (!confirm('¿Eliminar esta publicación? No se puede deshacer.')) return;
    try {
      await eliminarObjeto(id);
      navegar('/');
    } catch (e) {
      setErrorAccion(e.message);
    }
  }

  async function enviarReporte(evento) {
    evento.preventDefault();
    setErrorAccion('');
    try {
      await reportarObjeto(Number(id), motivo);
      setAbrirReporte(false);
      setAvisoReporte('Gracias. Un administrador revisará esta publicación.');
    } catch (e) {
      setErrorAccion(e.message); // por ejemplo: "Ya reportaste esta publicación"
      setAbrirReporte(false);
    }
  }

  if (error) return <p className="error">{error}</p>;
  if (!objeto) return <p>Cargando…</p>;

  const foto = urlImagen(objeto.urlImagen);
  const esDueno = usuario && usuario.id === objeto.usuarioId;
  // Los botones solo se muestran al dueño y al administrador. El backend también lo comprueba.
  const puedeGestionar = usuario && (esDueno || usuario.rol === 'ADMIN');
  // Reportar es para cualquier persona con sesión, menos para quien publicó.
  const puedeReportar = usuario && !esDueno;

  return (
    <>
      <p><Link to="/">← Volver al inicio</Link></p>

      <article className={`detalle tarjeta-${objeto.tipo.toLowerCase()}`}>
        {foto ? (
          <img className="detalle-foto" src={foto} alt={objeto.titulo} />
        ) : (
          <div className="detalle-foto sin-foto detalle-sin-foto">
            <IconoCategoria categoria={objeto.categoria} />
            <span>Sin foto</span>
          </div>
        )}

        <div>
          <span className="tarjeta-tipo">
            {ETIQUETA_TIPO[objeto.tipo]}{objeto.estado === 'RESUELTO' && ' · Resuelto'}
          </span>
          <h1>{objeto.titulo}</h1>
          {objeto.descripcion && <p>{objeto.descripcion}</p>}

          <dl>
            <dt>Categoría</dt><dd>{objeto.categoria}</dd>
            <dt>Lugar</dt><dd>{textoLugar(objeto)}</dd>
            <dt>Fecha</dt><dd>{formatearFecha(objeto.fecha)} ({fechaRelativa(objeto.fecha)})</dd>
            {objeto.dondeEsta && (
              <>
                <dt>¿Dónde está ahora?</dt><dd><strong>{objeto.dondeEsta}</strong></dd>
              </>
            )}
            <dt>Publicado por</dt><dd>{objeto.publicadoPor}</dd>
          </dl>

          {contacto ? (
            <p className="caja-contacto">Contacto: <strong>{contacto}</strong></p>
          ) : usuario ? (
            <button className="boton" onClick={verContacto}>Ver cómo contactar</button>
          ) : (
            <p className="apagado">
              <Link to="/ingresar" state={{ desde: `/objeto/${id}` }}>Inicia sesión</Link> para ver cómo contactar.
            </p>
          )}

          {avisoReporte && <p className="aviso">{avisoReporte}</p>}

          {puedeReportar && !avisoReporte && (
            abrirReporte ? (
              <form className="caja-reporte" onSubmit={enviarReporte}>
                <label>¿Por qué la reportas?
                  <select value={motivo} onChange={(e) => setMotivo(e.target.value)}>
                    {Object.entries(MOTIVOS_REPORTE).map(([clave, texto]) => (
                      <option key={clave} value={clave}>{texto}</option>
                    ))}
                  </select>
                </label>
                <div className="acciones">
                  <button className="boton">Enviar reporte</button>
                  <button type="button" className="boton-secundario" onClick={() => setAbrirReporte(false)}>
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <button className="boton-texto" onClick={() => { setErrorAccion(''); setAbrirReporte(true); }}>
                Reportar esta publicación
              </button>
            )
          )}

          {errorAccion && <p className="error">{errorAccion}</p>}

          {puedeGestionar && (
            <div className="acciones">
              {objeto.estado === 'ACTIVO' && (
                <button className="boton-secundario" onClick={resolver}>Marcar como resuelto</button>
              )}
              <button className="boton-peligro" onClick={eliminar}>Eliminar</button>
            </div>
          )}
        </div>
      </article>
    </>
  );
}