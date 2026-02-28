import { NextResponse } from 'next/server';
import type { Withdrawal } from '@/types/withdrawal';

export const dynamic = 'force-dynamic';

type Store = {
  byId: Map<string, Withdrawal>;
  byIdempotencyKey: Map<string, string>;
};

function getStore(): Store {
  const g = globalThis as unknown as { __withdrawalsStore?: Store };
  if (!g.__withdrawalsStore) {
    g.__withdrawalsStore = {
      byId: new Map(),
      byIdempotencyKey: new Map(),
    };
  }
  return g.__withdrawalsStore;
}

function jsonError(status: number, message: string, code?: string) {
  return NextResponse.json({ message, code }, { status });
}

export async function POST(req: Request) {
  const store = getStore();

  let body: any;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, 'Некорректное тело запроса');
  }

  const amount = Number(body?.amount);
  const destination = String(body?.destination ?? '').trim();
  const idempotency_key = String(body?.idempotency_key ?? '').trim();

  if (!Number.isFinite(amount) || amount <= 0) {
    return jsonError(400, 'Сумма должна быть больше 0');
  }
  if (!destination) {
    return jsonError(400, 'Укажите адрес получателя');
  }
  if (!idempotency_key) {
    return jsonError(400, 'idempotency_key обязателен');
  }

  if (store.byIdempotencyKey.has(idempotency_key)) {
    return jsonError(409, 'Заявка с такими параметрами уже существует', 'DUPLICATE_REQUEST');
  }

  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `w_${Date.now()}_${Math.random().toString(16).slice(2)}`;

  const withdrawal: Withdrawal = {
    id,
    amount,
    destination,
    status: 'pending',
    created_at: new Date().toISOString(),
  };

  store.byId.set(id, withdrawal);
  store.byIdempotencyKey.set(idempotency_key, id);

  return NextResponse.json(
    {
      id: withdrawal.id,
      amount: withdrawal.amount,
      destination: withdrawal.destination,
      status: withdrawal.status,
      created_at: withdrawal.created_at,
    },
    { status: 201 }
  );
}

