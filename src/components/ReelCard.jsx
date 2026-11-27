import { useEffect, useRef, useState } from 'react';

const stickyTop = () => (window.innerWidth <= 767 ? 60 : window.innerWidth <= 991 ? 80 : 100);

// Card de vídeos verticais (reels) com a mesma altura do card de área anterior.
// Cada vídeo começa parado; o play toca com som. Setas, bolinhas ou arrastar trocam de vídeo.
export default function ReelCard({ area, order }) {
  const cardRef = useRef(null);
  const videoRefs = useRef([]);
  const touchStart = useRef(null);
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hinted, setHinted] = useState(false);
  const reels = area.reels;
  const reel = reels[current];
  const total = reels.length;

  useEffect(() => {
    const card = cardRef.current;
    const previous = card?.previousElementSibling?.querySelector('.card-surface');
    if (!previous) return undefined;
    const sync = () => {
      card.style.setProperty('--reel-height', `${previous.offsetHeight}px`);
      // Preso pela base: o topo fica negativo quando o card é mais alto que a tela.
      card.style.setProperty('--reel-sticky-top', `${Math.min(stickyTop(), window.innerHeight - card.offsetHeight - 16)}px`);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(previous);
    observer.observe(card);
    window.addEventListener('resize', sync);
    return () => { observer.disconnect(); window.removeEventListener('resize', sync); };
  }, []);

  // Pausa o vídeo quando o card sai do topo (rolagem ou outro slide por cima).
  useEffect(() => {
    const card = cardRef.current;
    let frame = 0;
    const check = () => {
      frame = 0;
      const { top, bottom } = card.getBoundingClientRect();
      // No celular o card rola normalmente: pausa só quando o vídeo sai da tela.
      const visible = window.innerWidth <= 767
        ? bottom > 140 && top < window.innerHeight - 140
        : top <= stickyTop() + 4 && bottom > stickyTop() + 120;
      if (!visible) videoRefs.current.forEach(video => video && !video.paused && video.pause());
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check); };
    check();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  const goTo = index => {
    const next = (index + total) % total;
    if (next === current) return;
    videoRefs.current[current]?.pause();
    setPlaying(false);
    setHinted(true);
    setCurrent(next);
  };

  const togglePlay = () => {
    const video = videoRefs.current[current];
    if (video.paused) {
      video.muted = false;
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const onTouchStart = event => {
    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };
  const onTouchEnd = event => {
    if (!touchStart.current) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) goTo(current + (dx < 0 ? 1 : -1));
  };

  return (
    <article
      ref={cardRef}
      className="practice-card reel-card"
      role="listitem"
      style={{ '--order': order }}
      aria-roledescription="carrossel"
      aria-label={`Vídeos sobre ${area.title}`}
      onKeyDown={event => {
        if (event.key === 'ArrowRight') goTo(current + 1);
        if (event.key === 'ArrowLeft') goTo(current - 1);
      }}
    >
      <div className="card-surface reel-surface">
        <div className="reel-video-frame" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <div className="reel-track" style={{ transform: `translateX(-${current * 100}%)` }}>
            {reels.map((item, index) => (
              <video
                key={item.video}
                ref={element => { videoRefs.current[index] = element; }}
                src={`${item.video}#t=0.1`}
                playsInline
                preload="metadata"
                aria-label={item.title}
                aria-hidden={index !== current}
                tabIndex={-1}
                onClick={togglePlay}
                onPlay={() => index === current && setPlaying(true)}
                onPause={() => index === current && setPlaying(false)}
                onEnded={() => index === current && setPlaying(false)}
              />
            ))}
          </div>

          <button type="button" className={`reel-play${playing ? ' is-playing' : ''}`} onClick={togglePlay} aria-label={playing ? 'Pausar vídeo' : 'Assistir ao vídeo'}>
            {playing ? (
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L8.5 4.64A1 1 0 0 0 7 5.5z" /></svg>
            )}
          </button>

          {total > 1 && (
            <>
              <button type="button" className="reel-nav reel-nav-prev" onClick={() => goTo(current - 1)} aria-label="Vídeo anterior" hidden={current === 0}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
              </button>
              <button type="button" className={`reel-nav reel-nav-next${hinted ? '' : ' is-hinting'}`} onClick={() => goTo(current + 1)} aria-label="Próximo vídeo" hidden={current === total - 1}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
              </button>
              <div className="reel-dots">
                {reels.map((item, index) => (
                  <button key={item.video} type="button" className={index === current ? 'is-active' : ''} onClick={() => goTo(index)} aria-label={`Vídeo ${index + 1} de ${total}`} aria-current={index === current} />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="reel-body" key={current} aria-live="polite">
          {total > 1 && <span className="reel-counter">Vídeo {String(current + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>}
          <h2>{reel.title}</h2>
          {reel.paragraphs?.map(text => <p className="reel-intro" key={text}>{text}</p>)}
          {reel.points?.length > 0 && (
            <ul className="reel-points">
              {reel.points.map(point => <li key={point}>{point}</li>)}
            </ul>
          )}
          {reel.closing && <p className="reel-closing">{reel.closing}</p>}
          <a className="text-link" href={area.contactUrl} target="_blank" rel="noopener noreferrer">
            {area.contactLabel} <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </article>
  );
}
