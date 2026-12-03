// Builds public/voice-knowledge.json, the portfolio content the voice assistant answers from.
// Runs before `vite build` and `vite dev` (see package.json). The voice-agent backend fetches the
// published file at startup and refreshes it daily.
//
// Fields are copied by explicit allowlist, so anything added to portfolio.ts later stays out until
// it is listed here. Left out on purpose: contact email, portrait and resume paths, 3D scene data.
//
// knowledge/work.md (work history drafted from AI chat exports, see knowledge/README.md) is added
// as "work" only once it is marked reviewed and has no [REVIEW] items left; otherwise the build
// fails, so an unreviewed draft can never be published.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { capabilities, education, experience, links, orgs, profile, skillGroups, systems } from "../src/data/portfolio.ts";
import { reviewedWork } from "./work-knowledge-lib.ts";

export const SCHEMA_VERSION = 1;

const WORK_MD = join(dirname(fileURLToPath(import.meta.url)), "..", "knowledge", "work.md");

/** The reviewed work notes, "" when there are none; throws when knowledge/work.md isn't publishable. */
export function workNotes(path = WORK_MD): string {
  if (!existsSync(path)) return "";
  const result = reviewedWork(readFileSync(path, "utf8"));
  if ("error" in result) throw new Error(`${result.error}. Review it (knowledge/README.md) or remove it before building.`);
  return result.text;
}

export function buildVoiceKnowledge(work = workNotes()) {
  return {
    schemaVersion: SCHEMA_VERSION,
    source: "https://jeevag.in",
    profile: {
      name: profile.name,
      title: profile.title,
      roles: profile.roles,
      positioning: profile.positioning,
      intro: profile.intro,
      domains: profile.domains,
      beyondEngineering: profile.beyond,
      location: profile.location,
      currentCompany: profile.current.company,
      currentFocus: profile.current.focus,
    },
    publicLinks: { github: links.github, linkedin: links.linkedin },
    capabilities: capabilities.map((c) => ({ title: c.title, summary: c.summary, skills: c.nodes })),
    projects: systems.map((s) => ({
      name: s.name,
      kind: s.kicker,
      builtFor: orgs[s.org].name,
      role: s.role,
      status: s.status ?? "Built",
      summary: s.summary,
      description: s.description,
      context: s.context,
      contribution: s.contribution,
      inProgress: s.inProgress ?? [],
      stack: s.stack,
      links: (s.links ?? []).map((l) => ({ label: l.label, note: l.note })),
    })),
    skills: skillGroups.map((g) => ({ group: g.label, skills: g.skills })),
    experience: experience.map((r) => ({
      company: r.company,
      title: r.title,
      period: r.period,
      location: r.location,
      summary: r.summary,
      areas: (r.areas ?? []).map((a) => `${a.label}: ${a.detail}`),
      focus: r.focus,
    })),
    education: education.map((e) => ({ degree: e.degree, school: e.school, period: e.period, cgpa: e.cgpa })),
    ...(work ? { work } : {}),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "voice-knowledge.json");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(buildVoiceKnowledge(), null, 2) + "\n");
  console.log(`voice knowledge → ${out}`);
}
