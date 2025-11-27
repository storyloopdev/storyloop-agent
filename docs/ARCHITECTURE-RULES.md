# **Next.js + Tailwind Structure Rules**

**Intent:**
I want fast development with strict structure. Pages stay clean. Components own styling. Typography and spacing remain consistent.
Treat these rules as policy.

---

## **1. Pages**

* Pages handle routing, data, and composition only.
* Avoid Tailwind in pages.
* Max one utility class per element.
* Anything structural, styled, or repeated → extract to a component.

---

## **2. Typography**

* No ad-hoc text classes anywhere.
* Use typography primitives only:

  * `Heading` (1–4)
  * `Text` (body, muted, small)
  * `Label`
  * `CodeText`
* If the style doesn’t fit, create a new primitive instead of adding classes.

---

## **3. Layout**

* Layout components manage structure and spacing:

  * `PageShell`, `Section`, `Stack`, `Inline`, `Grid`.
* Pages must not define layout manually.
* Flex, grid, gap, padding, and margins live in layout components.

---

## **4. Components**

* Components own their visual styling.
* If class count >5 or the pattern repeats → extract a component.
* Use variants for repeated UI roles (primary, secondary, destructive).
* Do not rewrite Tailwind patterns directly in pages.

---

## **5. Spacing**

* Use the spacing scale only.
* No arbitrary pixel values.
* Avoid inline margin/padding in pages; move them to layout components.

---

## **6. Variants**

* Buttons, cards, badges, alerts = single component with variants.
* No one-off styles in pages.
* Only introduce a variant if the pattern repeats across the system.

---

## **7. Tailwind Discipline**

* Utilities belong inside components, not pages.
* Do not invent new tokens when a scale value exists.
* Repeated class sets → become components or variants.

---

## **8. Server-First**

* Default to server components.
* Only mark client when required for interactivity.

---

## **9. Enforcement**

* Flag styling in pages that breaks these rules.
* Push layout and styling into components or layout primitives.
* Enforce typography primitives.
* Extract repeated patterns into components or variants.
* Keep the codebase aligned with this structure.

---