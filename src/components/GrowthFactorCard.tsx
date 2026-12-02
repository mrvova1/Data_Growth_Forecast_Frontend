import { Button, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import type { GrowthFactor } from '@/entities/GrowthFactor/types';
import { getImageSource } from '@/shared/utils/media';

export interface GrowthFactorCardProps {
  growthFactor: GrowthFactor;
  canManage?: boolean;
  busy?: boolean;
  onDelete?: (growthFactor: GrowthFactor) => void;
}

export function GrowthFactorCard({ growthFactor, canManage = false, busy = false, onDelete }: GrowthFactorCardProps) {
  return (
    <Card className="growth-factor-card h-100">
      <Link to={`/feed/${growthFactor.id}`} state={{ returnTo: '/tile' }} className="growth-factor-card__link text-decoration-none" aria-label={`Подробнее: ${growthFactor.growth_factor_name}`}>
        <div className="growth-factor-card__image-wrap">
          <Card.Img
            variant="top"
            src={getImageSource(growthFactor.image_url)}
            alt={growthFactor.growth_factor_name}
            className="growth-factor-card__image"
            onError={(event) => {
              const image = event.currentTarget;
              if (image.dataset.fallbackApplied === 'true') return;
              image.dataset.fallbackApplied = 'true';
              image.src = getImageSource(null);
            }}
          />
        </div>
        <Card.Body className="growth-factor-card__body">
          <div className="growth-factor-card__meta">♡ {growthFactor.likes_count} · {growthFactor.created_at ? new Date(growthFactor.created_at).toLocaleDateString('ru-RU') : 'дата не указана'}</div>
          <Card.Title className="growth-factor-card__title">{growthFactor.growth_factor_name}</Card.Title>
          <div className="growth-factor-card__metrics">
            <div><span>РОСТ</span><strong>×{growthFactor.growth_coefficient?.toFixed(2) ?? '—'}</strong></div>
            <div><span>ВЛИЯНИЕ</span><strong>×{growthFactor.storage_impact_coefficient?.toFixed(2) ?? '—'}</strong></div>
          </div>
          <span className="growth-factor-card__details">Подробнее <span aria-hidden="true">→</span></span>
        </Card.Body>
      </Link>
      {canManage && growthFactor.is_creator === 1 && (
        <div className="growth-factor-card__actions">
          <Button size="sm" variant="outline-danger" disabled={busy} onClick={() => onDelete?.(growthFactor)}>Удалить</Button>
        </div>
      )}
    </Card>
  );
}
