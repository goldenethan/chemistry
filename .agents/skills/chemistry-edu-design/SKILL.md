---
name: chemistry-edu-design
description: >-
  Design system and art-direction skill for Korean elementary school chemistry
  education websites ("생활 속 화학 실험실"). Combines Anthropic's frontend-design
  principles with laboratory specimen catalog aesthetics, periodic-table color
  encoding, and kid-friendly Korean readability.
---

# Chemistry Education Design System

This skill extends `frontend-design` specifically for chemistry and science education web interfaces aimed at elementary school students.

## Aesthetic Direction: Laboratory Specimen Notebook

Ground every visual decision in the physical world of a clean elementary science room and chemistry lab: glass slides, reagent labels, millimeter graph paper, and periodic-table tiles.

### Core Color Tokens

- `--lab-bg: #F6F9FC` — Clean porcelain laboratory bench background with subtle graph-paper hairlines.
- `--lab-surface: #FFFFFF` — Crisp glass-slide card surface.
- `--lab-ink: #13293D` — Deep laboratory slate-navy for high-contrast primary text and structural borders.
- `--lab-cobalt: #0B5CAD` — Primary interactive accent (litmus/reagent blue).
- `--lab-teal: #0F766E` — Secondary science accent (copper sulfate / beaker teal).
- `--lab-amber: #C97A00` — Highlight accent for metals and interactive focus cues.
- `--lab-coral: #C84630` — Alert/nonmetal family accent.

### Element Family Color Coding (Accessible High-Contrast Pairs)

Each chemical family uses a distinct tint + dark ink pair that passes WCAG AA contrast:
- **비금속 (Nonmetals)**: `#DCFCE7` bg / `#14532D` ink / `#22C55E` border
- **알칼리·알칼리토 금속 (Alkali / Alkaline Earth)**: `#FEF3C7` bg / `#78350F` ink / `#F59E0B` border
- **전이금속 (Transition Metals)**: `#DBEAFE` bg / `#1E3A8A` ink / `#3B82F6` border
- **전이후 금속·준금속 (Post-transition & Metalloids)**: `#E0F2FE` bg / `#0C4A6E` ink / `#0284C7` border
- **할로젠 (Halogens)**: `#FCE7F3` bg / `#831843` ink / `#EC4899` border
- **비활성 기체 (Noble Gases)**: `#EDE9FE` bg / `#4C1D95` ink / `#8B5CF6` border

## Typography

- **Display & Chemical Symbols**: `Jua` (friendly Korean headings) + `Space Grotesk` (crisp geometric element symbols like `C`, `Fe`, `Al`, atomic numbers).
- **Body Copy**: `IBM Plex Sans KR` for clear, fatigue-free Korean elementary reading (keep body measure under 70 characters, generous line-height `1.7`).

## Layout & Interaction Rules

1. **Signature Hero Moment**: Lead with an interactive laboratory bench (clickable parts of a real pencil revealing hidden chemical elements) rather than generic marketing stat cards.
2. **Real Scientific Encoding**: Only display numbers that carry real chemical meaning (atomic numbers, mass numbers, group/period). Never use decorative `01 / 02 / 03` chrome.
3. **Purposeful Motion**: Animate only in direct response to user interaction (inspecting an item, activating an element hotspot, switching periodic-table filters, opening the Bohr electron shell viewer). Respect `prefers-reduced-motion`.
4. **Bidirectional Learning Flow**: Every element badge on a school supply links directly to that element in the Periodic Table (`periodic-table.html#<Symbol>`), and every element detail panel links back to the school supplies containing it.
5. **Elementary-Friendly Copy**: Plain active Korean verbs, short concrete analogies ("다이아몬드와 같은 탄소로 만들어졌어요"), no jargon without immediate everyday explanation.
