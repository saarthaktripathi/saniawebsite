import type { Step } from "@/content/types";

export function Steps({ steps, tone = "light" }: { steps: Step[]; tone?: "light" | "dark" }) {
  return (
    <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" data-reveal="stagger">
      {steps.map((s, i) => (
        <li key={s.title} className={`flex gap-4 rounded-card p-6 ${tone === "dark" ? "bg-surface/10" : "bg-surface shadow-card"}`}>
          <span
            aria-hidden
            className={`grid size-10 shrink-0 place-items-center rounded-full text-small font-extrabold ${
              tone === "dark" ? "bg-white text-royal" : "bg-royal text-white"
            }`}
          >
            {i + 1}
          </span>
          <div>
            <h3 className={`text-h4 font-bold ${tone === "dark" ? "text-white" : ""}`}>
              <span className="sr-only">Step {i + 1}: </span>
              {s.title}
            </h3>
            <p className={`mt-2 text-small md:text-body ${tone === "dark" ? "text-white/85" : "text-fg-muted"}`}>{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function CheckList({ items, columns = 2 }: { items: string[]; columns?: 1 | 2 }) {
  return (
    <ul className={`grid gap-3 ${columns === 2 ? "md:grid-cols-2" : ""}`} data-reveal="stagger">
      {items.map((item) => (
        <li key={item} className="flex gap-3 rounded-control bg-surface p-4 text-small shadow-card md:text-body">
          <svg aria-hidden viewBox="0 0 20 20" className="mt-1 size-5 shrink-0 text-accent" fill="currentColor">
            <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
          </svg>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
