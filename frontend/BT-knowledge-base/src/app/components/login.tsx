import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { ArrowRight, ShieldCheck, WarningCircle } from '@phosphor-icons/react';
import { useAuth } from '../auth';

export function Login() {
  const navigate = useNavigate();
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  // Уже авторизован — сразу в приложение
  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmedEmail = email.trim();
    const nextFieldErrors: { email?: string; password?: string } = {};
    if (!trimmedEmail) {
      nextFieldErrors.email = 'Укажите рабочий email';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextFieldErrors.email = 'Введите email в формате name@blacktyres.ru';
    }
    if (!password) {
      nextFieldErrors.password = 'Введите пароль';
    }
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0) {
      return;
    }
    const result = login(trimmedEmail, password);
    if (result.ok) {
      navigate('/');
    } else {
      setError(result.error || 'Не удалось войти');
    }
  };

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Ink panel */}
      <aside className="hidden lg:flex w-[46%] bg-foreground flex-col justify-between p-14">
        <div>
          <div className="font-display font-bold text-[19px] leading-none tracking-[-0.01em] text-white">BlackTyres</div>
          <div className="font-display text-[14px] font-normal leading-none text-[#B9B2A6] mt-0.5">База знаний</div>
        </div>

        <div className="max-w-[440px]">
          <div className="w-10 h-[3px] bg-tertiary mb-8" aria-hidden="true" />
          <h1 className="text-[42px] leading-[1.08] font-bold tracking-[-0.025em] text-white text-balance">
            База знаний, которая отвечает на вопросы
          </h1>
          <p className="mt-6 text-[15px] leading-relaxed text-[#B9B2A6] max-w-[380px]">
            Инструкции, регламенты и приказы в одном каталоге. ИИ-ассистент подскажет главное в каждой статье.
          </p>
        </div>

        <div className="label-caps text-[11px] text-[#B9B2A6]">Только для сотрудников BlackTyres</div>
      </aside>

      {/* Form */}
      <main className="flex-1 flex items-center justify-center px-6 py-14">
        <div className="w-full max-w-[380px]">
          <div className="lg:hidden mb-10">
            <div className="font-display font-bold text-[19px] leading-none tracking-[-0.01em] text-foreground">BlackTyres</div>
            <div className="font-display text-[14px] font-normal leading-none text-bronze mt-0.5">База знаний</div>
          </div>

          <h2 className="text-[32px] font-bold tracking-[-0.02em] leading-tight text-foreground">Вход</h2>
          <p className="text-[14px] text-bronze mt-2">Введите рабочий email и пароль.</p>

          <form onSubmit={handleSubmit} noValidate className="mt-9 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label htmlFor="login-email" className="label-caps text-[11px] text-bronze">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
                aria-invalid={fieldErrors.email ? true : undefined}
                aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                className="input-heritage h-12"
                placeholder="name@blacktyres.ru"
              />
              {fieldErrors.email && (
                <div id="login-email-error" role="alert" className="field-tooltip">
                  {fieldErrors.email}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="login-password" className="label-caps text-[11px] text-bronze">
                Пароль
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }}
                aria-invalid={fieldErrors.password ? true : undefined}
                aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                className="input-heritage h-12"
                placeholder="••••••••"
              />
              {fieldErrors.password && (
                <div id="login-password-error" role="alert" className="field-tooltip">
                  {fieldErrors.password}
                </div>
              )}
            </div>

            {error && (
              <div role="alert" className="flex items-start gap-2 text-[13.5px] text-destructive leading-snug">
                <WarningCircle weight="bold" className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" className="btn-primary w-full h-12 mt-1">
              Войти в систему
              <ArrowRight weight="bold" className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-6 flex items-center gap-2.5 text-[12.5px] text-bronze">
            <ShieldCheck weight="bold" className="w-4 h-4 shrink-0" aria-hidden="true" />
            Доступ выдаёт администратор базы знаний
          </div>
        </div>
      </main>
    </div>
  );
}
