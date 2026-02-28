# Withdraw (Next.js)

Страница вывода средств: форма → POST `/v1/withdrawals` → GET `/v1/withdrawals/{id}` → показ заявки/статуса.

## Запуск

```bash
npm i
npm run dev
```

Открой `http://localhost:3000/withdraw`.

## Тесты

```bash
npm test
```

## Что важно в реализации

- **Форма**: submit доступен только при валидной форме; во время запроса кнопка disabled (защита от double submit).
- **API**: отправляется `idempotency_key`; **409** показывается понятным текстом; при сетевой ошибке есть retry.
- **Состояния UI**: `idle/loading/success/error`.
- **Безопасность**: без небезопасного HTML; токены в проде — **httpOnly cookie**, не `localStorage`.

## Optional

- **Restore после reload**: последняя заявка восстанавливается до **5 минут** (по `id`).
