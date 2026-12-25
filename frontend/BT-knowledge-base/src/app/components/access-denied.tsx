import { Link } from 'react-router';
import { ArrowLeft, LockKey } from '@phosphor-icons/react';

interface AccessDeniedProps {
  title?: string;
  text?: string;
}

export function AccessDenied({
  title = 'Недостаточно прав',
  text = 'Эта страница доступна только администраторам базы знаний. Обратитесь к администратору, если нужен доступ.',
}: AccessDeniedProps) {
  return (
    <div className="h-full flex flex-col items-center justify-center bg-background px-4 text-center">
      <div className="w-12 h-12 rounded-[8px] bg-card border border-border flex items-center justify-center mb-5 text-bronze">
        <LockKey weight="bold" className="w-5 h-5" aria-hidden="true" />
      </div>
      <h2 className="text-[24px] font-bold tracking-[-0.02em] text-foreground">{title}</h2>
      <p className="text-[14.5px] text-bronze mt-2 max-w-[420px] leading-relaxed">{text}</p>
      <Link to="/" className="btn-secondary mt-6">
        <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
        На главную
      </Link>
    </div>
  );
}
