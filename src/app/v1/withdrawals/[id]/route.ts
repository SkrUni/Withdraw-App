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

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const store = getStore();

  const w = store.byId.get(id);
  if (!w) {
    return NextResponse.json({ message: 'Заявка не найдена' }, { status: 404 });
  }

  return NextResponse.json(w);
}

