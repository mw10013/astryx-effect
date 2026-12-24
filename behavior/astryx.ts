import { Dialog } from "@astryxdesign/core/Dialog";
import { createElement, type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";

import {
  DIALOG_TEXT,
  fieldSetting,
  type FieldSetting,
  installProbe,
  readSetting,
  startValue,
} from "./page.ts";
import type { Subject, Value } from "./trace.ts";

import "@astryxdesign/theme-neutral";

export interface Field extends FieldSetting {
  readonly changed: (value: Value) => void;
  readonly toggled: (isOpen: boolean) => void;
}
export type DrawField = (field: Field) => ReactNode;

const setting = readSetting();
const { subject } = Object.values(
  import.meta.glob<{ readonly subject: Subject }>("./subjects/*/subject.ts", {
    eager: true,
  }),
).find((module) => module.subject.name === setting.subject) ?? {
  subject: undefined,
};
const draw = import.meta.glob<{ readonly draw: DrawField }>(
  "./subjects/*/astryx.ts",
  { eager: true },
)[`./subjects/${setting.subject}/astryx.ts`]?.draw;
if (subject === undefined || draw === undefined) {
  throw new Error(`no subject ${setting.subject}`);
}

let stored = startValue(subject, setting);

const input = (label: string) =>
  createElement("input", { type: "text", "aria-label": label });

const Page = () => {
  const [value, setValue] = useState(stored);
  const [isOpen, setIsOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [decorations, setDecorations] = useState<readonly string[]>([]);
  stored = value;
  const decorators = createElement(
    "div",
    { hidden: true },
    ...subject.decorations.map((decoration) =>
      createElement("button", {
        type: "button",
        "data-behavior-decoration": decoration,
        onClick: () => {
          setDecorations((all) =>
            all.includes(decoration)
              ? all.filter((one) => one !== decoration)
              : [...all, decoration],
          );
        },
      }),
    ),
  );
  const field = [
    input("Before"),
    draw({
      ...fieldSetting(setting, { value, isOpen, decorations, created: [] }),
      changed: setValue,
      toggled: setIsOpen,
    }),
    input("Note"),
  ] as const;
  const form = createElement(
    "form",
    { className: "unmoving-uncovered-row" },
    ...field,
    createElement("button", { type: "submit" }, "Send"),
  );
  switch (setting.place) {
    case "form": {
      return createElement("div", null, form, decorators);
    }
    case "dialog": {
      return createElement(
        "div",
        null,
        createElement(
          "button",
          {
            type: "button",
            onClick: () => {
              setIsDialogOpen(true);
            },
          },
          "Open dialog",
        ),
        decorators,
        createElement(Dialog, {
          isOpen: isDialogOpen,
          onOpenChange: setIsDialogOpen,
          "aria-label": "Booking",
          children: [
            createElement("h2", { key: "title" }, "Booking"),
            createElement(
              "p",
              { key: "text", "data-behavior-text": "frame" },
              DIALOG_TEXT,
            ),
            createElement("div", { key: "form" }, form),
          ],
        }),
      );
    }
  }
};

installProbe(subject, () => stored);
const box = document.querySelector("#mounted");
if (box === null) throw new Error("the page has no #mounted");
createRoot(box).render(createElement(Page));
