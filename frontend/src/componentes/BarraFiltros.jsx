import { CATEGORIAS, LUGARES } from '../constantes.js';

const TIPOS = [
  { valor: '', texto: 'Todos' },
  { valor: 'PERDIDO', texto: 'Perdidos' },
  { valor: 'ENCONTRADO', texto: 'Encontrados' },
];

export default function BarraFiltros({
  tipo, categoria, lugar, alCambiarTipo, alCambiarCategoria, alCambiarLugar,
}) {
  return (
    <div className="barra-filtros">
      <div className="botones-tipo">
        {TIPOS.map((t) => (
          <button
            key={t.valor}
            className={tipo === t.valor ? 'activo' : ''}
            onClick={() => alCambiarTipo(t.valor)}
          >
            {t.texto}
          </button>
        ))}
      </div>

      <div className="selectores">
        <select value={categoria} onChange={(e) => alCambiarCategoria(e.target.value)} aria-label="Categoría">
          <option value="">Todas las categorías</option>
          {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <select value={lugar} onChange={(e) => alCambiarLugar(e.target.value)} aria-label="Lugar">
          <option value="">Todos los lugares</option>
          {LUGARES.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>
    </div>
  );
}