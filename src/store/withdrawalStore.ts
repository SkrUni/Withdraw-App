import { create } from 'zustand';
import { Withdrawal } from '@/types/withdrawal';

interface WithdrawalState {
  withdrawal: Withdrawal | null;
  isLoading: boolean;
  error: string | null;
  isSubmitting: boolean;
  setWithdrawal: (withdrawal: Withdrawal | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSubmitting: (submitting: boolean) => void;
  reset: () => void;
}

export const useWithdrawalStore = create<WithdrawalState>((set) => ({
  withdrawal: null,
  isLoading: false,
  error: null,
  isSubmitting: false,
  setWithdrawal: (withdrawal) => set({ withdrawal }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  setSubmitting: (isSubmitting) => set({ isSubmitting }),
  reset: () =>
    set({
      withdrawal: null,
      isLoading: false,
      error: null,
      isSubmitting: false,
    }),
}));
