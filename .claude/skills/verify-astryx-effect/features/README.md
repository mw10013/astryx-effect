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
- [Context menu](./context-menu.md): right-click, long press, Shift+F10 and the Menu key open it; arrows, typeahead, picks, radio rows and dismissal.
- [Dialog](./dialog.md): Dialog and AlertDialog focus, the Tab trap, each way to close, confirm, and the form dialog's draft.
- [Drawer](./drawer.md): open from a row, the focus trap, dismissal, swipe to close, and switching rows.
- [Tooltip](./tooltip.md): hover delay, focus, Escape, press, `aria-describedby` and sides.
- [InfoTip](./info-tip.md): hover, focus, pin by press, dismissal, and one open at a time.
- [Top nav menu](./top-nav-menu.md): open by key, click and hover; arrows, Home and End, typeahead, picks and links.
- [Multi-selector](./multi-selector.md): toggle rows without closing, search, the example's create and select-all, sections, the selected display, clear, and read-only.
- [Tokenizer](./tokenizer.md): pick and create tokens, Backspace, token arrow keys, remove, Escape, the example's limit, and read-only.
- [Date input](./date-input.md): typed dates, calendar keys, dismissal, `min` and invalid input, and weekdays only.
- [Date range input](./date-range-input.md): start and end picks, calendar keys, dismissal, presets, and weekdays only.
- [Time input](./time-input.md): typed times, unreadable text, the app's opening hours, clear, and 24-hour format.
- [Date and time input](./date-time-input.md): typed days and times, the calendar's picks and dismissal, the app's join and time rule, clear, touched and read-only.
- [Table](./table.md): sort by press and key, multi-sort, row selection, the text filter and column filters.
- [Chart](./chart.md): hover rows and dots, step by keyboard, and press a point by pointer or Enter.
