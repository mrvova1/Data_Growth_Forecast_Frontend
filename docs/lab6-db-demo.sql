-- Демонстрационное изменение существующего опубликованного фактора.
-- В Adminer сначала проверьте ID записи и замените 1 на ID своего фактора.
-- Скрипт прерывается, если обновлено не ровно 1 строка.
BEGIN;

DO $$
DECLARE
    updated_rows integer;
BEGIN
    UPDATE growth_factors
    SET growth_factor_description =
          'Фактор «Количество пользователей»: базовая аудитория — 394 пользователя. Обновлённая запись для демонстрации синхронизации PostgreSQL и React SPA.',
        growth_coefficient = 1.16,
        storage_impact_coefficient = 0.92
    WHERE id = 1
      AND growth_factor_status = 'опубликован';

    GET DIAGNOSTICS updated_rows = ROW_COUNT;
    IF updated_rows <> 1 THEN
        RAISE EXCEPTION 'Ожидалась 1 обновлённая запись, получено: %', updated_rows;
    END IF;
END $$;

-- Проверка результата перед обновлением страницы /tile:
SELECT id, growth_factor_name, growth_factor_description,
       growth_coefficient, storage_impact_coefficient, growth_factor_status
FROM growth_factors
WHERE id = 1;

COMMIT;

-- Для пробного прогона без сохранения замените COMMIT выше на ROLLBACK.
