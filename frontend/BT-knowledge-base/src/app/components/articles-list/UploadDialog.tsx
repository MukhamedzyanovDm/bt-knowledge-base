import { useState } from 'react';
import { Upload, Loader2, CheckCircle2, AlertCircle, ChevronDown } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../ui/dialog';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface UploadDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess: () => void;
}

type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

export function UploadDialog({ isOpen, onClose, onUploadSuccess }: UploadDialogProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);
  const [category, setCategory] = useState('INF');

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const uploadFile = async (file: File) => {
    if (!file.name.endsWith('.docx')) {
      setStatus('error');
      setErrorMessage('Поддерживаются только файлы .docx');
      return;
    }

    setStatus('uploading');
    setErrorMessage('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', category);

    try {
      const response = await fetch(`${API_BASE_URL}/upload-docx?category=${category}`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Ошибка при загрузке');
      }

      const data = await response.json();
      setUploadedFile(data.filename);
      setStatus('success');

      // Даём пользователю увидеть результат перед закрытием
      setTimeout(() => {
        onUploadSuccess();
        handleClose();
      }, 2000);
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(err.message || 'Произошла ошибка при загрузке файла');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      uploadFile(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadFile(file);
    }
  };

  const handleClose = () => {
    setStatus('idle');
    setErrorMessage('');
    setUploadedFile(null);
    setCategory('INF');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <div className="label-caps text-[11px] text-bronze">Новая статья</div>
          <DialogTitle className="text-[24px] font-bold tracking-[-0.02em] text-foreground">
            Загрузить инструкцию
          </DialogTitle>
          <DialogDescription className="text-[14px] text-bronze leading-relaxed">
            Файл .docx конвертируется в Markdown, картинки извлекаются, статья сразу попадает в каталог и в поиск ИИ.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5 mt-2">
          {/* Category */}
          <div className="flex flex-col gap-2">
            <label htmlFor="upload-category" className="label-caps text-[11px] text-bronze">
              Категория документа
            </label>
            <div className="relative">
              <select
                id="upload-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-heritage appearance-none pr-10 cursor-pointer"
                disabled={status === 'uploading'}
              >
                <option value="INF">Инструкция (INF)</option>
                <option value="REG">Регламент (REG)</option>
                <option value="DOC">Документ (DOC)</option>
                <option value="PRK">Приказ (PRK)</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-bronze"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Dropzone */}
          <div className="flex flex-col items-center justify-center">
            {status === 'idle' || status === 'uploading' ? (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`relative w-full h-[200px] border border-dashed rounded-[4px] flex flex-col items-center justify-center text-center px-6 transition-colors ${
                  isDragging ? 'border-tertiary bg-[#FFF7EB]' : 'border-[#D6D2CC] bg-card'
                } ${status === 'uploading' ? 'opacity-60 pointer-events-none' : ''}`}
              >
                {status === 'uploading' ? (
                  <>
                    <Loader2 className="w-8 h-8 text-foreground animate-spin mb-4" strokeWidth={1.5} aria-hidden="true" />
                    <p className="text-[15px] font-medium text-foreground">Обработка документа</p>
                    <p className="text-[13px] text-bronze mt-1">Конвертируем в Markdown и индексируем</p>
                  </>
                ) : (
                  <>
                    <div className="w-10 h-10 border border-border rounded-[4px] flex items-center justify-center mb-4 text-foreground">
                      <Upload className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <p className="text-[15px] font-medium text-foreground">
                      Перетащите файл сюда
                    </p>
                    <p className="text-[13px] text-bronze mt-1">или нажмите, чтобы выбрать .docx</p>
                    <input
                      type="file"
                      aria-label="Выбрать файл .docx"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      accept=".docx"
                      onChange={handleFileSelect}
                    />
                  </>
                )}
              </div>
            ) : status === 'success' ? (
              <div className="w-full h-[200px] bg-card border border-border rounded-[4px] flex flex-col items-center justify-center text-center px-6">
                <CheckCircle2 className="w-8 h-8 text-tertiary-text mb-4" strokeWidth={1.5} aria-hidden="true" />
                <div className="label-caps text-[11px] text-tertiary-text">Готово</div>
                <p className="text-[15px] font-medium text-foreground mt-2">Файл загружен и проиндексирован</p>
                <p className="text-[13px] text-bronze mt-1 break-all">{uploadedFile}</p>
              </div>
            ) : (
              <div className="w-full h-[200px] bg-card border border-border rounded-[4px] flex flex-col items-center justify-center text-center px-6">
                <AlertCircle className="w-8 h-8 text-destructive mb-3" strokeWidth={1.5} aria-hidden="true" />
                <div className="label-caps text-[11px] text-destructive">Ошибка загрузки</div>
                <p className="text-[14px] text-foreground mt-2 max-w-[360px] break-words">{errorMessage}</p>
                <button
                  type="button"
                  onClick={() => setStatus('idle')}
                  className="btn-secondary mt-4"
                >
                  Попробовать снова
                </button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
