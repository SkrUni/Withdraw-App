# Архитектура приложения

## Поток данных

```
Пользователь → Форма → Валидация → API Клиент → Сервер
                                      ↓
                                   Zustand Store
                                      ↓
                                   UI Обновление
```

## Детальный flow

### 1. Инициализация
```
Browser → Next.js App Router → /withdraw/page.tsx → WithdrawForm.tsx
```

### 2. Заполнение формы
```
Пользователь вводит данные
    ↓
useState (локальное состояние компонента)
    ↓
Валидация в реальном времени
```

### 3. Отправка формы
```
handleSubmit()
    ↓
validateForm() → проверка всех полей
    ↓
generateIdempotencyKey() → уникальный ключ
    ↓
apiClient.createWithdrawal() → POST запрос
    ↓
request() → обработка с retry логикой
    ↓
Сервер отвечает
```

### 4. Обработка ответа

**Успех:**
```
response.id → apiClient.getWithdrawal() → GET запрос
    ↓
withdrawalData → setWithdrawal() → Zustand Store
    ↓
Компонент перерисовывается → показ результата
```

**Ошибка:**
```
error → setError() → Zustand Store
    ↓
Компонент перерисовывается → показ ошибки
    ↓
Форма остается заполненной (данные не теряются)
```

## Компоненты

### WithdrawForm.tsx
- **Ответственность**: UI формы, локальная валидация, обработка событий
- **Состояние**: 
  - Локальное: `amount`, `destination`, `confirm`, `formErrors`
  - Глобальное (Zustand): `withdrawal`, `error`, `isSubmitting`, `isLoading`

### api.ts (ApiClient)
- **Ответственность**: HTTP запросы, retry логика, обработка ошибок
- **Методы**:
  - `request()` - базовый метод с retry
  - `createWithdrawal()` - создание заявки
  - `getWithdrawal()` - получение заявки

### withdrawalStore.ts (Zustand)
- **Ответственность**: Глобальное состояние приложения
- **Состояние**:
  - `withdrawal` - данные созданной заявки
  - `error` - текст ошибки
  - `isSubmitting` - флаг отправки
  - `isLoading` - флаг загрузки

## Защита от ошибок

### 1. Двойной submit
```typescript
if (isSubmitting) return; // Блокируем повторную отправку
setSubmitting(true); // Устанавливаем флаг
// ... запрос ...
setSubmitting(false); // Снимаем флаг
```

### 2. Retry при сетевых ошибках
```typescript
if (retries > 0 && сеть_упала) {
  ждем_секунду();
  повторяем_запрос(retries - 1);
}
```

### 3. Сохранение данных формы
- При ошибке данные остаются в `useState`
- Пользователь может исправить и отправить снова

### 4. Idempotency
- Каждый запрос имеет уникальный ключ
- Сервер может определить дубликат по ключу
- При 409 показываем понятное сообщение

## Типы данных

```typescript
WithdrawalRequest {
  amount: number;
  destination: string;
  idempotency_key: string;
}

Withdrawal {
  id: string;
  amount: number;
  destination: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  created_at: string;
}
```
