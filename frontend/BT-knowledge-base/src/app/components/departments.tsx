import { Link } from 'react-router';
import { DEPARTMENTS, DOC_TYPES, getDepartmentNameLines } from '../data/departments';

export function Departments() {
  return (
    <div className="h-full flex flex-col bg-background">
      <header className="px-4 sm:px-8 lg:px-12 pt-7 sm:pt-10 pb-6 sm:pb-8 border-b border-border flex-shrink-0">
        <div className="max-w-5xl">
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.02em] leading-[1.05] text-foreground">
            Структура компании
          </h1>
          <p className="text-[14.5px] text-bronze mt-2.5 leading-snug">
            Выберите отдел, чтобы открыть его инструкции, регламенты и другие документы.
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 sm:px-8 lg:px-12 py-6 sm:py-8 pb-16">
          <div className="max-w-5xl grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DEPARTMENTS.map((department) => {
              const Icon = department.icon;
              return (
              <section
                key={department.slug}
                className="bg-card border border-border rounded-[8px] p-5 sm:p-6 flex flex-col transition-[border-color,box-shadow] duration-150 hover:border-tertiary hover:shadow-[0_0_0_3px_rgba(255,147,0,0.3)] focus-within:border-tertiary focus-within:shadow-[0_0_0_3px_rgba(255,147,0,0.3)]"
              >
                <h2 className="min-h-[2.4em] flex items-start gap-3 text-[18px] font-semibold leading-[1.2] tracking-[-0.01em] text-foreground">
                  <span className="w-8 h-8 mt-[-3px] shrink-0 rounded-[6px] bg-background border border-border flex items-center justify-center text-bronze">
                    <Icon weight="bold" className="w-[17px] h-[17px]" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 break-words pt-[3px]">
                    {getDepartmentNameLines(department.name).map((line, i) => (
                      <span key={i} className="block">{line}</span>
                    ))}
                  </span>
                </h2>

                <ul className="mt-5 pt-3 border-t border-border flex flex-col">
                  {DOC_TYPES.map((docType) => (
                    <li key={docType.key}>
                      <Link
                        to={`/docs?department=${department.slug}&type=${docType.key}`}
                        className="flex items-center py-1.5 text-[14.5px] text-bronze hover:text-tertiary-text transition-colors"
                      >
                        {docType.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
