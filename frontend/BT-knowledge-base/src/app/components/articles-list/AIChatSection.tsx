import { Link } from 'react-router';
import { Bot, Loader2, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { AIAnswer } from '../../types';

interface AIChatSectionProps {
  isLoading: boolean;
  answer: AIAnswer | null;
}

export function AIChatSection({ isLoading, answer }: AIChatSectionProps) {
  if (!isLoading && !answer) return null;

  return (
    <div className="px-8 pt-6">
      <div className="max-w-5xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4 text-blue-700 font-semibold">
          <div className="p-2 bg-blue-600 rounded-lg">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <span>AI Ассистент</span>
          {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
          <Sparkles className="w-4 h-4 text-yellow-500 ml-auto" />
        </div>
        
        {isLoading ? (
          <div className="space-y-3">
            <div className="h-4 bg-blue-200/50 rounded animate-pulse w-3/4"></div>
            <div className="h-4 bg-blue-200/50 rounded animate-pulse w-1/2"></div>
          </div>
        ) : answer && (
          <div className="prose prose-blue max-w-none">
            <div className="text-gray-800 leading-relaxed">
              <ReactMarkdown>
                {answer.answer || ''}
              </ReactMarkdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
