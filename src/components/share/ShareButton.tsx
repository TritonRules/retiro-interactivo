import { useEffect, useRef, useState } from 'react';

interface Props {
  title: string;
  url?: string;
  className?: string;
}

const FEEDBACK_TIMEOUT_MS = 3500;

function fallbackCopy(text: string): boolean {
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    const legacyDoc = document as unknown as { execCommand?: (cmd: string) => boolean };
    ok = Boolean(legacyDoc.execCommand?.('copy'));
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return ok;
}

export function ShareButton({ title, url, className = 'btn btn--secondary' }: Props) {
  const [feedback, setFeedback] = useState<{ text: string; state: 'ok' | 'error' } | null>(null);
  const timerRef = useRef<number | null>(null);

  const showFeedback = (text: string, state: 'ok' | 'error') => {
    setFeedback({ text, state });
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setFeedback(null);
      timerRef.current = null;
    }, FEEDBACK_TIMEOUT_MS);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const share = async () => {
    const href = url ?? window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url: href });
        showFeedback('Enlace compartido', 'ok');
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(href);
        showFeedback('Enlace copiado', 'ok');
        return;
      }
    } catch {
      // Fallback below
    }
    if (fallbackCopy(href)) {
      showFeedback('Enlace copiado', 'ok');
    } else {
      showFeedback('No se pudo copiar el enlace', 'error');
    }
  };

  return (
    <span className="share-btn">
      <button type="button" className={className} onClick={() => void share()}>
        {feedback?.state === 'ok' ? '✓ Copiado' : 'Compartir'}
      </button>
      <span
        className="share-btn__feedback"
        data-state={feedback?.state}
        role="status"
        aria-live="polite"
      >
        {feedback ? feedback.text : ''}
      </span>
    </span>
  );
}

export default ShareButton;
