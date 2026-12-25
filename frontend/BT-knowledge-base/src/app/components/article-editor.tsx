import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowLeft,
  FloppyDisk,
  CircleNotch,
  Check,
  TextB,
  TextItalic,
  TextHTwo,
  TextHThree,
  ListBullets,
  ListNumbers,
  Quotes,
  Link as LinkIcon,
  Image as ImageIcon,
  ArrowCounterClockwise,
  ArrowClockwise,
  Code,
  TextAa,
} from '@phosphor-icons/react';
import { useEditor, useEditorState, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { Markdown } from 'tiptap-markdown';
import { fetchArticle, updateArticle } from '../api/client';
import { useAuth } from '../auth';
import { AccessDenied } from './access-denied';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

/* ───────────────────────── Markdown ↔ визуальный редактор ───────────────────────── */

const ANCHOR_LINE = /^<a id="([^"]+)"><\/a>\s*$/;

/** Убирает строки-якоря <a id="..."></a> из markdown (визуальный редактор их не показывает) */
function stripAnchors(markdown: string): { body: string; anchors: string[] } {
  const anchors: string[] = [];
  const kept: string[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    const m = line.trim().match(ANCHOR_LINE);
    if (m) anchors.push(m[1]);
    else kept.push(line);
  }
  return { body: kept.join('\n'), anchors };
}

/** Заголовок статьи — первая непустая строка; приводим её к виду "# Заголовок" */
function ensureTitleHeading(body: string): string {
  const lines = body.split(/\r?\n/);
  const idx = lines.findIndex((l) => l.trim().length > 0);
  if (idx === -1) return body;
  const first = lines[idx].trim();
  if (!first.startsWith('#')) {
    lines[idx] = `# ${first}`;
  }
  return lines.join('\n');
}

/** Возвращает якоря обратно перед заголовками H2 в исходном порядке */
function restoreAnchors(body: string, anchors: string[]): string {
  if (!anchors.length) return body;
  const lines = body.split(/\r?\n/);
  const out: string[] = [];
  let ai = 0;
  for (const line of lines) {
    if (/^##\s+/.test(line.trim()) && ai < anchors.length) {
      out.push(`<a id="${anchors[ai]}"></a>`);
      ai += 1;
    }
    out.push(line);
  }
  return out.join('\n');
}

/** Ссылки-якоря вида [текст](#Раздел) markdown-it кодирует в %D0%97... — возвращаем читаемый вид */
function normalizeAnchorLinks(markdown: string): string {
  return markdown.replace(/\]\(#([^)\s]+)\)/g, (match, frag: string) => {
    try {
      return `](#${decodeURIComponent(frag)})`;
    } catch {
      return match;
    }
  });
}

/** Картинки в статье хранятся с путями ../../assets/... — в редакторе показываем через API */
const AssetImage = Image.extend({
  renderHTML({ HTMLAttributes }) {
    const rawSrc = String(HTMLAttributes.src || '');
    const src = rawSrc.replace(/^(\.\.\/)+assets\//, `${API_BASE_URL}/assets/`);
    return ['img', { ...HTMLAttributes, src }];
  },
  addStorage() {
    return {
      markdown: {
        // Блочная картинка должна закрывать блок, иначе следующая строка прилипает к ней
        serialize(state: any, node: any) {
          const alt = state.esc(node.attrs.alt || '');
          const src = String(node.attrs.src || '').replace(/[()]/g, '\\$&');
          const title = node.attrs.title ? ` "${String(node.attrs.title).replace(/"/g, '\\"')}"` : '';
          state.write(`![${alt}](${src}${title})`);
          state.closeBlock(node);
        },
        parse: {},
      },
    };
  },
});

/* ───────────────────────── Страница: загрузка статьи ───────────────────────── */

export function ArticleEditor() {
  const { id } = useParams();
  const { can } = useAuth();
  const [loaded, setLoaded] = useState<{ body: string; anchors: string[] } | null>(null);
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    setLoadError('');
    setLoaded(null);
    fetchArticle(id)
      .then((article) => {
        const { body, anchors } = stripAnchors(article.content);
        setLoaded({ body: ensureTitleHeading(body), anchors });
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load article for editing:', err);
        setLoadError('Не удалось загрузить статью');
        setIsLoading(false);
      });
  }, [id]);

  if (!can('edit')) {
    return (
      <AccessDenied
        title="Редактирование недоступно"
        text="Изменять инструкции могут только редакторы и администраторы базы знаний."
      />
    );
  }

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <CircleNotch weight="bold" className="w-7 h-7 animate-spin text-foreground" aria-label="Загрузка статьи" />
      </div>
    );
  }

  if (loadError || !loaded || !id) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-background px-4 text-center">
        <div className="label-caps text-[11px] text-bronze mb-3">Ошибка</div>
        <h2 className="text-[24px] font-bold text-foreground">{loadError || 'Статья не найдена'}</h2>
        <Link to="/docs" className="btn-secondary mt-6">
          <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
          К списку статей
        </Link>
      </div>
    );
  }

  return <EditorForm key={id} id={id} initialBody={loaded.body} anchors={loaded.anchors} />;
}

