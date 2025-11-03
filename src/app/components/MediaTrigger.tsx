'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type Provider = 'spotify';

type TriggerProps = {
  children: React.ReactNode;
  title?: string;
  provider?: Provider;
  id?: string;
  url?: string;      // si quieres pasar el src completo del iframe
  params?: string;   // p.ej. "utm_source=generator&theme=0"
  className?: string;
};

type BubbleState = {
  top: number; left: number; src: string; title: string;
};

function buildEmbedSrc({ provider, id, url, params }: {provider?: Provider; id?: string; url?: string; params?: string}) {
  if (url) return url;
  if (!provider || !id) return '';
  const qs = params ? `?${params}` : '';
  if (provider === 'spotify') {
    const base = `https://open.spotify.com/embed/track/${id}`;
    return qs ? `${base}${qs}` : `${base}?utm_source=generator`;
  }
  return '';
}

function escapeHtml(str: string) {
  const map: Record<string,string> = { 
    '&': '&amp;', 
    '<': '&lt;', 
    '>': '&gt;', 
    '"': '&quot;', 
    "'": '&#39;' 
  };
  return String(str).replace(/[&<>"']/g, (ch) => map[ch]);
}

export const MediaTrigger: React.FC<TriggerProps> = ({ children, title, provider, id, url, params, className }) => {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const [bubble, setBubble] = useState<BubbleState | null>(null);
  const [fallback, setFallback] = useState<string | null>(null);

  // Solo cerrar cuando se hace clic fuera
  useEffect(() => {
    if (!bubble) return;
    function onClick(e: MouseEvent) {
      const bubbleEl = document.getElementById('media-bubble');
      const t = e.target as HTMLElement | null;
      const inside = !!(bubbleEl && t && bubbleEl.contains(t));
      const isTrigger = !!(t && spanRef.current && (t === spanRef.current || spanRef.current.contains(t)));
      if (!inside && !isTrigger) {
        setBubble(null);
      }
    }
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true } as any);
  }, [bubble]);

  function open() {
    // evita abrir si hay selección de texto (para copiar)
    const selection = window.getSelection();
    if (selection && String(selection).length > 0) return;

    const src = buildEmbedSrc({ provider, id, url, params });
    if (!src) return;

    // fallback link por si falla el embed
    let fb = '';
    if (!url && provider === 'spotify' && id) fb = `https://open.spotify.com/track/${id}`;
    setFallback(fb);

    setBubble({ top: 0, left: 0, src, title: title || String(children).trim() });
  }

  return (
    <>
      <span ref={spanRef} className={`trigger ${className ?? ''}`} onClick={open}>
        {children}
      </span>

      {bubble && createPortal(
        <div
          id="media-bubble"
          className="bubble"
          role="dialog"
          aria-label="Reproductor de canción"
          style={{ 
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="bubble-header">
            <div
              className="bubble-title"
              dangerouslySetInnerHTML={{ __html: escapeHtml(bubble.title) }}
            />
            <button className="bubble-close" onClick={() => setBubble(null)} title="Cerrar" aria-label="Cerrar">✕</button>
          </div>

          <EmbedWithFallback src={bubble.src} fallbackLink={fallback} />
        </div>,
        document.body
      )}
    </>
  );
};

const EmbedWithFallback: React.FC<{ src: string; fallbackLink?: string | null }> = ({ src, fallbackLink }) => {
  const [failed, setFailed] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    let loaded = false;
    const timer = setTimeout(() => {
      if (!loaded) {
        console.warn('Spotify iframe no cargó en 3.5s, mostrando fallback');
        setFailed(true);
      }
    }, 3500);

    const handleLoad = () => {
      loaded = true;
      clearTimeout(timer);
    };

    const iframe = iframeRef.current;
    if (iframe) {
      iframe.addEventListener('load', handleLoad);
    }

    return () => {
      clearTimeout(timer);
      if (iframe) {
        iframe.removeEventListener('load', handleLoad);
      }
    };
  }, [src]);

  if (failed) {
    return (
      <div className="player-fallback">
        <div style={{ padding: 10, fontSize: '.92rem', color: '#c9cfdd' }}>
          No se pudo cargar el reproductor de Spotify.
          {fallbackLink ? (
            <>
              {' '}
              <a 
                href={fallbackLink} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ color: '#7c9cff' }}
              >
                Abrir en Spotify
              </a>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <iframe
      ref={iframeRef}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      loading="lazy"
      src={src}
      title="Reproductor de Spotify"
      sandbox="allow-same-origin allow-scripts allow-presentation allow-popups allow-popups-to-escape-sandbox"
    />
  );
};
