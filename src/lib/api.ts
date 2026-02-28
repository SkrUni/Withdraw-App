import { WithdrawalRequest, WithdrawalResponse, Withdrawal } from '@/types/withdrawal';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

export function generateIdempotencyKey(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
}

interface ApiError {
  message: string;
  code?: string;
}

class ApiClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retries = 3
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (response.status === 409) {
        const error: ApiError = await response.json().catch(() => ({
          message: 'Заявка с такими параметрами уже существует',
        }));
        throw new Error(error.message || 'Заявка уже существует');
      }

      if (!response.ok) {
        const error: ApiError = await response.json().catch(() => ({
          message: `Ошибка сервера: ${response.status}`,
        }));
        throw new Error(error.message || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      if (retries > 0 && error instanceof TypeError) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * (4 - retries)));
        return this.request<T>(endpoint, options, retries - 1);
      }
      throw error;
    }
  }

  async createWithdrawal(data: WithdrawalRequest): Promise<WithdrawalResponse> {
    return this.request<WithdrawalResponse>('/v1/withdrawals', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getWithdrawal(id: string): Promise<Withdrawal> {
    return this.request<Withdrawal>(`/v1/withdrawals/${id}`);
  }
}

export const apiClient = new ApiClient();
