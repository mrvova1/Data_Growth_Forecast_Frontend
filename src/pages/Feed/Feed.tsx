import { useEffect, useState } from 'react';
import type { SyntheticEvent } from 'react';
import { Alert, Button, Spinner } from 'react-bootstrap';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { fetchGrowthFactorFeed, toggleGrowthFactorLike } from '@/entities/GrowthFactor/model/slice';
import { useAppDispatch, useAppSelector } from '@/shared/redux/hooks';
import { DEFAULT_VIDEO, getImageSource, getVideoSource } from '@/shared/utils/media';

export default function FeedPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const returnTo = (location.state as { returnTo?: string } | null)?.returnTo ?? '/tile';
  const { isAuthenticated } = useAppSelector((state) => state.user);
  const { activeFeed, loadingCount, error } = useAppSelector((state) => state.growthFactors);
  const loading = loadingCount > 0;
  const [expanded, setExpanded] = useState(false);
  const [videoFallbackFailed, setVideoFallbackFailed] = useState(false);
  const numericId = id === undefined ? undefined : Number(id);

  useEffect(() => {
    if (numericId !== undefined && (!Number.isInteger(numericId) || numericId <= 0)) {
      navigate('/tile', { replace: true });
      return;
    }
    void dispatch(fetchGrowthFactorFeed({ id: numericId, isAuthenticated }));
  }, [dispatch, id, isAuthenticated, navigate, numericId]);

  useEffect(() => {
    setExpanded(false);
    setVideoFallbackFailed(false);
  }, [id, activeFeed?.id]);

  const current = activeFeed && (numericId === undefined || activeFeed.id === numericId)
    ? activeFeed
    : null;

  const goNext = async () => {
    if (!current) return;
    try {
      const next = await dispatch(fetchGrowthFactorFeed({ id: current.id, next: true, isAuthenticated })).unwrap();
      if (next) navigate(`/feed/${next.id}`, { state: location.state });
    } catch { /* the request error remains visible in Redux */ }
  };

  const handleLike = () => {
    if (!current || !isAuthenticated || loading) return;
    void dispatch(toggleGrowthFactorLike({ id: current.id, like: current.is_liked ? 0 : 1, isAuthenticated }));
  };

  const handleVideoError = (event: SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget;
    if (video.dataset.fallbackApplied !== 'true') {
      video.dataset.fallbackApplied = 'true';
      video.src = DEFAULT_VIDEO;
      video.load();
      return;
    }
    setVideoFallbackFailed(true);
  };

  if (loading && !current) return <div className="state-screen"><Spinner animation="border" /><span>Загружаем факторы…</span></div>;
  if (error && !current) return <Alert variant="danger">{error}</Alert>;
  if (!current) return <Alert variant="secondary">Опубликованных факторов пока нет.</Alert>;

  return (
    <section className="feed-page">
      <div className="page-heading page-heading--feed">
        <div><div className="eyebrow">ФАКТОРЫ РОСТА ОБЪЁМА ДАННЫХ</div><h1>{id ? 'Подробнее о факторе' : 'Лента'}</h1></div>
        <span className="counter-pill">ID {current.id}</span>
      </div>
      {error && <Alert variant="danger" className="py-2">{error}</Alert>}
      {id && <Button variant="outline-light" className="feed-back-button" onClick={() => navigate(returnTo)}>← Назад к плитке</Button>}
      <article className="feed-card">
        {videoFallbackFailed ? (
          <img className="feed-card__video feed-card__fallback-image" src={getImageSource(current.image_url)} alt={current.growth_factor_name} />
        ) : (
          <video key={current.id} className="feed-card__video" autoPlay loop muted playsInline controls poster={getImageSource(current.image_url)} src={getVideoSource(current.video_url)} onError={handleVideoError} />
        )}
        <div className="feed-card__shade" />
        <div className="feed-card__topline">
          <span>ФАКТОР РОСТА</span>
          <Button variant="link" className="feed-like" disabled={!isAuthenticated || loading} onClick={handleLike} title={isAuthenticated ? 'Поставить или убрать лайк' : 'Войдите, чтобы оценить фактор'}>
            {current.is_liked ? '♥' : '♡'} {current.likes_count}
          </Button>
        </div>
        <div className="feed-card__content">
          <div className="feed-card__description-block">
            <h2>{current.growth_factor_name}</h2>
            <p className={expanded ? 'description-text description-text--expanded' : 'description-text'}>{current.growth_factor_description || 'Описание отсутствует.'}</p>
            <Button variant="link" className="description-toggle" onClick={() => setExpanded((value) => !value)}>{expanded ? 'Скрыть' : 'Читать далее'}</Button>
          </div>
          <div className="feed-card__stats">
            <div><span>РОСТ</span><strong>×{current.growth_coefficient?.toFixed(2) ?? '—'}</strong></div>
            <div><span>ВЛИЯНИЕ</span><strong>×{current.storage_impact_coefficient?.toFixed(2) ?? '—'}</strong></div>
          </div>
        </div>
        <Button variant="light" className="feed-next-button" onClick={() => void goNext()} disabled={loading} aria-label="Следующий фактор" title="Следующий фактор">
          <span className="feed-next-button__arrow" aria-hidden="true">→</span><span className="feed-next-button__label">Далее</span>
        </Button>
      </article>
      {!isAuthenticated && <p className="guest-hint">Для лайков, удаления и добавления факторов войдите в систему.</p>}
    </section>
  );
}
