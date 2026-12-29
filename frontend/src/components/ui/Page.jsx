import { ArrowLeft } from "lucide-react";

/** Title row of a dashboard page. `description` and `children` follow the title. */
export function PageHeader({ title, description, badge, action, onBack, children }) {
  return (
    <header className={`flex items-start md:items-center gap-1 md:gap-0 pr-5 md:pr-12 py-6 md:py-9 md:min-h-[136px] ${onBack ? "pl-3 md:pl-1.5" : "pl-5 md:pl-12"}`}>
      {onBack && (
        <button
          onClick={onBack}
          aria-label="Back"
          className="shrink-0 w-11 h-11 -mt-1 md:mt-0 md:-mr-0.5 inline-flex items-center justify-center hover:bg-hover transition-colors"
        >
          <ArrowLeft className="w-5 h-5" strokeWidth={1.6} />
        </button>
      )}
      <div className="min-w-0 flex-1 flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="min-w-0 text-[26px] md:text-[30px] leading-[1.15] font-medium tracking-[-0.028em] [overflow-wrap:anywhere]">{title}</h1>
            {badge}
          </div>
          {description && <p className="mt-1.5 max-w-[72ch] text-[15px] text-ink-soft [overflow-wrap:anywhere]">{description}</p>}
          {children}
        </div>
        {action}
      </div>
    </header>
  );
}

/** The slim band in the brand's own colour. Page content hangs from it. */
export function Band({ children, className = "" }) {
  return (
    <div className={`min-h-[52px] py-3.5 px-5 md:px-12 flex flex-wrap items-center gap-x-9 gap-y-1.5 bg-band text-band-ink text-[15px] leading-6 font-medium transition-colors duration-500 ${className}`}>
      {children}
    </div>
  );
}

/** Part of a form or settings page: its name on the left, its content on the right. */
export function FormSection({ title, tone, children }) {
  return (
    <section className="grid md:grid-cols-[200px_minmax(0,1fr)] gap-x-10 gap-y-5 py-9 border-t border-line first:border-t-0">
      <h2 className={`text-lg leading-snug font-medium ${tone === "danger" ? "text-danger" : ""}`}>{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
