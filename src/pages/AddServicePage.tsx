import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { createServiceDraft, fetchDraft, publishServiceDraft } from '../store/servicesSlice';
import { getImageSource, getVideoSource } from '../utils/media';

export function AddServicePage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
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
        setCreatedDraft(true);
      }
    }).catch(() => undefined);
  }, [dispatch, isAuthenticated]);

  const createDraft = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    if (!imageFile || !videoFile) {
      setLocalError('Выберите изображение и видео для нового фактора.');
      return;
    }
    try {
      await dispatch(createServiceDraft({ data: { growth_factor_name: name.trim(), image_file: imageFile, video_file: videoFile }, isAuthenticated })).unwrap();
      setCreatedDraft(true);
    } catch {
      // The shared request error is rendered below.
    }
  };

  const publish = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    try {
      await dispatch(publishServiceDraft({
        data: {
          growth_factor_description: description,
          growth_coefficient: Number(growth),
          storage_impact_coefficient: Number(impact),
        },
        isAuthenticated,
      })).unwrap();
      navigate('/tile');
    } catch {
      // The shared request error is rendered below.
    }
  };

  return (
    <section className="add-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">ИНТЕРФЕЙС СОЗДАТЕЛЯ</div>
          <h1>Добавление</h1>
        </div>
      </div>
      <div className="form-panel">
        <div className="step-label">ШАГ 1 · ЧЕРНОВИК И МЕДИА</div>
        <Form onSubmit={(event) => void createDraft(event)}>
          <Form.Group className="mb-3">
            <Form.Label>Название фактора</Form.Label>
            <Form.Control value={name} onChange={(event) => setName(event.currentTarget.value)} required maxLength={100} disabled={busy || createdDraft} placeholder="Например, количество пользователей" />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Изображение</Form.Label>
            <Form.Control
              type="file"
              accept="image/*"
              onChange={(event) => setImageFile((event.currentTarget as HTMLInputElement).files?.[0] ?? null)}
              disabled={busy || createdDraft}
              required={!createdDraft}
            />
            {(imagePreview || draft?.image_url) && <img className="add-media-preview" src={imagePreview ?? getImageSource(draft?.image_url)} alt="Предпросмотр изображения фактора" />}
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Короткое видео</Form.Label>
            <Form.Control
              type="file"
              accept="video/*"
              onChange={(event) => setVideoFile((event.currentTarget as HTMLInputElement).files?.[0] ?? null)}
              disabled={busy || createdDraft}
              required={!createdDraft}
            />
            {(videoPreview || draft?.video_url) && <video className="add-media-preview add-media-preview--video" controls playsInline src={videoPreview ?? getVideoSource(draft?.video_url)} />}
          </Form.Group>
          <Button type="submit" variant="outline-light" className="w-100" disabled={busy || createdDraft || !name.trim()}>
            {createdDraft ? 'Черновик создан' : 'Далее · создать черновик'}
          </Button>
        </Form>

        <div className="step-divider" />
        <div className="step-label">ШАГ 2 · ПУБЛИКАЦИЯ ФАКТОРА</div>
        <Form onSubmit={(event) => void publish(event)}>
          <Form.Group className="mb-3">
            <Form.Label>Описание</Form.Label>
            <Form.Control as="textarea" rows={3} maxLength={500} value={description} onChange={(event) => setDescription(event.currentTarget.value)} disabled={busy || !createdDraft} placeholder="Опишите влияние фактора на рост объёма данных" />
          </Form.Group>
          <div className="two-fields">
            <Form.Group>
              <Form.Label>Коэффициент роста</Form.Label>
              <Form.Control type="number" min="1" max="2" step="0.01" value={growth} onChange={(event) => setGrowth(event.currentTarget.value)} required disabled={busy || !createdDraft} />
            </Form.Group>
            <Form.Group>
              <Form.Label>Влияние на объём</Form.Label>
              <Form.Control type="number" min="0" max="2" step="0.01" value={impact} onChange={(event) => setImpact(event.currentTarget.value)} required disabled={busy || !createdDraft} />
            </Form.Group>
          </div>
          <Button type="submit" className="btn-sand w-100 mt-3" disabled={busy || !createdDraft || !description.trim()}>
            Опубликовать фактор
          </Button>
        </Form>
        {(localError || error) && <Alert variant="danger" className="mt-3 mb-0">{localError ?? error}</Alert>}
        {draft && <p className="form-hint mb-0">Активный черновик: №{draft.id} · {draft.growth_factor_name}</p>}
      </div>
    </section>
  );
}
