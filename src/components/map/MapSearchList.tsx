export interface MapListItem {
  kind: 'place' | 'service' | 'event';
  id: string;
  name: string;
  label: string;
}

interface Props {
  query: string;
  onQueryChange: (value: string) => void;
  listOpen: boolean;
  onToggleList: () => void;
  items: MapListItem[];
  selectedId: string | null;
  onSelect: (item: MapListItem) => void;
}

export function MapSearchList({
  query,
  onQueryChange,
  listOpen,
  onToggleList,
  items,
  selectedId,
  onSelect,
}: Props) {
  return (
    <div className="mapa-search">
      <label className="mapa-search__label">
        <span className="sr-only">Buscar en el parque</span>
        <input
          type="search"
          className="mapa-search__input"
          value={query}
          placeholder="Buscar por nombre, categoría o etiqueta"
          autoComplete="off"
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </label>
      <button
        type="button"
        className="btn btn--secondary mapa-search__toggle"
        aria-pressed={listOpen}
        aria-controls="mapa-lista-puntos"
        onClick={onToggleList}
      >
        {listOpen ? 'Ocultar lista' : 'Ver lista'}
      </button>
      {listOpen ? (
        <div className="mapa-lista" id="mapa-lista-puntos">
          <p className="mapa-lista__count" aria-live="polite">
            {items.length} {items.length === 1 ? 'resultado' : 'resultados'}
          </p>
          {items.length === 0 ? (
            <p className="mapa-lista__empty">Ningún punto coincide con la búsqueda o el filtro.</p>
          ) : (
            <ul className="mapa-lista__items" role="listbox" aria-label="Lista de puntos del parque">
              {items.map((item) => {
                const selected = selectedId === `${item.kind}:${item.id}`;
                return (
                  <li key={`${item.kind}:${item.id}`} role="none">
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className={`mapa-lista__item${selected ? ' is-selected' : ''}`}
                      onClick={() => onSelect(item)}
                    >
                      <span className="mapa-lista__name">{item.name}</span>
                      <span className="mapa-lista__label">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
