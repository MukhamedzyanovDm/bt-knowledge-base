import { useState, useEffect } from 'react';
import { Link, useParams, useLocation } from 'react-router';
import { Edit, Clock, Tag, ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { Article } from '../types';
import { fetchArticle, fetchArticleSummary } from '../api/client';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export function ArticleView() {
  const { id } = useParams();
  const location = useLocation();
  const [article, setArticle] = useState<Article | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [summary, setSummary] = useState<string | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);

  // Get search query from URL if available
  const queryParams = new URLSearchParams(location.search);
  const searchQuery = queryParams.get('q') || undefined;

  useEffect(() => {
    if (!id) return;
    
    setIsLoading(true);
    fetchArticle(id)
      .then(data => {
        setArticle(data);
        setIsLoading(false);
        
        // Fetch summary once article is loaded with streaming
        setIsSummaryLoading(true);
        setSummary(''); // Clear previous summary
        
        fetchArticleSummary(id, searchQuery, (chunk) => {
          setSummary(prev => (prev || '') + chunk);
          setIsSummaryLoading(false); // Hide spinner as soon as first chunk arrives
        })
          .catch(err => {
            console.error('Failed to fetch summary:', err);
            setIsSummaryLoading(false);
          });
      })
      .catch(err => {
        console.error('Failed to fetch article:', err);
        setIsLoading(false);
      });
  }, [id, searchQuery]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500">
        Статья не найдена
      </div>
    );
  }

  const lines = article.content.split(/\r?\n/);
  const bodyContent = lines.slice(1).join('\n');

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-8 py-6">
        <div className="max-w-4xl w-full">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Назад к списку
          </Link>

          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h1 className="text-3xl font-semibold text-gray-900 tracking-tight">{article.title}</h1>
              <div className="flex items-center gap-4 mt-3 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <Tag className="w-4 h-4" />
                  <span className="font-medium">{article.category}</span>
                </div>
                <div className="flex items-center gap-1 border-l pl-4 border-gray-300">
                  <Clock className="w-4 h-4" />
                  <span>{article.lastUpdated}</span>
                </div>
              </div>
            </div>
            <Link
              to={`/articles/${id}/edit`}
              className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition-all shadow-sm hover:shadow-md"
            >
              <Edit className="w-4 h-4" />
              Редактировать
            </Link>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-8 scroll-smooth">
        <div className="max-w-4xl bg-white border border-gray-200 rounded-2xl p-12 shadow-sm mb-12">
          
          {/* AI Summary Block */}
          {(isSummaryLoading || summary) && (
            <div className="mb-10 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-3 text-blue-700 font-semibold">
                <div className="p-1.5 bg-blue-600 rounded-lg">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <span>ИИ Ассистент</span>
                {isSummaryLoading && <Loader2 className="w-4 h-4 animate-spin ml-2" />}
              </div>
              
              {isSummaryLoading ? (
                <div className="space-y-2 py-2"> 
                  <div className="h-3 bg-blue-200/50 rounded animate-pulse w-3/4"></div>
                  <div className="h-3 bg-blue-200/50 rounded animate-pulse w-1/2"></div>
                </div>
              ) : summary && (
                <div className="prose prose-sm prose-blue max-w-none text-gray-700 leading-relaxed">
                  <ReactMarkdown>{summary}</ReactMarkdown>
                </div>
              )}
            </div>
          )}

          <article className="prose prose-slate max-w-none 
            prose-headings:font-semibold prose-headings:text-gray-900
            prose-h2:text-xl prose-h2:mt-10 prose-h2:mb-6 prose-h2:border-none prose-h2:pb-0
            prose-p:text-gray-700 prose-p:leading-relaxed prose-p:my-4
            prose-li:text-gray-700 prose-li:my-1
            prose-img:rounded-2xl prose-img:shadow-none">
            <ReactMarkdown 
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeRaw]}
              components={{
                img: ({node, ...props}) => {
                  let src = props.src;
                  if (src) {
                    src = src.replace(/^(\.\.\/)+assets\//, `${API_BASE_URL}/assets/`);
                  }
                  return (
                    <span className="block my-12 group">
                      <img {...props} src={src} className="max-w-[75%] h-auto text-left border border-gray-50 shadow-2xl transition-transform duration-300 group-hover:scale-[1.01]" />
                      {props.alt && (
                        <span className="block text-left text-sm text-gray-500 mt-4 italic">
                          {props.alt}
                        </span>
                      )}
                    </span>
                  );
                },
                a: ({node, children, ...props}) => {
                  if (props.href?.startsWith('#')) {
                    return <a {...props} className="text-blue-600 hover:text-blue-800 underline decoration-blue-200 underline-offset-4 font-medium">{children}</a>
                  }
                  return <a {...props} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 underline decoration-blue-200 underline-offset-4 font-medium">{children}</a>
                }
              }}
            >
              {bodyContent}
            </ReactMarkdown>
          </article>
        </div>
      </div>
    </div>
  );
}
