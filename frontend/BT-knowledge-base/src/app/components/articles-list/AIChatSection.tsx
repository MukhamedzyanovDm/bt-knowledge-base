import { Robot, CircleNotch } from '@phosphor-icons/react';
import ReactMarkdown from 'react-markdown';
import { AIAnswer } from '../../types';

interface AIChatSectionProps {
  isLoading: boolean;
  answer: AIAnswer | null;
}

export function AIChatSection({ isLoading, answer }: AIChatSectionProps) {
  if (!isLoading && !answer) return null;

  return (
    <div className="px-4 sm:px-8 lg:px-12 pt-8">
      <div className="max-w-5xl bg-card border border-border border-l-[3px] border-l-tertiary rounded-[4px] p-6">
        <div className="flex items-center gap-2.5 mb-3">
          <Robot weight="bold" className="w-[15px] h-[15px] text-tertiary-text" aria-hidden="true" />
          <span className="label-caps text-[11px] text-tertiary-text">Ответ ИИ</span>
          {isLoading && (
            <CircleNotch weight="bold" className="w-4 h-4 animate-spin text-bronze" aria-hidden="true" />
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3" aria-hidden="true">
            <div className="h-4 bg-muted rounded-sm animate-pulse w-3/4" />
            <div className="h-4 bg-muted rounded-sm animate-pulse w-1/2" />
          </div>
        ) : answer && (
          <div className="prose prose-sm max-w-none text-foreground prose-p:my-2 prose-strong:font-semibold">
            <ReactMarkdown>{answer.answer || ''}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
}
