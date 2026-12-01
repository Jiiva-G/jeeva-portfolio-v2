import { BellRing, Cctv, ChevronRight, Cpu, Crosshair, Route, ScanSearch, User, Users, type LucideIcon } from "lucide-react";

/**
 * Reference frame: Pexels photo 2425131 (Luis Quintero, Pexels License), graded as CCTV, with the
 * person boxes and track IDs that Alpha Vision's detector (YOLO11m + ByteTrack, conf 0.35) produced on it.
 * Every value below is that detector's output on this one frame. Nothing here is live.
 */
const FRAME = "/projects/alpha-vision-cctv.webp";

const READOUT: { label: string; value: string; icon: LucideIcon }[] = [
  { label: "People detected", value: "7", icon: User },
  { label: "Track IDs", value: "7", icon: Crosshair },
  { label: "Model", value: "YOLO11m", icon: Cpu },
];

/** The pipeline the frame went through. Labels describe each stage, not a live state. */
const PIPELINE: { label: string; detail: string; icon: LucideIcon }[] = [
  { label: "CCTV stream", detail: "RTSP", icon: Cctv },
  { label: "YOLO11m", detail: "Detection", icon: ScanSearch },
  { label: "ByteTrack", detail: "Tracking", icon: Route },
  { label: "People count", detail: "7 in frame", icon: Users },
  { label: "Alert", detail: "Threshold rule", icon: BellRing },
];

/** Alpha Vision's camera view, presented as a single-camera monitoring panel. */
export default function VisionPanel() {
  return (
    <figure className="relative overflow-hidden rounded-2xl border border-accent/25 bg-surface/55 p-2.5 shadow-[0_30px_80px_-40px_rgb(var(--accent)/0.55)] backdrop-blur-md sm:p-3">
      {/* Hairline highlight along the top edge: the glass catching light. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-accent-bright/60 to-transparent" />

      <div className="flex items-center justify-between gap-3 px-1.5 pb-2.5 pt-1 font-mono text-[10px] uppercase tracking-[0.18em] sm:text-[11px]">
        <span className="flex min-w-0 items-center gap-2.5 text-ink">
          <Cctv size={15} className="shrink-0 text-accent-bright" aria-hidden="true" />
          <span className="truncate">
            CAM 01 <span className="text-muted">·</span> Corridor
          </span>
          <span className="shrink-0 rounded border border-line-strong px-1.5 py-0.5 text-[9px] tracking-[0.16em] text-muted sm:text-[10px]">Reference</span>
        </span>
        <span className="hidden shrink-0 text-accent-bright min-[420px]:inline lg:hidden xl:inline">YOLO11 + ByteTrack</span>
      </div>

      {/* Frame with the readout beside it from sm up; the readout drops below it on phones. */}
      <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_7.5rem]">
        <div className="relative overflow-hidden rounded-lg border border-accent/20 bg-bg">
          <img
            src={FRAME}
            width={1280}
            height={720}
            loading="lazy"
            decoding="async"
            alt="Reference CCTV frame of a covered walkway. Alpha Vision's detector outlines seven people and labels four of them Person 01 to Person 04."
            className="block aspect-video w-full object-cover"
          />
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-lg shadow-[inset_0_0_0_1px_rgb(var(--accent-bright)/0.08),inset_0_0_40px_rgb(5_7_13/0.35)]" />
        </div>

        <dl className="grid grid-cols-3 gap-2 sm:grid-cols-1 sm:grid-rows-3">
          {READOUT.map(({ label, value, icon: Icon }) => (
            <div key={label} className="flex flex-col justify-between rounded-lg border border-line bg-bg/85 px-3 py-2.5">
              <dt className="flex items-start gap-2 font-mono text-[9px] uppercase leading-tight tracking-[0.16em] text-muted sm:text-[9.5px]">
                <Icon size={14} className="shrink-0 text-accent-bright" aria-hidden="true" />
                {label}
              </dt>
              <dd className="mt-1.5 text-[13px] font-medium text-ink sm:text-[15px]">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <ol aria-label="Pipeline" className="mt-2.5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line min-[520px]:grid-cols-5">
        {PIPELINE.map(({ label, detail, icon: Icon }, i) => (
          <li key={label} className="relative flex items-center gap-2 bg-bg/85 px-2.5 py-2.5 last:col-span-2 min-[520px]:last:col-span-1">
            <Icon size={16} className="shrink-0 text-accent-bright" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block truncate font-mono text-[9px] uppercase tracking-[0.14em] text-muted">{label}</span>
              <span className="block truncate text-[11.5px] text-ink">{detail}</span>
            </span>
            {i < PIPELINE.length - 1 && (
              <ChevronRight size={12} className="absolute -right-[7px] z-10 hidden text-accent-bright min-[520px]:block" aria-hidden="true" />
            )}
          </li>
        ))}
      </ol>

      <figcaption className="px-1.5 pb-0.5 pt-2 text-[11px] leading-snug text-muted">
        Detector output on a reference frame, not live footage.
      </figcaption>
    </figure>
  );
}
