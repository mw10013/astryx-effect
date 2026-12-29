import { radiusVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Button } from "astryx-effect/Button.ts";
import { Overlay } from "astryx-effect/Overlay.ts";
import type * as Html from "effect/ui/html/Html";

const styles = stylex.create({
  frame: { width: 280, maxWidth: "100%" },
  photo: { borderRadius: radiusVars["--radius-container"] },
});

export const OverlayPhoto = <M>(h: Html.H<M>) =>
  Overlay(h, {
    showOn: "hover-or-focus",
    position: "bottom",
    xstyle: styles.frame,
    children: AspectRatio(
      h,
      { ratio: 3 / 2, fit: "cover", xstyle: styles.photo },
      [
        h.img.attrs({
          src: "/template-assets/Neutral-Headphones.png",
          alt: "Over-ear headphones",
        }),
      ],
    ),
    content: Button(h, {
      label: "View product page template",
      href: "/templates/product-detail",
      variant: "ghost",
    }),
  });
