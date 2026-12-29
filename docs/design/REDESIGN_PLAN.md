# Redesign Plan (UI01 → UI10)

1. **UI01 (`docs/ui01-visual-audit-design-direction`)**: Capture before screenshots, document visual audit, design direction, tokens, IA, and plan.
2. **UI02–UI04 (`feat/ui02-workspace-and-landing`)**:
   - Extract semantic design tokens into `apps/web/src/styles/tokens.css` (exact `#101113`/`#151619`/`#1C1D21` dark and `#FAFAF9`/`#FFFFFF`/`#F4F4F2` light with cobalt accent `#1D4ED8` / `#60A5FA`).
   - Add crisp SVG favicon (`apps/web/public/favicon.svg`) and update `index.html`.
   - Separate **Editorial Landing View** (`Landing.tsx`) with real interactive synthetic showcase and **Dedicated 3-Zone Workspace Shell** (`sidebar + full-width main + contextual evidence inspector`) with working **Light/Dark toggle**, **mobile drawer**, and **animated GitHub cat** (`github-dark.gif` / `github-light.gif`) from `DependencyWitness`.
3. **UI05–UI07**: Refine matrix sticky headers, code/diff typography, timeline alignment, and AI workspace framing.
4. **UI08–UI10**: Verify live deployed GitHub Pages site (`https://adityadivine.github.io/BugRewind/`) across desktop & mobile, dark & light themes, zero console errors, zero horizontal page overflow, and commit after-redesign screenshots.
