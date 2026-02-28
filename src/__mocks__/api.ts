import { WithdrawalRequest, WithdrawalResponse, Withdrawal } from '@/types/withdrawal';

let mockWithdrawals: Map<string, Withdrawal> = new Map();
let shouldFail = false;
let shouldNetworkError = false;
let shouldReturn409 = false;

export function resetMocks() {
  mockWithdrawals.clear();
  shouldFail = false;
  shouldNetworkError = false;
  shouldReturn409 = false;
}

export function setShouldFail(value: boolean) {
  shouldFail = value;
}

export function setShouldNetworkError(value: boolean) {
  shouldNetworkError = value;
}

export function setShouldReturn409(value: boolean) {
  shouldReturn409 = value;
}

export const mockApiClient = {
  createWithdrawal: async (data: WithdrawalRequest): Promise<WithdrawalResponse> => {
    if (shouldNetworkError) {
      throw new TypeError('Failed to fetch');
    }

    if (shouldReturn409) {
      const error: any = new Error('Заявка с такими параметрами уже существует');
      error.response = { status: 409 };
      throw error;
    }

    if (shouldFail) {
      throw new Error('Server error');
    }

    const withdrawal: Withdrawal = {
      id: `withdrawal-${Date.now()}`,
      amount: data.amount,
      destination: data.destination,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    mockWithdrawals.set(withdrawal.id, withdrawal);

    return {
      id: withdrawal.id,
      amount: withdrawal.amount,
      destination: withdrawal.destination,
      status: withdrawal.status,
      created_at: withdrawal.created_at,
    };
  },

  getWithdrawal: async (id: string): Promise<Withdrawal> => {
    if (shouldNetworkError) {
      throw new TypeError('Failed to fetch');
    }

    const withdrawal = mockWithdrawals.get(id);
    if (!withdrawal) {
      throw new Error('Withdrawal not found');
    }
    return withdrawal;
  },
};
