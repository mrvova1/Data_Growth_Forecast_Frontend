import { Button, Card } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import type { Service } from '../types/service';
import { getImageSource } from '../utils/media';

export interface ServiceCardProps {
  service: Service;
  canManage?: boolean;
  busy?: boolean;
  onDelete?: (service: Service) => void;
}

export function ServiceCard({ service, canManage = false, busy = false, onDelete }: ServiceCardProps) {
  const imageSource = getImageSource(service.image_url);
  return (
    <Card className="service-card h-100">
      <Link to={`/feed/${service.id}`} state={{ returnTo: '/tile' }} className="service-card__link text-decoration-none" aria-label={`Подробнее: ${service.growth_factor_name}`} >
        <div className="service-card__image-wrap">
          <Card.Img
            variant="top"
            src={imageSource}
            alt={service.growth_factor_name}
            className="service-card__image"
            onError={(event) => {
              const image = event.currentTarget;
              if (image.dataset.fallbackApplied === 'true') return;
              image.dataset.fallbackApplied = 'true';
              image.src = getImageSource(null);
            }}
          />
        </div>
        <Card.Body className="service-card__body">
          <div className="service-card__meta">
            ♡ {service.likes_count} · {service.created_at ? new Date(service.created_at).toLocaleDateString('ru-RU') : 'дата не указана'}
          </div>
          <Card.Title className="service-card__title">{service.growth_factor_name}</Card.Title>
          <div className="service-card__metrics">
            <div><span>РОСТ</span><strong>×{service.growth_coefficient?.toFixed(2) ?? '—'}</strong></div>
            <div><span>ВЛИЯНИЕ</span><strong>×{service.storage_impact_coefficient?.toFixed(2) ?? '—'}</strong></div>
          </div>
          <span className="service-card__details">Подробнее <span aria-hidden="true">→</span></span>
        </Card.Body>
      </Link>
      {canManage && service.is_creator === 1 && (
        <div className="service-card__actions">
          <Button size="sm" variant="outline-danger" disabled={busy} onClick={() => onDelete?.(service)}>
            Удалить
          </Button>
        </div>
      )}
    </Card>
  );
}
