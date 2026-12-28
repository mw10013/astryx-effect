import {
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Center } from "astryx-effect/Center.ts";
import {
  CollapsibleGroup,
  CollapsibleGroupItem,
} from "astryx-effect/CollapsibleGroup.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { NumberInput } from "astryx-effect/NumberInput.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { SelectableCard } from "astryx-effect/SelectableCard.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import {
  Minus as MinusSvg,
  Plus as PlusSvg,
  Star as StarSvg,
} from "lucide-static";

const Minus = svg(MinusSvg);
const Plus = svg(PlusSvg);
const Star = svg(StarSvg);
// Lucide has no solid star.
const StarSolid = svg(StarSvg.replace('fill="none"', 'fill="currentColor"'));

const PLACEHOLDER_IMAGE =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const IMAGES: readonly string[] = Array.from(
  { length: 6 },
  () => PLACEHOLDER_IMAGE,
);

const PRODUCT = {
  name: "Solstice Mug & Plate Set",
  price: 89,
  originalPrice: 119,
  rating: 4.3,
  ratingCount: 128,
  description:
    "A hand-thrown mug and plate set that brings quiet warmth to every meal. The mug sits easy in the hand with a generous 12 oz capacity, while the 8-inch plate works for everything from toast to tapas. Each piece is kiln-fired at 2,300°F for a finish that resists chips and stains. Subtle variations in the reactive glaze mean no two sets are exactly alike. Dishwasher and microwave safe.",
};

const DETAILS = [
  {
    value: "composition",
    title: "Composition",
    body: "High-fire stoneware clay, wheel-thrown and trimmed by hand. Reactive glaze applied by dipping — color pools and breaks naturally over the clay body. Lead-free and food-safe. Unglazed foot ring reveals the raw clay underneath. Each piece is bisque-fired, glazed, then fired again to cone 10 in a gas reduction kiln.",
  },
  {
    value: "delivery",
    title: "Delivery & Returns",
    body: "Free shipping on all ceramics orders over $75. Each piece is individually wrapped in recycled kraft paper and cushioned for transit. Returns accepted within 30 days — items must be unused and in original packaging. Replacement pieces available individually.",
  },
  {
    value: "dimensions",
    title: "Dimensions",
    body: "Mug height: 9.5 cm / 3.75 in. Mug diameter: 8.5 cm / 3.35 in. Capacity: 350 ml / 12 oz. Plate diameter: 20 cm / 8 in. Plate height: 2 cm / 0.75 in. Weight: 680 g / 1.5 lb (set).",
  },
];

const Color = Schema.Literals(["snow", "sage", "charcoal"]);
type Color = typeof Color.Type;

const COLORS: readonly { value: Color; label: string }[] = [
  { value: "snow", label: "Snow" },
  { value: "sage", label: "Sage" },
  { value: "charcoal", label: "Charcoal" },
];

const Finish = Schema.Literals(["matte", "satin", "speckled"]);
type Finish = typeof Finish.Type;

const FINISHES: readonly { value: Finish; label: string }[] = [
  { value: "matte", label: "Matte" },
  { value: "satin", label: "Satin" },
  { value: "speckled", label: "Speckled" },
];

const ColorControl = makeSegmentedControl({ value: Color });
const FinishControl = makeSegmentedControl({ value: Finish });

const MIN_QUANTITY = 1;
const MAX_QUANTITY = 10;

const fmt = (n: number) => `$${n.toFixed(2)}`;

const styles = stylex.create({
  stickyInfo: {
    position: "sticky",
    top: spacingVars["--spacing-8"],
    alignSelf: "start",
  },
  heroImage: { borderRadius: radiusVars["--radius-container"] },
  thumbImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  },
});

const className = (styled: stylex.StyleXStyles) =>
  stylex.props(styled).className ?? "";

const ProductDetailMessage = UiSchema.TaggedEnum({
  SelectedImage: { index: Schema.Number },
  PickedColor: { value: Color },
  PickedFinish: { value: Finish },
  ChangedQuantity: { value: Schema.NullOr(Schema.Number) },
  ToggledDetails: { open: Schema.Array(Schema.String) },
  PressedAddToCart: {},
  PressedBuyNow: {},
});

