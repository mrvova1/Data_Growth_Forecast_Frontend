import { useEffect, useMemo, useState } from 'react';
import { Alert, Spinner } from 'react-bootstrap';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setMinGrowth, setMaxGrowth, resetFilters } from '../store/filtersSlice';
import { deleteService, fetchServices } from '../store/servicesSlice';
import { ServiceCard } from '../components/ServiceCard';
import { ServiceFilters } from '../components/ServiceFilters';
import type { Service } from '../types/service';

export function TilePage() {
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const filters = useAppSelector((state) => state.serviceFilters);
  const { items, loadingCount, error, dataSource } = useAppSelector((state) => state.services);
  const [minDraft, setMinDraft] = useState(filters.minGrowth || '1');
  const [maxDraft, setMaxDraft] = useState(filters.maxGrowth || '2');
  const loading = loadingCount > 0;

  useEffect(() => {
    setMinDraft(filters.minGrowth || '1');
    setMaxDraft(filters.maxGrowth || '2');
  }, [filters.minGrowth, filters.maxGrowth]);

  useEffect(() => {
    void dispatch(fetchServices({ filters, isAuthenticated }));
  }, [dispatch, filters.minGrowth, filters.maxGrowth, isAuthenticated]);

  const filteredServices = useMemo(() => items.filter((service) => {
    const minOk = !filters.minGrowth || (service.growth_coefficient ?? 0) >= Number(filters.minGrowth);
    const maxOk = !filters.maxGrowth || (service.growth_coefficient ?? Number.POSITIVE_INFINITY) <= Number(filters.maxGrowth);
    return minOk && maxOk;
  }), [items, filters]);

  const remove = (service: Service) => {
    if (!window.confirm(`Логически удалить фактор «${service.growth_factor_name}»?`)) return;
    void dispatch(deleteService({ id: service.id, isAuthenticated }));
  };

  return (
    <section className="tile-page">
      <div className="page-heading">
        <div><div className="eyebrow">КАТАЛОГ ФАКТОРОВ РОСТА</div><h1>Плитка</h1></div>
        <span className="counter-pill">{filteredServices.length} факторов</span>
      </div>
      <ServiceFilters
        minGrowth={minDraft}
        maxGrowth={maxDraft}
        disabled={loading}
        onMinGrowthChange={setMinDraft}
        onMaxGrowthChange={setMaxDraft}
        onApply={() => {
          const min = Math.min(Number(minDraft), Number(maxDraft));
          const max = Math.max(Number(minDraft), Number(maxDraft));
          dispatch(setMinGrowth(min.toFixed(2)));
          dispatch(setMaxGrowth(max.toFixed(2)));
        }}
        onReset={() => { setMinDraft('1'); setMaxDraft('2'); dispatch(resetFilters()); }}
      />
      {dataSource && <div className="source-note">Источник карточек: {dataSource === 'mock' ? 'локальная mock-коллекция' : 'веб-сервис FastAPI'}</div>}
      {error && <Alert variant="danger">{error}</Alert>}
      {loading && items.length === 0 && <div className="state-screen"><Spinner animation="border" /><span>Загружаем факторы…</span></div>}
      {!loading && !error && (
        <>
          <div className="results-caption">Найдено факторов <strong>{filteredServices.length}</strong></div>
          {filteredServices.length ? (
            <div className="service-grid">
              {filteredServices.map((service) => (
                <ServiceCard key={service.id} service={service} canManage={isAuthenticated} busy={loading} onDelete={remove} />
              ))}
            </div>
          ) : <Alert variant="secondary" className="empty-state">По выбранному диапазону ничего не найдено.</Alert>}
        </>
      )}
    </section>
  );
}
