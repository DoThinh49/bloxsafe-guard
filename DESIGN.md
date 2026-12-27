# BloxSafe Guard — Design System (`DESIGN.md`)

Synthesized using `ui-ux-pro-max`, `impeccable` (Mode: **Operate**), `frontend-design`, and `Superpowers` (TDD & Verification).

## Visual Direction — Abyssal Sentinel
- **Mode:** Operate (precision, rapid threat scanning, unmistakable verdict hierarchy, native browser extension restraint).
- **World Contributions (strictly 4):**
  1. **Palette:** Deep oceanic obsidian-teal surfaces (`#071115` canvas, `#0c1a20` shell, `#102129` surface, `#060d10` recessed code wells), warm ivory primary text (`#eef6f8`), tinted sea-mist secondary text (`#9bb8c4`), and dedicated semantic states (Emerald safe, Amber caution, Crimson block, Arctic Teal interactive).
  2. **Typography:** Self-hosted **Be Vietnam Pro** (400/500/600/700, full Vietnamese subset) for all UI prose and headings; self-hosted **JetBrains Mono** strictly for URLs, hostnames, redirect hops, Place IDs, and `roblox://` URIs. `tabular-nums` on every counter and timestamp.
  3. **Layout & Hierarchy (No SaaS Card Stack):** Full-bleed operational bands separated by crisp 1px dividers; the **Verdict Card** holds the sole elevated frame when a scan runs; secondary tools live in a quieter recessed footer band.
  4. **Signature Move:** The **3-Layer Shield Status Rail** (`Gắn nhãn` / `Chặn tab` / `Chặn web nhái` — plain user terms, zero technical jargon) paired with the **Side-by-Side Domain Diff** comparing spoofed domains against `www.roblox.com`.

## Non-Negotiable Craft & Copy Rules
- **Sentence case for all labels and badges** — zero ALL-CAPS shouting, zero spaced em-dash template strings, zero middle-dot metadata joins.
- **Zero emojis as UI icons:** All icons use authored inline SVGs (`stroke-width="1.75"`, `stroke-linecap="round"`, `stroke-linejoin="round"`).
- **Zero kickers above headings & zero one-sided borders on rounded cards.**
- **Consistent action-to-confirmation copy** & actionable empty states (empty history invites scanning a link directly).
- **Accessibility:** WCAG AA ≥ 4.5:1 text contrast on all surfaces, visible 2px `:focus-visible` rings, Escape/Tab focus trapping in Shadow DOM modals, ARIA tablist + arrow-key navigation, `aria-live="polite"` status announcements, and `prefers-reduced-motion` support.
