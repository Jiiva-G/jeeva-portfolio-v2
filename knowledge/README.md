# Work knowledge for the voice assistant

`knowledge/work.md` adds Jeeva's work history (projects, technologies, workflows, skills,
achievements, with dates) to what the voice assistant on jeevag.in can talk about. It is drafted
from his own ChatGPT and Claude data exports, then **reviewed by hand** before it's committed.

The assistant is public: anything in `work.md` can be said to any visitor. It is also published
inside `https://jeevag.in/voice-knowledge.json`, which anyone can download.

## 1. Export your data

Menu names can shift slightly between app versions.

- **ChatGPT:** Settings → Data controls → Export data → Confirm export. You get an email with a
  download link (it expires after a while; download it soon). The zip has `conversations.json`.
- **Claude (claude.ai):** Settings → Privacy → Export data. You get an email with a download link.
  The zip has `conversations.json` (plus `users.json` and `projects.json`, which are ignored).

## 2. Put the files outside every repository

Unzip both into one private folder that is **not** inside this repo or any other, and not in a
synced/shared folder. For example:

```
C:\Jeeva_Personal\ai-exports\2026-12\chatgpt\conversations.json
C:\Jeeva_Personal\ai-exports\2026-12\claude\conversations.json
```

The script refuses a folder inside this repo, and `.gitignore` also ignores `conversations*.json`
as a backstop. Delete the exports when you're done with them.

## 3. Dry run (nothing is sent)

```
npm run work:draft -- --export "C:\Jeeva_Personal\ai-exports\2026-12"
```

It shows how many conversations it found, how many it skipped locally as sensitive (salary, HR, IDs,
health, money…), how many values it redacted locally (keys, tokens, passwords, emails, phone and ID
numbers, IPs, links), the estimated tokens, and the estimated cost on each model (Opus, Sonnet,
Haiku), with the one you picked marked.

Narrow it down before you send anything:

```
npm run work:draft -- --export "C:\Jeeva_Personal\ai-exports\2026-12" `
  --exclude-keyword "acme,payroll" --exclude-keyword "interview" `
  --exclude-dates ..2023-12-31 --exclude-dates 2024-06-01..2024-08-31 `
  --model claude-sonnet-5-5 --list
```

- `--exclude-keyword`: drop every conversation that mentions any of these words (whole words, any
  case, in the title or any message). Comma-separated; repeat the flag as often as you like.
- `--exclude-dates from..to`: drop conversations whose dates overlap the range. Either side may be
  empty (`..2023-12-31`, `2025-06-01..`). Repeatable.
- `--list`: print the date and title of each conversation that would be sent, so you can spot
  more to exclude. It only prints locally.
- `--model`: `claude-opus-5-5` (default), `claude-sonnet-5-5` or `claude-haiku-5-5`.

Use the same flags with `--send`; exclusions apply before anything is redacted or sent.

## 4. Draft with Claude

```
ant auth login        # or set ANTHROPIC_API_KEY for this terminal
npm run work:draft -- --export "C:\Jeeva_Personal\ai-exports\2026-12" --send
```

Only redacted excerpts are sent to the Anthropic API: user messages up to 1,500 characters and
replies up to 400 characters, with a local id (`c12`) instead of anything identifying. If the export
folder has one subfolder per account (`aboss\`, `neorains\`), the folder name is sent as a hint to
which company a conversation belongs to. Claude (default `claude-opus-5-5`; `--model` to change) is
told to:

- name the employers (ABOSS, Neorains) and his role, and cover every project and workstream: what he
  built or fixed, problems solved, technologies, outcomes in words, and how he works;
- use daily work reports and EOD emails as evidence without mentioning them;
- leave out URLs, all figures (IDs, amounts, metrics), credentials, customer or end-user data,
  salary, internal pricing and contracts, personal information and other people's names;
- name a client only if it is well known and public, and otherwise describe it generically ("an
  e-commerce client");
- write professionally, in the third person, concisely and in a way that sounds natural spoken.

The draft is grouped by company, then by role, projects (with month and year), outcomes,
technologies, how he works and skills. These items are always put under **Needs your review**: any
item with a client name kept, a link or a figure, an unclear company, or anything Claude wasn't sure
about.

Output:
- `knowledge/work.draft.md` (git-ignored): the draft, with flagged items under **Needs your
  review**, each marked `[REVIEW]`.
- `work-draft-sources.json` **in the export folder**: which conversations each item came from, to
  help you check. It never goes into the repo.

## 5. Review, then commit only the reviewed file

1. Read every line of the draft. Delete or rewrite anything you wouldn't say to a stranger.
2. Resolve each `[REVIEW]` item: rewrite it into a normal section, or delete it.
3. Set `reviewed: true` in the front matter and save the file as `knowledge/work.md`.
4. `npm run build` checks it. The build **fails** while `reviewed` isn't `true`, while any
   `[REVIEW]` mark is left, or if the file is over 16,000 characters (about 4,000 tokens).
5. Commit `knowledge/work.md` and push. The site rebuilds `voice-knowledge.json`, and the voice
   assistant picks it up at its next start or daily refresh.

## 6. Later exports: only what's new

Run the same commands with a new export. When `knowledge/work.md` exists, the script reads only
conversations updated after its `sources_through` date (use `--all` to reread everything), compares
the result with `work.md`, and writes only the new items to `knowledge/work.new.md` (git-ignored).
Merge what you keep into `work.md` by hand, update `sources_through` to the date in `work.new.md`,
and review as above.
