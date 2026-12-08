# astryx-effect verification map

Each file describes one user journey on the docs site, how to drive it, and what end state proves it. `../SKILL.md` has the launch, doctor, inspect and evidence steps that every journey uses.

## Baseline

- This checkout's dev server runs (`vp run dev`), and `URL` holds its URL.
- `B="vp exec playwright cli -s=verify"` holds a page that you opened.
- `vpx scripts/inspect.ts list_sessions` shows that page as connected.

## Conventions

- Reach elements by ARIA role and accessible name, with `exact: true`.
- Press keys with `page.keyboard`, never with `dispatch`.
- Reload the page before a journey that needs the initial state. A reload starts a fresh inspect session.

## Features

- [Typeahead](./typeahead.md): the component page's keyboard journey, which covers filtering, the arrow keys, Enter, Escape and the token.
- [Settings search](./settings-search.md): the Settings template's header search, built on Typeahead.
