import { FavoriteButton } from './FavoriteButton';
import { useFavorites } from '../../utils/useFavorites';
import type { FavoriteKind } from '../../utils/favorites';

interface Props {
  kind: FavoriteKind;
  id: string;
  name: string;
}

/** Isla «Guardar» para páginas estáticas de lugar o evento. */
export default function SaveTargetButton({ kind, id, name }: Props) {
  const favorites = useFavorites();
  if (!favorites.loaded) {
    return (
      <button type="button" className="fav-btn" disabled>
        Guardar
      </button>
    );
  }
  return (
    <FavoriteButton
      saved={favorites.isFavorite(kind, id)}
      onToggle={() => favorites.toggle(kind, id)}
      name={name}
    />
  );
}
