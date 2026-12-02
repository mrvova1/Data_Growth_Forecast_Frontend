import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { createServiceDraft, fetchDraft, publishServiceDraft } from '../store/servicesSlice';
import { getImageSource, getVideoSource } from '../utils/media';

export function AddServicePage() {
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { draft, loadingCount, error } = useAppSelector((state) => state.services);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [growth, setGrowth] = useState('1.10');
  const [impact, setImpact] = useState('1.00');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [createdDraft, setCreatedDraft] = useState(false);
  const [draftId, setDraftId] = useState<number | null>(null);
  const [published, setPublished] = useState(false);
  const busy = loadingCount > 0;

  useEffect(() => {
    if (!imageFile) { setImagePreview(null); return; }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  useEffect(() => {
    if (!videoFile) { setVideoPreview(null); return; }
    const url = URL.createObjectURL(videoFile);
    setVideoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [videoFile]);

  useEffect(() => {
    void dispatch(fetchDraft(isAuthenticated)).unwrap().then((value) => {
      if (value) {
        setName(value.growth_factor_name);
        setDescription(value.growth_factor_description ?? '');
        setGrowth(String(value.growth_coefficient ?? 1.1));
        setImpact(String(value.storage_impact_coefficient ?? 1));
        setDraftId(value.id);
        setCreatedDraft(true);
      }
    }).catch(() => undefined);
  }, [dispatch, isAuthenticated]);

  const createDraft = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    if (!imageFile || !videoFile) {
      setLocalError('Выберите изображение и короткое видео для нового фактора.');
      return;
    }
    try {
      const created = await dispatch(createServiceDraft({
        data: {
          growth_factor_name: name.trim(),
          image_file: imageFile,
          video_file: videoFile,
        },
        isAuthenticated,
      })).unwrap();
      setDraftId(created.id);
      setCreatedDraft(true);
    } catch {
      // The shared Redux error is rendered below.
    }
  };

  const publish = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    try {
      await dispatch(publishServiceDraft({
        data: {
          growth_factor_description: description.trim(),
          growth_coefficient: Number(growth),
          storage_impact_coefficient: Number(impact),
        },
        isAuthenticated,
      })).unwrap();
      setPublished(true);
    } catch {
      // The shared Redux error is rendered below.
    }
  };

  return (
    <section className="add-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">ИНТЕРФЕЙС АДМИНИСТРАТОРА БД</div>
          <h1>Добавление фактора</h1>
        </div>
        <span className={`status-pill ${published ? 'status-pill--published' : createdDraft ? 'status-pill--draft' : ''}`}>
          {published ? 'Опубликован' : createdDraft ? 'Черновик' : 'Новая запись'}
        </span>
      </div>

      <div className="form-panel" aria-live="polite">
        {!createdDraft && (
          <>
            <div className="workflow-heading">
              <div>
                <h2>Новая запись</h2>
                <p>Заполните название фактора и приложите медиафайлы</p>
              </div>
            </div>
            <Form onSubmit={(event) => void createDraft(event)}>
              <Form.Group className="mb-3">
                <Form.Label>Название фактора</Form.Label>
                <Form.Control value={name} onChange={(event) => setName(event.currentTarget.value)} required maxLength={100} disabled={busy} placeholder="Например, количество пользователей" />
              </Form.Group>
              <div className="two-fields">
                <Form.Group className="mb-3">
                  <Form.Label>Изображение</Form.Label>
                  <Form.Control
                    type="file"
                    accept="image/*"
                    onChange={(event) => setImageFile((event.currentTarget as HTMLInputElement).files?.[0] ?? null)}
                    disabled={busy}
                    required
                  />
                  {imagePreview && <img className="add-media-preview" src={imagePreview} alt="Предпросмотр изображения фактора" />}
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Короткое видео</Form.Label>
                  <Form.Control
                    type="file"
                    accept="video/*"
                    onChange={(event) => setVideoFile((event.currentTarget as HTMLInputElement).files?.[0] ?? null)}
                    disabled={busy}
                    required
                  />
                  {videoPreview && <video className="add-media-preview add-media-preview--video" controls playsInline src={videoPreview} />}
                </Form.Group>
              </div>
              <Button type="submit" variant="outline-light" className="w-100" disabled={busy || !name.trim() || !imageFile || !videoFile}>
                Создать черновик
              </Button>
            </Form>
          </>
        )}

        {createdDraft && !published && (
          <>
            <div className="workflow-heading">
              <div>
                <h2>Черновик №{draftId ?? '—'}</h2>
                <p>Заполните описание и коэффициенты, затем опубликуйте фактор</p>
              </div>
            </div>
            <div className="draft-summary">
              <span className="draft-status-dot" />
              <div><strong>{name}</strong><small>Текущий статус записи: черновик</small></div>
            </div>
            {draft?.image_url && <img className="add-media-preview" src={getImageSource(draft.image_url)} alt="Изображение черновика" />}
            {draft?.video_url && <video className="add-media-preview add-media-preview--video" controls playsInline src={getVideoSource(draft.video_url)} />}
            <Form onSubmit={(event) => void publish(event)}>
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
                Опубликовать фактор
              </Button>
            </Form>
          </>
        )}

        {published && (
          <div className="publication-result">
            <div className="publication-result__icon" aria-hidden="true">✓</div>
            <h2>Фактор опубликован</h2>
            <p>«{name}» переведён из состояния «Черновик» в состояние «Опубликован».</p>
            <Button as={Link} to="/tile" className="btn-sand">Перейти к факторам</Button>
          </div>
        )}

        {(localError || error) && <Alert variant="danger" className="mt-3 mb-0">{localError ?? error}</Alert>}
      </div>
    </section>
  );
}
