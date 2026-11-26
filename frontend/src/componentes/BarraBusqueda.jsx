export default function BarraBusqueda({ valor, alCambiar }) {
  return (
    <input
      type="search"
      className="barra-busqueda"
      placeholder="Buscar: cartera, llaves, biblioteca…"
      value={valor}
      onChange={(e) => alCambiar(e.target.value)}
    />
  );
}