import { useState } from 'react';

interface Props {
  title: string;
  url?: string;
  className?: string;
}

export function ShareButton({ title, url, className = 'btn btn--secondary' }: Props) {
  const [feedback, setFeedback] = useState<string | null>(null);

  const share = async () => {
    const href = url ?? window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url: href });
        setFeedback('Enlace compartido');
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(href);
      setFeedback('Enlace copiado');
    } catch {
      setFeedback('No se pudo copiar el enlace');
    }
  };

  return (
    <span className="share-btn">
      <button type="button" className={className} onClick={() => void share()}>
        Compartir
      </button>
      {feedback ? (
        <span className="share-btn__feedback" role="status" aria-live="polite">
          {feedback}
        </span>
      ) : null}
    </span>
  );
}

export default ShareButton;
