import { useState } from 'react';

interface Props {
  saved: boolean;
  onToggle: () => void;
  name: string;
}

/** Botón «Guardar» de «Mi visita» (corazón). Se guarda solo en este dispositivo. */
export function FavoriteButton({ saved, onToggle, name }: Props) {
  const [announcement, setAnnouncement] = useState('');

  const handleClick = () => {
    setAnnouncement(saved ? `${name} quitado de Mi visita` : `${name} guardado en Mi visita`);
    onToggle();
  };

  return (
    <>
      <button
        type="button"
        className={`fav-btn${saved ? ' is-saved' : ''}`}
        aria-pressed={saved}
        aria-label={saved ? `Quitar ${name} de Mi visita` : `Guardar ${name} en Mi visita`}
        onClick={handleClick}
      >
        <span className="fav-btn__icon" aria-hidden="true">
          {saved ? '♥' : '♡'}
        </span>
        {saved ? 'Guardado' : 'Guardar'}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </>
  );
}
