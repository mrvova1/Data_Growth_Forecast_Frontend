import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Form, Spinner } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { fetchGrowthFactorDraft, publishGrowthFactorDraft } from '@/entities/GrowthFactor/model/slice';
import { useAppDispatch, useAppSelector } from '@/shared/redux/hooks';
import { getImageSource, getVideoSource } from '@/shared/utils/media';
import { IS_STATIC_DEMO } from '@/shared/config/runtime';

export default function PublishDraftPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated } = useAppSelector((state) => state.user);
  const { draft, loadingCount, error } = useAppSelector((state) => state.growthFactors);
  const [description, setDescription] = useState('');
  const [growth, setGrowth] = useState('1.10');
  const [impact, setImpact] = useState('1.00');
  const [localError, setLocalError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const busy = loadingCount > 0;

  useEffect(() => {
    if (IS_STATIC_DEMO) { navigate('/tile', { replace: true }); return; }
    if (!isAuthenticated) { navigate('/login', { replace: true }); return; }
    void dispatch(fetchGrowthFactorDraft(true)).unwrap().then((value) => {
      if (!value) { navigate('/add', { replace: true }); return; }
      setDescription(value.growth_factor_description ?? '');
      setGrowth(String(value.growth_coefficient ?? 1.1));
      setImpact(String(value.storage_impact_coefficient ?? 1));
      setLoaded(true);
    }).catch(() => navigate('/add', { replace: true }));
  }, [dispatch, isAuthenticated, navigate]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    const growthValue = Number(growth);
    const impactValue = Number(impact);
    if (!Number.isFinite(growthValue) || growthValue < 1 || growthValue > 2 || !Number.isFinite(impactValue) || impactValue < 0 || impactValue > 2) {
      setLocalError('Проверьте значения коэффициентов: рост 1–2, влияние 0–2.');
      return;
    }
    try {
      await dispatch(publishGrowthFactorDraft({
        data: {
          growth_factor_description: description.trim(),
          growth_coefficient: growthValue,
          storage_impact_coefficient: impactValue,
        },
        isAuthenticated,
      })).unwrap();
      navigate('/tile', { replace: true, state: { publicationSucceeded: true } });
    } catch { /* shared service error is rendered below */ }
  };

  if (!loaded || !draft) return <div className="state-screen"><Spinner animation="border" /><span>Загружаем черновик…</span></div>;

  return (
    <section className="add-page">
      <div className="page-heading">
        <div><div className="eyebrow">ИНТЕРФЕЙС АДМИНИСТРАТОРА БД</div><h1>Добавление фактора</h1></div>
        <span className="status-pill status-pill--draft">Черновик</span>
      </div>
      <div className="form-panel" aria-live="polite">
        <div className="workflow-heading"><div><h2>Шаг 2. Публикация фактора</h2><p>Черновик №{draft.id}: заполните описание и коэффициенты</p></div></div>
        <div className="draft-summary"><span className="draft-status-dot" /><div><strong>{draft.growth_factor_name}</strong><small>Текущий статус записи: черновик</small></div></div>
        <div className="two-fields">
          <div><span className="form-label">Изображение</span><img className="add-media-preview" src={getImageSource(draft.image_url)} alt="Изображение черновика" /></div>
          <div><span className="form-label">Видео</span><video className="add-media-preview add-media-preview--video" controls playsInline src={getVideoSource(draft.video_url)} /></div>
        </div>
        <Form onSubmit={(event) => void submit(event)}>
          <Form.Group className="mb-3">
            <Form.Label>Описание фактора</Form.Label>
            <Form.Control as="textarea" rows={4} maxLength={500} value={description} onChange={(event) => setDescription(event.currentTarget.value)} disabled={busy} placeholder="Опишите влияние фактора на рост объёма данных" required />
          </Form.Group>
          <div className="two-fields">
            <Form.Group>
              <Form.Label>Коэффициент роста</Form.Label>
              <Form.Control type="number" min="1" max="2" step="0.01" value={growth} onChange={(event) => setGrowth(event.currentTarget.value)} required disabled={busy} />
            </Form.Group>
            <Form.Group>
              <Form.Label>Влияние на объём</Form.Label>
              <Form.Control type="number" min="0" max="2" step="0.01" value={impact} onChange={(event) => setImpact(event.currentTarget.value)} required disabled={busy} />
            </Form.Group>
          </div>
          <Button type="submit" className="btn-sand w-100 mt-3" disabled={busy || !description.trim()}>
            {busy ? 'Публикуем…' : 'Опубликовать фактор'}
          </Button>
        </Form>
        {(localError || error) && <Alert variant="danger" className="mt-3 mb-0">{localError ?? error}</Alert>}
      </div>
    </section>
  );
}
