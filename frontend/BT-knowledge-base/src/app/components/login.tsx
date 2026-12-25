import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, ShieldCheck } from '@phosphor-icons/react';

export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Упрощённый вход на текущем этапе: авторизация и роли подключаются отдельно
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Ink panel */}
      <aside className="hidden lg:flex w-[46%] bg-foreground flex-col justify-between p-14">
        <div>
          <div className="font-display font-bold text-[18px] leading-none text-white">BlackTyres</div>
          <div className="label-caps text-[11px] text-[#B9B2A6] mt-2.5">Knowledge Base</div>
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
        <div className="w-full max-w-[360px]">
          <div className="lg:hidden mb-10">
            <div className="font-display font-bold text-[17px] leading-none text-foreground">BlackTyres</div>
            <div className="label-caps text-[11px] text-bronze mt-2">База знаний</div>
          </div>

          <div className="label-caps text-[11px] text-bronze mb-3">Вход в систему</div>
          <h2 className="text-[32px] font-bold tracking-[-0.02em] leading-tight text-foreground">Вход</h2>
          <p className="text-[14px] text-bronze mt-2">Введите рабочий email и пароль.</p>

          <form onSubmit={handleSubmit} className="mt-9 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label htmlFor="login-email" className="label-caps text-[11px] text-bronze">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-heritage h-12"
                placeholder="name@blacktyres.ru"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="login-password" className="label-caps text-[11px] text-bronze">
                Пароль
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-heritage h-12"
                placeholder="••••••••"
              />
            </div>

            <button type="submit" className="btn-primary w-full h-12 mt-2">
              Войти в систему
              <ArrowRight weight="bold" className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-9 pt-6 border-t border-border flex items-center gap-2.5 text-[12.5px] text-bronze">
            <ShieldCheck weight="bold" className="w-4 h-4 shrink-0" aria-hidden="true" />
            Доступ выдаёт администратор базы знаний
          </div>
        </div>
      </main>
    </div>
  );
}
