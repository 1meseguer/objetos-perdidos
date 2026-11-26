import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { describirFoto, publicarObjeto } from '../api.js';
import { useSesion } from '../ProveedorSesion.jsx';
import { CATEGORIAS, DONDE_ESTA, LUGARES } from '../constantes.js';

const TAMANO_MAXIMO = 5 * 1024 * 1024; // 5 MB, igual que en el backend

export default function Publicar() {
  const navegar = useNavigate();
  const { usuario } = useSesion();
  const [parametros] = useSearchParams(); // los botones de inicio mandan ?tipo=PERDIDO o ?tipo=ENCONTRADO

  const [tipo, setTipo] = useState(parametros.get('tipo') === 'ENCONTRADO' ? 'ENCONTRADO' : 'PERDIDO');
  const [lugar, setLugar] = useState(LUGARES[0]);
  const [vista, setVista] = useState(null); // vista previa de la foto
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  // La descripción ahora es un estado porque la IA también puede escribirla.
  const [descripcion, setDescripcion] = useState('');
  const [analizando, setAnalizando] = useState(false);
  const [avisoIa, setAvisoIa] = useState(false);
  const [errorIa, setErrorIa] = useState('');

  // Se usan refs (y no estados) porque las lee una función async que sigue viva
  // después de varios renders; un estado ahí tendría el valor viejo.
  const deIa = useRef(false);         // true si el texto actual lo puso la IA
  const solicitudActual = useRef(0);  // número de la última petición; las anteriores se ignoran
  const descripcionRef = useRef('');  // copia de la descripción para leerla dentro de pedirDescripcion
  descripcionRef.current = descripcion;

  // "en-CA" da el formato AAAA-MM-DD, y toma la fecha de TU zona horaria.
  const hoy = new Date().toLocaleDateString('en-CA');
  const esOtro = lugar === 'Otro';

  async function pedirDescripcion(archivo) {
    const numero = ++solicitudActual.current;
    setAnalizando(true);
    setErrorIa('');
    try {
      const texto = await describirFoto(archivo);
      if (numero !== solicitudActual.current) return; // la persona cambió de foto: respuesta vieja

      // Nunca pisamos lo que la persona escribió: solo rellenamos si está vacío
      // o si el texto anterior también lo puso la IA.
      if (descripcionRef.current.trim() === '' || deIa.current) {
        setDescripcion(texto);
        deIa.current = true;
        setAvisoIa(true);
      }
    } catch (e) {
      if (numero === solicitudActual.current) {
        setErrorIa(`No se pudo sugerir una descripción (${e.message}). Puedes escribirla tú.`);
      }
    } finally {
      if (numero === solicitudActual.current) setAnalizando(false);
    }
  }

  function cambiarFoto(evento) {
    const archivo = evento.target.files[0];
    if (vista) URL.revokeObjectURL(vista);

    solicitudActual.current++; // cancela cualquier análisis que siga en curso
    setAnalizando(false);
    setErrorIa('');

    if (archivo && archivo.size > TAMANO_MAXIMO) {
      setError('La foto pesa más de 5 MB. Elige otra.');
      evento.target.value = '';
      setVista(null);
      return;
    }
    setError('');
    setVista(archivo ? URL.createObjectURL(archivo) : null);

    if (archivo) {
      pedirDescripcion(archivo);
    } else if (deIa.current) {
      // Quitó la foto: el texto de la IA ya describe algo que no está.
      setDescripcion('');
      deIa.current = false;
      setAvisoIa(false);
    }
  }

  function cambiarDescripcion(evento) {
    setDescripcion(evento.target.value);
    deIa.current = false; // desde ahora el texto es de la persona
    setAvisoIa(false);
  }

  async function enviar(evento) {
    evento.preventDefault();
    setEnviando(true);
    setError('');
    try {
      // FormData toma todos los campos del formulario (por su atributo "name"), foto incluida.
      await publicarObjeto(new FormData(evento.target));
      navegar('/', { state: { aviso: 'Tu publicación quedó registrada.' } });
    } catch (e) {
      setError(e.message);
      setEnviando(false);
    }
  }

  return (
    <form className="formulario" onSubmit={enviar}>
      <h1>{tipo === 'PERDIDO' ? 'Publicar un objeto perdido' : 'Publicar un objeto encontrado'}</h1>

      <label>Foto (opcional, máximo 5 MB)
        <input
          name="imagen" type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={cambiarFoto}
        />
      </label>
      {vista && <img className="vista-previa" src={vista} alt="Vista previa de la foto" />}
      {!vista && (
        <p className="apagado pista">
          Con foto es más fácil que alguien reconozca el objeto. Si no tienes, descríbelo bien más abajo.
        </p>
      )}
      {tipo === 'ENCONTRADO' && (
        <p className="advertencia">
          Si el objeto tiene datos personales (tarjetas, credencial), no los muestres en la foto ni en la descripción.
        </p>
      )}

      <fieldset className="opciones-tipo">
        <legend>¿Qué pasó?</legend>
        <label className={tipo === 'PERDIDO' ? 'elegida' : ''}>
          <input type="radio" name="tipo" value="PERDIDO" checked={tipo === 'PERDIDO'} onChange={() => setTipo('PERDIDO')} />
          Perdí algo
        </label>
        <label className={tipo === 'ENCONTRADO' ? 'elegida' : ''}>
          <input type="radio" name="tipo" value="ENCONTRADO" checked={tipo === 'ENCONTRADO'} onChange={() => setTipo('ENCONTRADO')} />
          Encontré algo
        </label>
      </fieldset>

      <label>¿Qué objeto es?
        <input
          name="titulo" required minLength={3} maxLength={80}
          placeholder="Ej. Cartera negra de cuero"
        />
      </label>

      <label>Categoría
        <select name="categoria" required>
          {CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>

      <label>Lugar
        <select name="lugar" required value={lugar} onChange={(e) => setLugar(e.target.value)}>
          {LUGARES.map((l) => <option key={l}>{l}</option>)}
        </select>
      </label>

      <label>{esOtro ? '¿Cuál lugar?' : 'Más detalles del lugar (opcional)'}
        <input
          name="lugarDetalle" maxLength={120} required={esOtro}
          placeholder={esOtro ? 'Ej. Pasillo de ingeniería' : 'Ej. Segundo piso, junto a la entrada'}
        />
      </label>

      {tipo === 'ENCONTRADO' && (
        <label>¿Dónde está ahora?
          <select name="dondeEsta" required>
            {DONDE_ESTA.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
      )}

      <label>Fecha
        <input name="fecha" type="date" required max={hoy} defaultValue={hoy} />
      </label>

      <label>{vista ? 'Descripción (opcional)' : 'Descripción (obligatoria si no subes foto)'}
        <textarea
          name="descripcion" rows={3} maxLength={1000}
          required={!vista} minLength={vista ? undefined : 15}
          placeholder="Color, marca, señas particulares…"
          value={descripcion} onChange={cambiarDescripcion}
        />
      </label>
      {analizando && <p className="apagado pista">Analizando la foto…</p>}
      {avisoIa && (
        <p className="apagado pista">
          Descripción sugerida automáticamente. Revísala y corrígela si hace falta.
        </p>
      )}
      {errorIa && <p className="apagado pista">{errorIa}</p>}

      <label>Cómo contactarte (lo verán los usuarios con sesión)
        <input name="contacto" required defaultValue={usuario.correo} />
      </label>

      {error && <p className="error">{error}</p>}
      <button className="boton" disabled={enviando}>
        {enviando ? 'Publicando…' : 'Publicar'}
      </button>
    </form>
  );
}