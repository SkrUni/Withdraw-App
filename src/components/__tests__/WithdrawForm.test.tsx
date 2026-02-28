import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import WithdrawForm from '../WithdrawForm';
import { useWithdrawalStore } from '@/store/withdrawalStore';
import * as apiModule from '@/lib/api';

// Мокаем API клиент
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  apiClient: {
    createWithdrawal: jest.fn(),
    getWithdrawal: jest.fn(),
  },
  generateIdempotencyKey: jest.fn(() => 'test-key-123'),
}));

describe('WithdrawForm', () => {
  beforeEach(() => {
    useWithdrawalStore.getState().reset();
    jest.clearAllMocks();
  });

  test('happy-path submit - успешное создание заявки', async () => {
    const user = userEvent.setup();
    const mockCreate = apiModule.apiClient.createWithdrawal as jest.Mock;
    const mockGet = apiModule.apiClient.getWithdrawal as jest.Mock;

    const mockWithdrawal = {
      id: 'withdrawal-123',
      amount: 100,
      destination: '0x1234567890abcdef',
      status: 'pending',
      created_at: '2024-01-01T00:00:00Z',
    };

    mockCreate.mockResolvedValue({ id: 'withdrawal-123' });
    mockGet.mockResolvedValue(mockWithdrawal);

    render(<WithdrawForm />);

    // Заполняем форму
    await user.type(screen.getByLabelText(/сумма/i), '100');
    await user.type(screen.getByLabelText(/адрес получателя/i), '0x1234567890abcdef');
    await user.click(screen.getByLabelText(/подтверждаю/i));

    // Отправляем форму
    const submitButton = screen.getByRole('button', { name: /отправить заявку/i });
    expect(submitButton).not.toBeDisabled();
    await user.click(submitButton);

    // Проверяем, что кнопка заблокирована во время отправки
    expect(screen.getByRole('button', { name: /отправка/i })).toBeDisabled();

    // Ждем успешного результата
    await waitFor(() => {
      expect(screen.getByText(/заявка создана/i)).toBeInTheDocument();
    });

    expect(screen.getByText('withdrawal-123')).toBeInTheDocument();
    expect(screen.getByText('100 USDT')).toBeInTheDocument();
    expect(screen.getByText('0x1234567890abcdef')).toBeInTheDocument();
    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledTimes(1);
  });

  test('ошибка API - отображается понятное сообщение', async () => {
    const user = userEvent.setup();
    const mockCreate = apiModule.apiClient.createWithdrawal as jest.Mock;

    mockCreate.mockRejectedValue(new Error('Заявка с такими параметрами уже существует'));

    render(<WithdrawForm />);

    await user.type(screen.getByLabelText(/сумма/i), '100');
    await user.type(screen.getByLabelText(/адрес получателя/i), '0x1234567890abcdef');
    await user.click(screen.getByLabelText(/подтверждаю/i));

    await user.click(screen.getByRole('button', { name: /отправить заявку/i }));

    await waitFor(() => {
      expect(screen.getByText(/заявка с такими параметрами уже существует/i)).toBeInTheDocument();
    });

    // Форма должна остаться доступной для редактирования
    expect(screen.getByLabelText(/сумма/i)).not.toBeDisabled();
  });

  test('защита от двойного submit - кнопка блокируется', async () => {
    const user = userEvent.setup();
    const mockCreate = apiModule.apiClient.createWithdrawal as jest.Mock;

    // Делаем запрос долгим
    mockCreate.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ id: 'test' }), 1000))
    );

    render(<WithdrawForm />);

    await user.type(screen.getByLabelText(/сумма/i), '100');
    await user.type(screen.getByLabelText(/адрес получателя/i), '0x1234567890abcdef');
    await user.click(screen.getByLabelText(/подтверждаю/i));

    const submitButton = screen.getByRole('button', { name: /отправить заявку/i });
    await user.click(submitButton);

    // Пытаемся нажать еще раз
    const loadingButton = screen.getByRole('button', { name: /отправка/i });
    expect(loadingButton).toBeDisabled();

    // Проверяем, что запрос был отправлен только один раз
    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledTimes(1);
    });
  });
});
