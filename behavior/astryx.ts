import { Dialog } from "@astryxdesign/core/Dialog";
import { createElement, type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";

import {
  DIALOG_TEXT,
  fieldSetting,
  type FieldSetting,
  type Held,
  installProbe,
  type Lock,
  LOCKS,
  readSetting,
  startValue,
} from "./page.ts";
import type { Subject, Value } from "./trace.ts";

import "@astryxdesign/theme-neutral";

export interface Field extends FieldSetting {
  readonly changed: (value: Value) => void;
  readonly toggled: (isOpen: boolean) => void;
  readonly did: (what: string) => void;
}
export type DrawField = (field: Field) => ReactNode;

const setting = readSetting();
const subjects = import.meta.glob<{ readonly subject: Subject }>(
  "./subjects/*/subject.ts",
);
const draws = import.meta.glob<{ readonly draw: DrawField }>(
  "./subjects/*/astryx.ts",
);
const folder = `./subjects/${setting.subject}`;
const subject = (await subjects[`${folder}/subject.ts`]?.())?.subject;
const draw = (await draws[`${folder}/astryx.ts`]?.())?.draw;
if (subject === undefined || draw === undefined) {
  throw new Error(`no subject ${setting.subject}`);
}

let held: Held = { value: startValue(subject, setting), did: [] };

const input = (label: string) =>
  createElement("input", { type: "text", "aria-label": label });

const Page = () => {
  const [value, setValue] = useState(held.value);
  const [did, setDid] = useState(held.did);
  const [isOpen, setIsOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [decorations, setDecorations] = useState<readonly string[]>([]);
  const [lock, setLock] = useState<Lock>();
  held = { value, did };
  const decorators = createElement(
    "div",
    { hidden: true },
    ...subject.decorations.map((decoration) =>
      createElement("button", {
        type: "button",
        "data-behavior-change": decoration,
        onClick: () => {
          setDecorations((all) =>
            all.includes(decoration)
              ? all.filter((one) => one !== decoration)
              : [...all, decoration],
          );
        },
      }),
    ),
    ...LOCKS.map((to) =>
      createElement("button", {
        type: "button",
        "data-behavior-change": to,
        onClick: () => {
          setLock(to);
        },
      }),
    ),
  );
  const field = [
    input("Before"),
    draw({
      ...fieldSetting(
        { ...setting, state: lock ?? setting.state },
        { value, isOpen, decorations, created: [] },
      ),
      changed: setValue,
      toggled: setIsOpen,
      did: (what) => {
        setDid((all) => [...all, what]);
      },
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

installProbe(subject, () => held);
const box = document.querySelector("#mounted");
if (box === null) throw new Error("the page has no #mounted");
createRoot(box).render(createElement(Page));
