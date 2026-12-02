import { Button, Form } from 'react-bootstrap';

export interface GrowthFactorFiltersProps {
  minGrowth: string;
  maxGrowth: string;
  disabled?: boolean;
  onMinGrowthChange: (value: string) => void;
  onMaxGrowthChange: (value: string) => void;
  onApply: () => void;
  onReset: () => void;
}

export function GrowthFactorFilters(props: GrowthFactorFiltersProps) {
  const min = Number(props.minGrowth || 1);
  const max = Number(props.maxGrowth || 2);
  return (
    <section className="filter-panel" aria-label="Фильтр по коэффициенту роста">
      <div className="filter-panel__heading">
        <div><div className="eyebrow">ФИЛЬТРАЦИЯ</div><h2>Коэффициент роста</h2></div>
        <Button variant="link" className="reset-filter" onClick={props.onReset} disabled={props.disabled}>Сбросить</Button>
      </div>
      <div className="filter-grid filter-grid--sliders">
        <Form.Group>
          <div className="range-heading"><Form.Label>Рост от</Form.Label><output>{min.toFixed(2)}</output></div>
          <Form.Range min="1" max="2" step="0.01" value={min} onChange={(event) => props.onMinGrowthChange(event.currentTarget.value)} disabled={props.disabled} aria-label="Минимальный коэффициент роста" />
        </Form.Group>
        <Form.Group>
          <div className="range-heading"><Form.Label>Рост до</Form.Label><output>{max.toFixed(2)}</output></div>
          <Form.Range min="1" max="2" step="0.01" value={max} onChange={(event) => props.onMaxGrowthChange(event.currentTarget.value)} disabled={props.disabled} aria-label="Максимальный коэффициент роста" />
        </Form.Group>
        <Button className="filter-search" variant="light" onClick={props.onApply} disabled={props.disabled} aria-label="Применить фильтр" title="Применить фильтр">⌕</Button>
      </div>
      <p className="filter-note">GET /api/growth-factors?growth_coefficient_min=…&amp;growth_coefficient_max=…</p>
    </section>
  );
}
