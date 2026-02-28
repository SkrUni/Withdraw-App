export interface WithdrawalRequest {
  amount: number;
  destination: string;
  idempotency_key: string;
}

export interface Withdrawal {
  id: string;
  amount: number;
  destination: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  created_at: string;
}

export interface WithdrawalResponse {
  id: string;
  amount: number;
  destination: string;
  status: string;
  created_at: string;
}
