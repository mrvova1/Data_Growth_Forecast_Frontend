import { useEffect, useMemo, useState } from 'react';
import { Alert, Spinner } from 'react-bootstrap';
import { useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/shared/redux/hooks';
import { setMinGrowth, setMaxGrowth, resetFilters } from '@/features/Filters/model';
import { deleteGrowthFactor, fetchGrowthFactors } from '@/entities/GrowthFactor/model/slice';
import { GrowthFactorCard } from '@/components/GrowthFactorCard';
import { GrowthFactorFilters } from '@/components/GrowthFactorFilters';
import type { GrowthFactor } from '@/entities/GrowthFactor/types';

export default function CatalogPage() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const publicationSucceeded = (location.state as { publicationSucceeded?: boolean } | null)?.publicationSucceeded === true;
  const { isAuthenticated } = useAppSelector((state) => state.user);
  const filters = useAppSelector((state) => state.growthFactorFilters);
  const { items, loadingCount, error, dataSource } = useAppSelector((state) => state.growthFactors);
  const [minDraft, setMinDraft] = useState(filters.minGrowth || '1');
  const [maxDraft, setMaxDraft] = useState(filters.maxGrowth || '2');
  const loading = loadingCount > 0;

  useEffect(() => {
    setMinDraft(filters.minGrowth || '1');
    setMaxDraft(filters.maxGrowth || '2');
  }, [filters.minGrowth, filters.maxGrowth]);

  useEffect(() => {
    void dispatch(fetchGrowthFactors({ filters, isAuthenticated }));
  }, [dispatch, filters.minGrowth, filters.maxGrowth, isAuthenticated]);

  const filteredGrowthFactors = useMemo(() => items.filter((growthFactor) => {
    const minOk = !filters.minGrowth || (growthFactor.growth_coefficient ?? 0) >= Number(filters.minGrowth);
    const maxOk = !filters.maxGrowth || (growthFactor.growth_coefficient ?? Number.POSITIVE_INFINITY) <= Number(filters.maxGrowth);
    return minOk && maxOk;
  }), [items, filters]);

  const remove = (growthFactor: GrowthFactor) => {
    if (!window.confirm(`Логически удалить фактор «${growthFactor.growth_factor_name}»?`)) return;
    void dispatch(deleteGrowthFactor({ id: growthFactor.id, isAuthenticated }));
  };

  return (
    <section className="tile-page">
      <div className="page-heading">
        <div><div className="eyebrow">КАТАЛОГ ФАКТОРОВ РОСТА</div><h1>Плитка</h1></div>
        <span className="counter-pill">{filteredGrowthFactors.length} факторов</span>
      </div>
      <GrowthFactorFilters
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
      {publicationSucceeded && <Alert variant="success">Фактор опубликован и теперь доступен в плитке.</Alert>}
      {dataSource && <div className="source-note">Источник карточек: {dataSource === 'mock' ? 'локальная mock-коллекция' : 'веб-сервис FastAPI'}</div>}
      {error && <Alert variant="danger">{error}</Alert>}
      {loading && items.length === 0 && <div className="state-screen"><Spinner animation="border" /><span>Загружаем факторы…</span></div>}
      {!loading && !error && (
        <>
          <div className="results-caption">Найдено факторов <strong>{filteredGrowthFactors.length}</strong></div>
          {filteredGrowthFactors.length ? (
            <div className="growth-factor-grid">
              {filteredGrowthFactors.map((growthFactor) => <GrowthFactorCard key={growthFactor.id} growthFactor={growthFactor} canManage={isAuthenticated} busy={loading} onDelete={remove} />)}
            </div>
          ) : <Alert variant="secondary" className="empty-state">По выбранному диапазону ничего не найдено.</Alert>}
        </>
      )}
    </section>
  );
}
