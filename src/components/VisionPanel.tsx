import { Cctv } from "lucide-react";

/**
 * Reference frame: Pexels photo 2425131 (Luis Quintero, Pexels License), graded as CCTV, with the
 * person boxes and track IDs that Alpha Vision's detector (YOLO11m + ByteTrack, conf 0.35) produced on it.
 * Every value below is that detector's output on this one frame. Nothing here is live.
 */
const FRAME = "/projects/alpha-vision-cctv.webp";

const READOUT = [
  { label: "People detected", value: "7" },
  { label: "Track IDs", value: "7" },
  { label: "Model", value: "YOLO11m" },
  { label: "Source", value: "Reference" },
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

      <dl className="mt-2.5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
        {READOUT.map((item) => (
          <div key={item.label} className="bg-bg/85 px-3 py-2">
            <dt className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted sm:text-[9.5px]">{item.label}</dt>
            <dd className="mt-0.5 text-[13px] font-medium text-ink">{item.value}</dd>
          </div>
        ))}
      </dl>

      <figcaption className="px-1.5 pb-0.5 pt-2 text-[11px] leading-snug text-muted">
        Detector output on a reference frame, not live footage.
      </figcaption>
    </figure>
  );
}