const StarRating = <M>(h: Html.H<M>) =>
  HStack(h, { gap: 1, vAlign: "center" }).children(
    Array.from({ length: 5 }, (_, index) =>
      Icon(h, {
        icon: index < Math.round(PRODUCT.rating) ? StarSolid : Star,
        size: "sm",
      }),
    ),
    Text(h, { type: "body", color: "secondary" }).children(
      `${String(PRODUCT.rating)} (${String(PRODUCT.ratingCount)})`,
    ),
  );

export const ProductDetail = Html.component({
  name: "ProductDetail",
  model: Schema.Struct({
    selectedImage: Schema.Number,
    color: Color,
    finish: Finish,
    quantity: Schema.NullOr(Schema.Number),
    openDetails: Schema.Array(Schema.String),
  }),
  message: ProductDetailMessage,
}).make({
  init: () => ({
    selectedImage: 0,
    color: "snow" as const,
    finish: "matte" as const,
    quantity: 1,
    openDetails: ["composition"],
  }),
  update: {
    SelectedImage: ($, { index }) => $.evolve({ selectedImage: index }),
    PickedColor: ($, { value }) => $.evolve({ color: value }),
    PickedFinish: ($, { value }) => $.evolve({ finish: value }),
    ChangedQuantity: ($, { value }) => $.evolve({ quantity: () => value }),
    ToggledDetails: ($, { open }) => $.evolve({ openDetails: open }),
    // Demo only: replace this toast with the call that adds to the cart.
    PressedAddToCart: ($) => {
      const { color, quantity } = $.model;
      const glaze = COLORS.find(({ value }) => value === color)?.label ?? color;
      return $.send(
        ToastProvider,
        showToast({
          body: `Demo: ${String(quantity ?? MIN_QUANTITY)} × ${PRODUCT.name} (${glaze}) would be added to the cart here`,
          uniqueID: "add-to-cart",
        }),
      );
    },
    // Demo only: replace this toast with the call that starts checkout.
    PressedBuyNow: ($) =>
      $.send(
        ToastProvider,
        showToast({
          body: `Demo: checkout for ${PRODUCT.name} would start here`,
          uniqueID: "buy-now",
        }),
      ),
  },
  view: (h, model) => {
    const quantity = model.quantity ?? MIN_QUANTITY;

    const gallery = VStack(h, { gap: 3 }).children(
      AspectRatio(
        h,
        { ratio: 4 / 5, fit: "cover" },
        h.img
          .class(className(styles.heroImage))
          .attrs({ src: IMAGES[model.selectedImage], alt: PRODUCT.name }),
      ),
      Grid(h, { columns: 3, gap: 2 }).children(
        IMAGES.map((src, index) => {
          const label = `Product image ${String(index + 1)}`;
          return AspectRatio(
            h,
            { ratio: 1 },
            SelectableCard(
              h,
              {
                key: `image-${String(index)}`,
                label,
                variant: "transparent",
                padding: 0,
                width: "100%",
                height: "100%",
                // A checkbox would shrink the image; the ring shows the pick.
                renderIndicator: () => null,
                props: { checked: model.selectedImage === index },
                onEmit: {
                  Toggled: () => ProductDetailMessage.SelectedImage({ index }),
                },
              },
              h.img
                .class(className(styles.thumbImage))
                .attrs({ src, alt: label }),
            ),
          );
        }),
      ),
    );

    const quantityButton = (
      label: string,
      icon: Glyph,
      next: number,
      isDisabled: boolean,
    ) =>
      Button(h, {
        label,
        variant: "ghost",
        icon: Icon(h, { icon, size: "sm" }),
        isIconOnly: true,
        props: { disabled: isDisabled, focusableWhenDisabled: true },
        onPress: ProductDetailMessage.ChangedQuantity({ value: next }),
      });

    const info = VStack(h, { gap: 5 }).children(
      VStack(h, { gap: 2 }).children(
        Text(h, { type: "display-2", as: "h1" }).children(PRODUCT.name),
        StarRating(h),
        HStack(h, { gap: 2, vAlign: "center" }).children(
          Text(h, { type: "large", weight: "bold" }).children(
            fmt(PRODUCT.price),
          ),
          Text(h, {
            type: "body",
            color: "secondary",
            hasStrikethrough: true,
          }).children(fmt(PRODUCT.originalPrice)),
          Badge(h, { variant: "error", label: "Sale" }),
        ),
      ),
      Text(h, { type: "large", weight: "normal" }).children(
        PRODUCT.description,
      ),
      VStack(h, { gap: 2 }).children(
        Text(h, { type: "label" }).children("Glaze"),
        VStack(h, { hAlign: "start" }).children(
          ColorControl(
            h,
            {
              key: "glaze",
              label: "Glaze",
              props: { value: model.color },
              onEmit: {
                Picked: ({ value }) =>
                  ProductDetailMessage.PickedColor({ value }),
              },
            },
            COLORS,
          ),
        ),
      ),
      VStack(h, { gap: 2 }).children(
        Text(h, { type: "label" }).children("Finish"),
        VStack(h, { hAlign: "start" }).children(
          FinishControl(
            h,
            {
              key: "finish",
              label: "Finish",
              props: { value: model.finish },
              onEmit: {
                Picked: ({ value }) =>
                  ProductDetailMessage.PickedFinish({ value }),
              },
            },
            FINISHES,
          ),
        ),
      ),
      VStack(h, { gap: 2 }).children(
        Text(h, { type: "label" }).children("Quantity"),
        HStack(h, { gap: 1, vAlign: "center" }).children(
          quantityButton(
            "Decrease quantity",
            Minus,
            quantity - 1,
            quantity <= MIN_QUANTITY,
          ),
          Center(h, { width: 100 }).children(
            NumberInput(h, {
              label: "Quantity",
              isLabelHidden: true,
              props: {
                value: model.quantity,
                min: MIN_QUANTITY,
                max: MAX_QUANTITY,
                format: { maximumFractionDigits: 0 },
              },
              onEmit: {
                Updated: ({ value }) =>
                  ProductDetailMessage.ChangedQuantity({ value }),
                Committed: ({ value }) =>
                  ProductDetailMessage.ChangedQuantity({ value }),
              },
            }),
          ),
          quantityButton(
            "Increase quantity",
            Plus,
            quantity + 1,
            quantity >= MAX_QUANTITY,
          ),
        ),
      ),
      VStack(h, { gap: 2 }).children(
        Button(h, {
          label: "Add to Cart",
          variant: "primary",
          size: "lg",
          onPress: ProductDetailMessage.PressedAddToCart(),
        }),
        Button(h, {
          label: "Buy it now",
          size: "lg",
          onPress: ProductDetailMessage.PressedBuyNow(),
        }),
      ),
      Divider(h),
      CollapsibleGroup(
        h,
        {
          props: { value: model.openDetails, multiple: true },
          onEmit: {
            Toggled: ({ value }) =>
              ProductDetailMessage.ToggledDetails({ open: value }),
          },
        },
        (group) =>
          DETAILS.flatMap(({ value, title, body }) => [
            CollapsibleGroupItem(h, {
              key: value,
              group,
              headingLevel: 2,
              props: { value },
              trigger: Text(h, { type: "large", weight: "bold" }).children(
                title,
              ),
              children: Text(h, { type: "body" }).children(body),
            }),
            Divider(h),
          ]),
      ),
    );

    return Layout(h, {
      height: "fill",
      contentWidth: 1200,
      content: LayoutContent(h, { role: "main", padding: 6 }).children(
        Grid(h, {
          columns: { minWidth: 320, max: 2, repeat: "fit" },
          gap: 5,
        }).children(
          gallery,
          VStack(h, { gap: 0, xstyle: styles.stickyInfo }).children(info),
        ),
      ),
    });
  },
});
