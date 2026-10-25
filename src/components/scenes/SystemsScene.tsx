import { useRef, useState } from "react";
import { systems, type System } from "@/data/portfolio";
import { VIEW_SHIFT } from "@/lib/sceneStore";
import ProjectDialog from "../ProjectDialog";
import ProjectModule from "../ProjectModule";
import VisionPanel from "../VisionPanel";
import { Eyebrow, Reveal } from "../primitives";
import SceneBlock from "./SceneBlock";

export default function SystemsScene() {
  const [selected, setSelected] = useState<System | null>(null);
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);

  return (
    <section id="systems" tabIndex={-1} aria-labelledby="systems-title" className="relative outline-none">
      {systems.map((system, i) => (
        <SceneBlock
          key={system.id}
          as="div"
          id={`system-${system.id}`}
          scene="systems"
          stage={system.stage}
          // Text on the opposite side to where the camera frames this system's environment.
          align={VIEW_SHIFT[system.stage] < 0 ? "left" : "right"}
          // Taller blocks give the camera time to travel through each pipeline.
          // Compact screens: Alpha Vision's panel sits in the flow directly above its text.
          className={system.id === "alpha-vision" ? "max-lg:flex-col max-lg:justify-end max-lg:pt-24 lg:min-h-[150vh]" : "lg:min-h-[150vh]"}
          panelClassName="lg:max-w-[31rem]"
          aside={
            // Alpha Vision's camera view is an HTML panel rather than a 3D formation; its text sits left.
            system.id === "alpha-vision" && (
              <div className="w-full lg:pointer-events-none lg:absolute lg:inset-0">
                <div className="mx-auto flex w-full max-w-[84rem] justify-center px-5 sm:px-8 lg:h-full lg:items-center lg:justify-end lg:px-16">
                  {/* Scroll-linked entrance: useSceneScroll measures this wrapper and sets --reveal; the inner layer moves. */}
                  <div data-scroll-reveal className="pointer-events-auto w-full max-w-[min(40rem,calc((100svh_-_7rem)_*_1.5))] lg:w-[min(46rem,calc(100%_-_31rem_-_3.5rem))] lg:max-w-none">
                    <div className="scroll-reveal">
                      <VisionPanel />
                    </div>
                  </div>
                </div>
              </div>
            )
          }
        >
          {i === 0 && (
            <Reveal className="mb-12">
              <Eyebrow scene="systems" />
              <h2 id="systems-title" className="mt-6 text-balance text-[clamp(2rem,3.8vw,3rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-ink">
                Selected systems
              </h2>
              <p className="mt-3 max-w-[28rem] text-[15px] leading-relaxed text-muted">Keep scrolling — each system assembles itself as you move through it.</p>
            </Reveal>
          )}
          <Reveal delay={0.05}>
            <ProjectModule
              system={system}
              onOpen={(el) => {
                opener.current = el;
                setSelected(system);
                setOpen(true);
              }}
            />
          </Reveal>
        </SceneBlock>
      ))}

      <ProjectDialog system={selected} open={open} onOpenChange={setOpen} returnFocusTo={opener.current} />
    </section>
  );
}
