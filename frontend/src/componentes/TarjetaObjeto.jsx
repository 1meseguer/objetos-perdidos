import { Link } from 'react-router-dom';
import { urlImagen } from '../api.js';
import { ETIQUETA_TIPO, fechaRelativa, textoLugar } from '../constantes.js';
import IconoCategoria from './IconoCategoria.jsx';

// Cada publicación se dibuja como una tarjeta que lleva a su página de detalle.
export default function TarjetaObjeto({ objeto }) {
  const foto = urlImagen(objeto.urlImagen);
  const resuelto = objeto.estado === 'RESUELTO';

  return (
    <Link
      to={`/objeto/${objeto.id}`}
      className={`tarjeta tarjeta-${objeto.tipo.toLowerCase()} ${resuelto ? 'tarjeta-resuelta' : ''}`}
    >
      <div className="tarjeta-foto">
        {foto ? (
          <img src={foto} alt={objeto.titulo} />
        ) : (
          <div className="sin-foto">
            <IconoCategoria categoria={objeto.categoria} />
            <span>Sin foto</span>
          </div>
        )}
      </div>
      <div className="tarjeta-cuerpo">
        <span className="tarjeta-tipo">
          {ETIQUETA_TIPO[objeto.tipo]}{resuelto && ' · Resuelto'}
        </span>
        <h3>{objeto.titulo}</h3>
        <p className="apagado">{textoLugar(objeto)}</p>
        <p className="apagado">{fechaRelativa(objeto.fecha)}</p>
        {objeto.dondeEsta && <p className="tarjeta-donde">{objeto.dondeEsta}</p>}
      </div>
    </Link>
  );
}