/* ───────────────────────── Форма редактора ───────────────────────── */

interface EditorFormProps {
  id: string;
  initialBody: string;
  anchors: string[];
}

function EditorForm({ id, initialBody, anchors }: EditorFormProps) {
  const [savedBody, setSavedBody] = useState(initialBody);
  const [markdown, setMarkdown] = useState(initialBody);
  const [isSourceMode, setIsSourceMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, autolink: false },
      }),
      AssetImage,
      Markdown.configure({
        html: true,
        tightLists: true,
        bulletListMarker: '-',
        linkify: false,
        breaks: false,
        transformPastedText: true,
        transformCopiedText: true,
      }),
    ],
    content: initialBody,
    editorProps: {
      attributes: {
        class: 'focus:outline-none',
        lang: 'ru',
      },
    },
    onUpdate: ({ editor: e }) => {
      const md = (e.storage as any).markdown.getMarkdown() as string;
      setMarkdown(normalizeAnchorLinks(md));
      setJustSaved(false);
    },
  });

  const active = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      if (!e) {
        return {
          bold: false, italic: false, h2: false, h3: false,
          bullet: false, ordered: false, quote: false, link: false,
          canUndo: false, canRedo: false,
        };
      }
      return {
        bold: e.isActive('bold'),
        italic: e.isActive('italic'),
        h2: e.isActive('heading', { level: 2 }),
        h3: e.isActive('heading', { level: 3 }),
        bullet: e.isActive('bulletList'),
        ordered: e.isActive('orderedList'),
        quote: e.isActive('blockquote'),
        link: e.isActive('link'),
        canUndo: e.can().undo(),
        canRedo: e.can().redo(),
      };
    },
  }) ?? {
    bold: false, italic: false, h2: false, h3: false,
    bullet: false, ordered: false, quote: false, link: false,
    canUndo: false, canRedo: false,
  };

  const isDirty = markdown !== savedBody;

  const handleSave = useCallback(async () => {
    if (!isDirty || isSaving) return;
    setIsSaving(true);
    setSaveError('');
    setJustSaved(false);
    try {
      const full = restoreAnchors(normalizeAnchorLinks(markdown), anchors);
      await updateArticle(id, full);
      setSavedBody(markdown);
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 3000);
    } catch (err: any) {
      setSaveError(err?.message || 'Не удалось сохранить статью');
    } finally {
      setIsSaving(false);
    }
  }, [id, markdown, savedBody, anchors, isDirty, isSaving]);

  // Cmd/Ctrl + S — сохранить
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave]);

  // Предупреждение при закрытии вкладки с несохранёнными правками
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const toggleSourceMode = () => {
    if (isSourceMode) {
      // Из разметки в визуальный режим
      editor?.commands.setContent(markdown, { emitUpdate: false });
      setIsSourceMode(false);
    } else {
      // Визуальный режим уже синхронизирует markdown через onUpdate
      setIsSourceMode(true);
    }
  };

  const setLink = () => {
    if (!editor) return;
    const prev = (editor.getAttributes('link').href as string | undefined) || '';
    const url = window.prompt('Адрес ссылки: https://... или якорь #НазваниеРаздела', prev);
    if (url === null) return;
    if (url.trim() === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  const addImage = () => {
    if (!editor) return;
    const url = window.prompt('Путь к картинке: ../../assets/images/папка/файл.png или https://...', '');
    if (!url || !url.trim()) return;
    editor.chain().focus().setImage({ src: url.trim() }).run();
  };

  const proseClasses = useMemo(
    () => `prose prose-neutral max-w-none
      prose-headings:font-sans prose-headings:text-foreground prose-headings:tracking-[-0.015em]
      prose-h1:text-[32px] sm:prose-h1:text-[36px] prose-h1:font-bold prose-h1:leading-[1.1] prose-h1:mb-6
      prose-h2:text-[24px] prose-h2:mt-12 prose-h2:mb-5 prose-h2:font-semibold
      prose-h3:text-[19px] prose-h3:mt-9 prose-h3:mb-3 prose-h3:font-semibold
      prose-p:text-[16px] prose-p:leading-[1.7] prose-p:text-foreground/90 prose-p:my-4
      prose-li:text-[16px] prose-li:leading-[1.65] prose-li:text-foreground/90 prose-li:my-1.5
      prose-a:text-tertiary-text prose-a:underline prose-a:decoration-tertiary/50 prose-a:underline-offset-4 prose-a:font-medium
      prose-strong:text-foreground prose-strong:font-semibold
      prose-blockquote:border-l-tertiary prose-blockquote:not-italic prose-blockquote:text-bronze
      prose-hr:border-border
      prose-img:my-0`,
    [],
  );

  // В визуальном режиме форматирование доступно, в разметке — нет
  const fmtDisabled = isSourceMode || !editor;

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <header className="px-4 sm:px-8 lg:px-12 pt-6 lg:pt-8 pb-5 border-b border-border flex-shrink-0">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <Link
              to={`/articles/${id}`}
              className="inline-flex items-center gap-2 label-caps text-[11px] text-bronze hover:text-foreground transition-colors"
            >
              <ArrowLeft weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              Назад к статье
            </Link>
            <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] leading-tight text-foreground">
                Редактор статьи
              </h1>
              <span className="text-[13px] text-bronze" aria-live="polite">
                {justSaved ? (
                  <span className="inline-flex items-center gap-1.5 text-tertiary-text font-medium">
                    <Check weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    Сохранено и переиндексировано
                  </span>
                ) : isDirty ? (
                  'Есть несохранённые изменения'
                ) : (
                  'Все изменения сохранены'
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link to={`/articles/${id}`} className="btn-secondary">
              Отмена
            </Link>
            <button
              type="button"
              onClick={handleSave}
              disabled={!isDirty || isSaving}
              className="btn-primary"
            >
              {isSaving ? (
                <CircleNotch weight="bold" className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <FloppyDisk weight="bold" className="w-4 h-4" aria-hidden="true" />
              )}
              {isSaving ? 'Сохранение…' : 'Сохранить'}
            </button>
          </div>
        </div>
        {saveError && (
          <div className="max-w-[1400px] mx-auto mt-3 text-[13px] text-destructive" role="alert">
            {saveError}
          </div>
        )}
      </header>

      {/* Toolbar */}
      <div className="border-b border-border flex-shrink-0 bg-background">
        <div
          role="toolbar"
          aria-label="Форматирование текста"
          className="px-4 sm:px-8 lg:px-12 py-2 max-w-[1400px] mx-auto flex items-center gap-1 overflow-x-auto"
        >
          <ToolbarButton label="Отменить (Ctrl+Z)" disabled={fmtDisabled || !active.canUndo} onClick={() => editor?.chain().focus().undo().run()}>
            <ArrowCounterClockwise weight="bold" className="w-[18px] h-[18px]" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton label="Повторить (Ctrl+Shift+Z)" disabled={fmtDisabled || !active.canRedo} onClick={() => editor?.chain().focus().redo().run()}>
            <ArrowClockwise weight="bold" className="w-[18px] h-[18px]" aria-hidden="true" />
          </ToolbarButton>

          <ToolbarDivider />

          <ToolbarButton label="Заголовок раздела" active={active.h2} disabled={fmtDisabled} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>
            <TextHTwo weight="bold" className="w-[18px] h-[18px]" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton label="Подзаголовок" active={active.h3} disabled={fmtDisabled} onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}>
            <TextHThree weight="bold" className="w-[18px] h-[18px]" aria-hidden="true" />
          </ToolbarButton>

          <ToolbarDivider />

          <ToolbarButton label="Жирный (Ctrl+B)" active={active.bold} disabled={fmtDisabled} onClick={() => editor?.chain().focus().toggleBold().run()}>
            <TextB weight="bold" className="w-[18px] h-[18px]" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton label="Курсив (Ctrl+I)" active={active.italic} disabled={fmtDisabled} onClick={() => editor?.chain().focus().toggleItalic().run()}>
            <TextItalic weight="bold" className="w-[18px] h-[18px]" aria-hidden="true" />
          </ToolbarButton>

          <ToolbarDivider />

          <ToolbarButton label="Маркированный список" active={active.bullet} disabled={fmtDisabled} onClick={() => editor?.chain().focus().toggleBulletList().run()}>
            <ListBullets weight="bold" className="w-[18px] h-[18px]" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton label="Нумерованный список" active={active.ordered} disabled={fmtDisabled} onClick={() => editor?.chain().focus().toggleOrderedList().run()}>
            <ListNumbers weight="bold" className="w-[18px] h-[18px]" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton label="Цитата" active={active.quote} disabled={fmtDisabled} onClick={() => editor?.chain().focus().toggleBlockquote().run()}>
            <Quotes weight="bold" className="w-[18px] h-[18px]" aria-hidden="true" />
          </ToolbarButton>

          <ToolbarDivider />

          <ToolbarButton label="Ссылка" active={active.link} disabled={fmtDisabled} onClick={setLink}>
            <LinkIcon weight="bold" className="w-[18px] h-[18px]" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton label="Картинка" disabled={fmtDisabled} onClick={addImage}>
            <ImageIcon weight="bold" className="w-[18px] h-[18px]" aria-hidden="true" />
          </ToolbarButton>

          <div className="flex-1 min-w-3" />

          <button
            type="button"
            onClick={toggleSourceMode}
            aria-pressed={isSourceMode}
            title={isSourceMode ? 'Вернуться к визуальному редактору' : 'Показать Markdown-разметку'}
            className={`inline-flex items-center gap-2 h-9 px-3 rounded-[4px] font-display text-[12px] font-semibold uppercase tracking-[0.06em] border transition-colors whitespace-nowrap ${
              isSourceMode
                ? 'border-tertiary bg-[#FFF7EB] text-foreground'
                : 'border-transparent text-bronze hover:text-foreground'
            }`}
          >
            {isSourceMode ? (
              <TextAa weight="bold" className="w-[18px] h-[18px]" aria-hidden="true" />
            ) : (
              <Code weight="bold" className="w-[18px] h-[18px]" aria-hidden="true" />
            )}
            {isSourceMode ? 'Визуально' : 'Разметка'}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-auto px-4 sm:px-8 lg:px-12 py-6 sm:py-8">
        <div className="max-w-[880px] mx-auto bg-card border border-border rounded-[8px] px-5 sm:px-14 py-7 sm:py-12">
          {isSourceMode ? (
            <textarea
              value={markdown}
              onChange={(e) => {
                setMarkdown(e.target.value);
                setJustSaved(false);
              }}
              spellCheck={false}
              aria-label="Текст статьи в формате Markdown"
              className="w-full min-h-[520px] resize-y bg-card font-mono text-[13.5px] leading-[1.7] text-foreground focus:outline-none"
            />
          ) : (
            <div className={proseClasses}>
              <EditorContent editor={editor} className="tiptap-editor" />
            </div>
          )}
        </div>
        <p className="max-w-[880px] mx-auto mt-4 text-[12.5px] text-bronze">
          {isSourceMode
            ? 'Режим разметки: Markdown-текст, как в файле статьи. Переключите «Визуально», чтобы продолжить с форматированием.'
            : 'Выделите текст и используйте панель форматирования. Картинки и ссылки добавляются кнопками справа. Cmd/Ctrl + S — сохранить.'}
        </p>
      </div>
    </div>
  );
}

/* ───────────────────────── Элементы панели ───────────────────────── */

function ToolbarButton({
  label,
  onClick,
  active = false,
  disabled = false,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={`inline-flex items-center justify-center shrink-0 w-9 h-9 rounded-[4px] border transition-colors ${
        active
          ? 'border-tertiary bg-[#FFF7EB] text-foreground'
          : 'border-transparent text-bronze hover:text-foreground hover:bg-card hover:border-border'
      } disabled:opacity-35 disabled:pointer-events-none`}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <span className="w-px h-5 bg-border mx-1.5 shrink-0" aria-hidden="true" />;
}
