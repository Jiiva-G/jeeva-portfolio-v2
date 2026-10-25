import { orgs, type System } from "@/data/portfolio";
import { cn } from "@/lib/utils";

/**
 * Who a system was built for: the company (linked where it has a public site) or an independent
 * project marker, plus an optional role note and status.
 */
export default function Attribution({ system, className }: { system: System; className?: string }) {
  const org = orgs[system.org];
  return (
    <p className={cn("flex flex-wrap items-center gap-x-2.5 gap-y-1.5 font-mono text-[10.5px] uppercase tracking-[0.18em] text-muted", className)}>
      {system.org === "independent" ? (
        <span className="rounded-full border border-accent/50 bg-accent/10 px-2 py-0.5 text-accent-bright">{org.name}</span>
      ) : org.href ? (
        <a
          href={org.href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-ink/85 underline decoration-accent/40 underline-offset-4 transition-colors hover:text-ink hover:decoration-accent"
        >
          {org.name}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : (
        <span className="text-ink/85">{org.name}</span>
      )}
      {system.role && <span>· {system.role}</span>}
      {system.status && <span className="rounded-full border border-line-strong px-2 py-0.5 text-muted">{system.status}</span>}
    </p>
  );
}
