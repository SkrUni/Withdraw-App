'use client';

import { useCallback, useEffect, useMemo, useState, FormEvent } from 'react';
import { useWithdrawalStore } from '@/store/withdrawalStore';
import { apiClient, generateIdempotencyKey } from '@/lib/api';
import styles from './WithdrawForm.module.css';

const LAST_WITHDRAWAL_KEY = 'withdraw:last';
const RESTORE_TTL_MS = 5 * 60 * 1000;

export default function WithdrawForm() {
  const withdrawal = useWithdrawalStore((s) => s.withdrawal);
  const error = useWithdrawalStore((s) => s.error);
  const isSubmitting = useWithdrawalStore((s) => s.isSubmitting);
  const setWithdrawal = useWithdrawalStore((s) => s.setWithdrawal);
  const setLoading = useWithdrawalStore((s) => s.setLoading);
  const setError = useWithdrawalStore((s) => s.setError);
  const setSubmitting = useWithdrawalStore((s) => s.setSubmitting);

  const [amount, setAmount] = useState('');
  const [destination, setDestination] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [formErrors, setFormErrors] = useState<{
    amount?: string;
    destination?: string;
    confirm?: string;
  }>({});

  useEffect(() => {
    // Optional: restore last withdrawal for up to 5 minutes after reload
    try {
      const raw = localStorage.getItem(LAST_WITHDRAWAL_KEY);
      if (!raw) return;

      const parsed = JSON.parse(raw) as { id: string; savedAt: number };
      if (!parsed?.id || !parsed?.savedAt) return;

      if (Date.now() - parsed.savedAt > RESTORE_TTL_MS) {
        localStorage.removeItem(LAST_WITHDRAWAL_KEY);
        return;
      }

      setLoading(true);
      apiClient
        .getWithdrawal(parsed.id)
        .then((w) => setWithdrawal(w))
        .catch(() => {
          // ignore restore errors
        })
        .finally(() => setLoading(false));
    } catch {
      // ignore
    }
  }, [setLoading, setWithdrawal]);

  const validateForm = useCallback((): boolean => {
    const errors: typeof formErrors = {};

    const amountNum = parseFloat(amount);
    if (!amount || isNaN(amountNum) || amountNum <= 0) {
      errors.amount = 'Сумма должна быть больше 0';
    }

    if (!destination.trim()) {
      errors.destination = 'Укажите адрес получателя';
    }

    if (!confirm) {
      errors.confirm = 'Необходимо подтвердить операцию';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [amount, confirm, destination, formErrors]);

  const handleSubmit = useCallback(async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Защита от повторной отправки
    if (!validateForm() || isSubmitting) {
      return;
    }

    setSubmitting(true);
    setError(null);
    setLoading(true);

    try {
      const idempotencyKey = generateIdempotencyKey();
      const response = await apiClient.createWithdrawal({
        amount: parseFloat(amount),
        destination: destination.trim(),
        idempotency_key: idempotencyKey,
      });

      // Получаем полную информацию о заявке
      const withdrawalData = await apiClient.getWithdrawal(response.id);
      setWithdrawal(withdrawalData);

      try {
        localStorage.setItem(
          LAST_WITHDRAWAL_KEY,
          JSON.stringify({ id: withdrawalData.id, savedAt: Date.now() })
        );
      } catch {
        // ignore
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Произошла ошибка при создании заявки';
      setError(errorMessage);
    } finally {
      setSubmitting(false);
      setLoading(false);
    }
  }, [
    destination,
    amount,
    isSubmitting,
    setError,
    setLoading,
    setSubmitting,
    setWithdrawal,
    validateForm,
  ]);

  const isFormValid = useMemo(() => {
    const amountNum = parseFloat(amount);
    return (
      amount &&
      !isNaN(amountNum) &&
      amountNum > 0 &&
      destination.trim() &&
      confirm &&
      !isSubmitting
    );
  }, [amount, confirm, destination, isSubmitting]);

  const resetAll = useCallback(() => {
    useWithdrawalStore.getState().reset();
    setAmount('');
    setDestination('');
    setConfirm(false);
    setFormErrors({});
    try {
      localStorage.removeItem(LAST_WITHDRAWAL_KEY);
    } catch {
      // ignore
    }
  }, []);

  if (withdrawal) {
    return (
      <div className={styles.resultContainer}>
        <h2 className={styles.successTitle}>Заявка создана</h2>
        <div className={styles.resultCard}>
          <div className={styles.resultRow}>
            <span className={styles.label}>ID:</span>
            <span className={styles.value}>{withdrawal.id}</span>
          </div>
          <div className={styles.resultRow}>
            <span className={styles.label}>Сумма:</span>
            <span className={styles.value}>{withdrawal.amount} USDT</span>
          </div>
          <div className={styles.resultRow}>
            <span className={styles.label}>Адрес:</span>
            <span className={styles.value}>{withdrawal.destination}</span>
          </div>
          <div className={styles.resultRow}>
            <span className={styles.label}>Статус:</span>
            <span className={`${styles.value} ${styles[`status${withdrawal.status}`]}`}>
              {withdrawal.status}
            </span>
          </div>
          <div className={styles.resultRow}>
            <span className={styles.label}>Создана:</span>
            <span className={styles.value}>
              {new Date(withdrawal.created_at).toLocaleString('ru-RU')}
            </span>
          </div>
        </div>
        <button
          className={styles.resetButton}
          onClick={resetAll}
        >
          Создать новую заявку
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <h1 className={styles.title}>Вывод средств</h1>

      {error && (
        <div className={styles.errorMessage} role="alert">
          {error}
        </div>
      )}

      <div className={styles.field}>
        <label htmlFor="amount" className={styles.label}>
          Сумма (USDT)
        </label>
        <input
          id="amount"
          type="number"
          step="0.01"
          min="0.01"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            if (formErrors.amount) {
              setFormErrors({ ...formErrors, amount: undefined });
            }
          }}
          className={`${styles.input} ${formErrors.amount ? styles.inputError : ''}`}
          placeholder="0.00"
          disabled={isSubmitting}
        />
        {formErrors.amount && (
          <span className={styles.fieldError}>{formErrors.amount}</span>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor="destination" className={styles.label}>
          Адрес получателя
        </label>
        <input
          id="destination"
          type="text"
          value={destination}
          onChange={(e) => {
            setDestination(e.target.value);
            if (formErrors.destination) {
              setFormErrors({ ...formErrors, destination: undefined });
            }
          }}
          className={`${styles.input} ${formErrors.destination ? styles.inputError : ''}`}
          placeholder="0x..."
          disabled={isSubmitting}
        />
        {formErrors.destination && (
          <span className={styles.fieldError}>{formErrors.destination}</span>
        )}
      </div>

      <div className={styles.field}>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={confirm}
            onChange={(e) => {
              setConfirm(e.target.checked);
              if (formErrors.confirm) {
                setFormErrors({ ...formErrors, confirm: undefined });
              }
            }}
            disabled={isSubmitting}
            className={styles.checkbox}
          />
          <span>Подтверждаю операцию вывода средств</span>
        </label>
        {formErrors.confirm && (
          <span className={styles.fieldError}>{formErrors.confirm}</span>
        )}
      </div>

      <button
        type="submit"
        disabled={!isFormValid}
        className={`${styles.submitButton} ${!isFormValid ? styles.submitButtonDisabled : ''}`}
      >
        {isSubmitting ? 'Отправка...' : 'Отправить заявку'}
      </button>
    </form>
  );
}
