# Mock API для тестирования

Для тестирования приложения можно использовать mock сервер или настроить переменные окружения.

## Примеры ответов API

### POST /v1/withdrawals

**Успешный ответ (200):**
```json
{
  "id": "withdrawal-123456",
  "amount": 100,
  "destination": "0x1234567890abcdef",
  "status": "pending",
  "created_at": "2024-01-01T12:00:00Z"
}
```

**Ошибка дублирования (409):**
```json
{
  "message": "Заявка с такими параметрами уже существует",
  "code": "DUPLICATE_REQUEST"
}
```

### GET /v1/withdrawals/{id}

**Успешный ответ (200):**
```json
{
  "id": "withdrawal-123456",
  "amount": 100,
  "destination": "0x1234567890abcdef",
  "status": "pending",
  "created_at": "2024-01-01T12:00:00Z"
}
```

## Использование с mock сервером

Можно использовать инструменты типа:
- [MSW (Mock Service Worker)](https://mswjs.io/)
- [json-server](https://github.com/typicode/json-server)
- [Mockoon](https://mockoon.com/)

## Для разработки

В файле `.env.local` укажите URL вашего mock API:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```
