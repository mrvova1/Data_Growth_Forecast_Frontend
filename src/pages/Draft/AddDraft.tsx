import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';

import { createGrowthFactorDraft, fetchGrowthFactorDraft } from '@/entities/GrowthFactor/model/slice';
import { useAppDispatch, useAppSelector } from '@/shared/redux/hooks';
import { IS_STATIC_DEMO } from '@/shared/config/runtime';

export default function AddDraftPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated } = useAppSelector((state) => state.user);
  const { loadingCount, error } = useAppSelector((state) => state.growthFactors);
  const [name, setName] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const busy = loadingCount > 0;

  useEffect(() => {
    if (IS_STATIC_DEMO) { navigate('/tile', { replace: true }); return; }
    if (!isAuthenticated) { navigate('/login', { replace: true }); return; }
    void dispatch(fetchGrowthFactorDraft(true)).unwrap().then((draft) => {
      if (draft) navigate('/add/publish', { replace: true });
    }).catch(() => undefined);
  }, [dispatch, isAuthenticated, navigate]);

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

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);
    if (!imageFile || !videoFile) {
      setLocalError('Выберите изображение и короткое видео для нового фактора.');
      return;
    }
    try {
      await dispatch(createGrowthFactorDraft({
        data: { growth_factor_name: name.trim(), image_file: imageFile, video_file: videoFile },
        isAuthenticated,
      })).unwrap();
      navigate('/add/publish');
    } catch { /* shared service error is rendered below */ }
  };

  return (
    <section className="add-page">
      <div className="page-heading">
        <div><div className="eyebrow">ИНТЕРФЕЙС АДМИНИСТРАТОРА БД</div><h1>Добавление фактора</h1></div>
        <span className="status-pill">Новая запись</span>
      </div>
      <div className="form-panel" aria-live="polite">
        <div className="workflow-heading"><div><h2>Шаг 1. Создание черновика</h2><p>Укажите название фактора и загрузите изображение с коротким видео</p></div></div>
        <Form onSubmit={(event) => void submit(event)}>
          <Form.Group className="mb-3">
            <Form.Label>Название фактора</Form.Label>
            <Form.Control value={name} onChange={(event) => setName(event.currentTarget.value)} required minLength={3} maxLength={100} disabled={busy} placeholder="Например, количество пользователей" />
          </Form.Group>
          <div className="two-fields">
            <Form.Group className="mb-3">
              <Form.Label>Изображение</Form.Label>
              <Form.Control type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setImageFile((event.currentTarget as HTMLInputElement).files?.[0] ?? null)} disabled={busy} required />
              {imagePreview && <img className="add-media-preview" src={imagePreview} alt="Предпросмотр изображения фактора" />}
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Короткое видео</Form.Label>
              <Form.Control type="file" accept="video/*" onChange={(event) => setVideoFile((event.currentTarget as HTMLInputElement).files?.[0] ?? null)} disabled={busy} required />
              {videoPreview && <video className="add-media-preview add-media-preview--video" controls playsInline src={videoPreview} />}
            </Form.Group>
          </div>
          <Button type="submit" variant="outline-light" className="w-100" disabled={busy || !name.trim() || !imageFile || !videoFile}>
            {busy ? 'Создаём черновик…' : 'Создать черновик'}
          </Button>
        </Form>
        {(localError || error) && <Alert variant="danger" className="mt-3 mb-0">{localError ?? error}</Alert>}
      </div>
    </section>
  );
}
