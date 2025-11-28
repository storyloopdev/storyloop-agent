## 1. Purpose

* Storybook documents reusable UI: foundations, components, and patterns.
* Pages are not documented in Storybook.
* Storybook reflects how UI is meant to be implemented under the architecture rules.

---

## 2. Structure

* Use CSF. One component = one story file.
* Organise stories into:

  * Foundations (typography, layout primitives)
  * Components
  * Patterns
  * Feature components only if reused

This mirrors the structure rules: pages compose; components and patterns contain styling.

---

## 3. Component Requirements

* Every reusable component must have:

  * A default story
  * Variant stories (size, intent, state)
  * Edge-case stories if relevant
* Components must render in isolation.
* All visual styling lives in the component itself.

Matches architecture rules: components own styling; pages stay clean.

---

## 4. Tailwind Rules

* Tailwind utilities are allowed **inside components**.
* Stories may use minimal layout wrappers, but no custom styling.
* Stories must not define new typography, spacing, or colour classes.

Aligned to architecture rules: pages avoid Tailwind; components own the classes; design tokens remain consistent.

---

## 5. Typography

* Stories use typography primitives only (Heading, Text, Muted, Label, CodeText).
* No text classes in stories.
* Typography primitives appear in Foundations.

Matches “no ad-hoc text classes anywhere” and enforces the same primitives.

---

## 6. Layout and Spacing

* Stories may use layout primitives (PageShell, Section, Stack, Inline, Grid).
* No custom spacing, flex, or grid logic in stories.
* Layout behaviour must be demonstrated through the primitives.

Fully consistent with your layout rules: layout lives in layout components, not pages or Storybook.

---

## 7. Variants and Props

* Components with repeated visual roles must expose variants.
* Stories demonstrate only meaningful variants.
* No bespoke inline variants defined inside stories.

Matches architecture rules: variants only for repeated patterns; no one-off styles.

---

## 8. Data and Mocking

* Stories use static mock data.
* No API calls.
* If context is required, use simple decorators.

Non-contradictory and neutral.

---

## 9. Maintenance Rules

* Component changes must be reflected in stories in the same commit.
* Remove stories when components or patterns are removed.
* New reusable UI must have a Storybook entry before use in pages.

Matches enforcement rules: “keep the codebase aligned,” “extract repeated patterns,” “no styling in pages.”

---

## 10. Enforcement

* Components without stories are incomplete.
* Repeated Tailwind patterns observed in stories must be extracted into components or layout primitives.
* Pages consume Storybook-defined components, typography primitives, and layout primitives.

Perfectly aligned with:

* Pages must stay clean
* Components own styling
* Layout owns structure
* Typography through primitives
* Patterns extracted when repeated