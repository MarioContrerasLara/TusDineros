# 0026. Spanish and English from the start, with our own small components

Status: accepted, 2027-01-01.

## Context

The owner needs the app in Spanish and English. The plan proposed English first, and a library of ready-made components called shadcn/ui.

## Decision

- Every text exists in both languages from the first version that shows it. Each feature keeps its texts next to its screens, both languages side by side. The type checker refuses a missing one.
- No translation package. The browser already formats numbers, dates and plurals for each language.
- Styling uses Tailwind. Buttons, fields, tables and messages are small components of our own, built on what browsers provide.
- A ready-made component is added only when a screen needs something browsers do badly, such as searching a long list of assets.

## Alternatives

- **English first, Spanish later:** every screen would have to be reopened, and its layout checked again with longer texts.
- **A translation package such as i18next:** useful for many languages and outside translators, neither of which we have.
- **shadcn/ui from the start:** many good components, but also more packages to keep up to date than five simple screens need.
- **One text file for the whole app:** features built at the same time would all change the same file.

## Consequences

Every later feature writes its texts twice, and the owner reads the Spanish when trying it. A third language would mean adding it to every feature's texts.