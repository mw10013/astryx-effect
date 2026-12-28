import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Badge } from "astryx-effect/Badge.ts";
import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { Collapsible } from "astryx-effect/Collapsible.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { Field } from "astryx-effect/Field.ts";
import { FieldStatus } from "astryx-effect/FieldStatus.ts";
import {
  FormLayout,
  type FormLayoutDefaults,
} from "astryx-effect/FormLayout.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { NumberInput } from "astryx-effect/NumberInput.ts";
import { makeRadioList } from "astryx-effect/RadioList.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Stack } from "astryx-effect/Stack.ts";
import { Stepper } from "astryx-effect/Stepper.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextArea } from "astryx-effect/TextArea.ts";
import { TextInput, type TextInputLookProps } from "astryx-effect/TextInput.ts";
import { Thumbnail } from "astryx-effect/Thumbnail.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as Component from "effect/ui/Component";
import * as Html from "effect/ui/html/Html";
import * as HtmlCommand from "effect/ui/html/HtmlCommand";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as Form from "effect/ui/kit/Form";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import {
  CreditCard as CreditCardSvg,
  Lock as LockSvg,
  MapPin as MapPinSvg,
  ShoppingCart as ShoppingCartSvg,
  Truck as TruckSvg,
} from "lucide-static";

const CreditCard = svg(CreditCardSvg);
const Lock = svg(LockSvg);
const MapPin = svg(MapPinSvg);
const ShoppingCart = svg(ShoppingCartSvg);
const Truck = svg(TruckSvg);

const NARROW_QUERY = "(max-width: 900px)";

const PRODUCT_IMAGE_URL =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const ItemId = Schema.Literals(["mug", "plate", "bowl"]);

const CART_ITEMS = [
  {
    id: "mug",
    name: "Speckled Stoneware Mug",
    variant: "Hand-thrown · 12 oz",
    price: 78,
    isLimited: false,
  },
  {
    id: "plate",
    name: "Stoneware Dinner Plate",
    variant: "Reactive glaze · 10 in",
    price: 72,
    isLimited: false,
  },
  {
    id: "bowl",
    name: "Cereal Bowl",
    variant: "Speckled clay · 6 in",
    price: 80,
    isLimited: true,
  },
] as const;

const US = {
  value: "us",
  label: "United States",
  postalCode: {
    label: "ZIP code",
    placeholder: "10001",
    pattern: /^\d{5}(?:-\d{4})?$/u,
    error: "Enter a 5-digit ZIP code, with an optional 4-digit suffix.",
  },
};

const COUNTRIES = [
  US,
  {
    value: "ca",
    label: "Canada",
    postalCode: {
      label: "Postal code",
      placeholder: "K1A 0B1",
      pattern:
        /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z][ -]?\d[ABCEGHJ-NPRSTV-Z]\d$/iu,
      error: "Enter a Canadian postal code, for example K1A 0B1.",
    },
  },
  {
    value: "uk",
    label: "United Kingdom",
    postalCode: {
      label: "Postcode",
      placeholder: "SW1A 1AA",
      pattern: /^(?:GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})$/iu,
      error: "Enter a UK postcode, for example SW1A 1AA.",
    },
  },
];

const US_STATES = [
  "California",
  "Illinois",
  "Massachusetts",
  "New York",
  "Oregon",
  "Texas",
  "Washington",
].map((label) => ({ value: label, label }));

const Delivery = Schema.Literals(["standard", "expedited", "overnight"]);
type Delivery = typeof Delivery.Type;

const DeliveryList = makeRadioList({ value: Delivery });

const DELIVERY_OPTIONS = {
  standard: { label: "Standard", window: "3–7 business days", price: 4.95 },
  expedited: { label: "Expedited", window: "1–2 business days", price: 9.95 },
  overnight: {
    label: "Overnight",
    window: "Next business day by 5pm",
    price: 24.95,
  },
};

interface Promo {
  readonly label: string;
  readonly rate: number;
}

// Demo only: a store checks a promo code on its server.
const PROMOS: Readonly<Record<string, Promo>> = {
  WELCOME10: { label: "WELCOME10 · 10% off", rate: 0.1 },
  CLAY20: { label: "CLAY20 · 20% off", rate: 0.2 },
};

const TAX_RATE = 0.08;
const FREE_SHIPPING_THRESHOLD = 300;

const styles = stylex.create({
  focusWithoutRing: { outlineStyle: "none" },
  // The minimum width wraps the summary below the form on a phone's first
  // paint, before the media query answers.
  formColumn: { flexBasis: 0, minWidth: "min(100%, 480px)" },
  summaryColumn: {
    width: 360,
    maxWidth: "100%",
    flexShrink: 0,
    position: "sticky",
    top: spacingVars["--spacing-6"],
    alignSelf: "flex-start",
  },
});

const TextField = Schema.Literals([
  "email",
  "firstName",
  "lastName",
  "address",
  "apartment",
  "city",
  "postalCode",
  "deliveryNote",
  "cardName",
  "expiry",
]);
type TextField = typeof TextField.Type;

const SecretField = Schema.Literals(["cardNumber", "cvc"]);
type SecretField = typeof SecretField.Type;
const Secret = Schema.Redacted(Schema.String);

const Model = Schema.Struct({
  isNarrow: Schema.Boolean,
  isSummaryOpen: Schema.Boolean,
  /** The open step's index; `STEPS.length` once the order is placed. */
  step: Schema.Number,
  attemptedSteps: Schema.Number,
  quantities: Schema.Record(ItemId, Schema.Number),
  promoCode: Schema.String,
  isPromoChecked: Schema.Boolean,
  email: Schema.String,
  firstName: Schema.String,
  lastName: Schema.String,
  country: Select.SelectValue,
  address: Schema.String,
  apartment: Schema.String,
  city: Schema.String,
  state: Select.SelectValue,
  postalCode: Schema.String,
  delivery: Delivery,
  isGift: Schema.Boolean,
  deliveryNote: Schema.String,
  cardNumber: Secret,
  cardName: Schema.String,
  expiry: Schema.String,
  cvc: Secret,
  billingMatches: Schema.Boolean,
});
type Model = typeof Model.Type;

const CheckoutWizardMessage = UiSchema.TaggedEnum({
  ChangedViewport: { isNarrow: Schema.Boolean },
  ToggledSummary: { open: Schema.Boolean },
  ChangedQuantity: { item: ItemId, quantity: Schema.Number },
  ChangedPromoCode: { value: Schema.String },
  RequestedPromo: {},
  ChangedText: { field: TextField, value: Schema.String },
  ChangedSecret: { field: SecretField, value: Secret },
  PickedOption: {
    field: Schema.Literals(["country", "state"]),
    value: Select.SelectValue,
  },
  PickedDelivery: { value: Delivery },
  ToggledOption: {
    field: Schema.Literals(["isGift", "billingMatches"]),
    checked: Schema.Boolean,
  },
  PressedContinueShopping: {},
  PressedStep: { step: Schema.Number },
  SubmittedStep: {},
});
const Message = CheckoutWizardMessage;
type H = Html.H<typeof Message.Type>;

const money = (amount: number) => `$${amount.toFixed(2)}`;
const priceOrFree = (amount: number) => (amount === 0 ? "Free" : money(amount));

const countryOf = (model: Model) =>
  COUNTRIES.find(({ value }) => value === model.country) ?? US;

const orderOf = (model: Model) => {
  const items = CART_ITEMS.map((item) => ({
    ...item,
    quantity: model.quantities[item.id],
  })).filter(({ quantity }) => quantity > 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const promo = model.isPromoChecked
    ? PROMOS[model.promoCode.trim().toUpperCase()]
    : undefined;
  const discount = subtotal * (promo?.rate ?? 0);
  const goods = subtotal - discount;
  const shippingBy = (delivery: Delivery) =>
    delivery === "standard" && goods >= FREE_SHIPPING_THRESHOLD
      ? 0
      : DELIVERY_OPTIONS[delivery].price;
  const tax = goods * TAX_RATE;
  return {
    items,
    itemCount: items.reduce((sum, { quantity }) => sum + quantity, 0),
    subtotal,
    promo,
    discount,
    goods,
    shippingBy,
    tax,
    total: goods + shippingBy(model.delivery) + tax,
  };
};

type Errors = Partial<
  Record<
    TextField | SecretField | "items" | "state" | "delivery",
    string | undefined
  >
>;

const required = (value: string) =>
  value.trim() === "" ? "Required" : undefined;

const matching = (value: string, pattern: RegExp, error: string) =>
  pattern.test(value.trim()) ? undefined : error;

const countErrors = (errors: Errors) =>
  Object.values(errors).filter((error) => error !== undefined).length;

interface CheckoutStep {
  readonly label: string;
  readonly icon: Glyph;
  readonly heading: string;
  readonly description?: string;
  readonly errors: (model: Model) => Errors;
  readonly content: (
    h: H,
    model: Model,
    shownErrors: Errors,
  ) => View.Input<typeof Message.Type>;
}

const textInputs = (
  h: H,
  model: Model,
  errors: Errors,
  formLayout: FormLayoutDefaults,
) => {
  const draw = (
    field: TextField | SecretField,
    look: TextInputLookProps,
    value: string,
    onChange: (value: string) => typeof Message.Type,
  ) =>
    TextInput(h, {
      ...look,
      key: field,
      formLayout,
      props: { value, invalid: errors[field] !== undefined },
      error: errors[field],
      onUpdate: (event) => onChange(event.value),
    });
  return {
    input: (field: TextField, look: TextInputLookProps) =>
      draw(field, look, model[field], (value) =>
        Message.ChangedText({ field, value }),
      ),
    secretInput: (field: SecretField, look: TextInputLookProps) =>
      draw(field, look, Redacted.value(model[field]), (value) =>
        Message.ChangedSecret({ field, value: Redacted.make(value) }),
      ),
  };
};

const promoStatus = (model: Model, promo: Promo | undefined) => {
  if (promo !== undefined)
    return { type: "success", message: `${promo.label} applied.` } as const;
  if (model.promoCode.trim() === "") return undefined;
  return {
    type: "warning",
    message: model.isPromoChecked
      ? "That promo code is not valid."
      : "Press Apply to check this code.",
  } as const;
};

const cartStep: CheckoutStep = {
  label: "Cart",
  icon: ShoppingCart,
  heading: "Review your cart",
  errors: (model) => ({
    items:
      orderOf(model).items.length === 0 ? "Your cart is empty." : undefined,
  }),
  content: (h, model, errors) => {
    const { items, promo } = orderOf(model);
    return [
      Field(
        h,
        {
          key: "items",
          label: "Cart items",
          isLabelHidden: true,
          statusVariant: "detached",
          props: { invalid: errors.items !== undefined },
          error: errors.items,
        },
        VStack(h, { gap: 4 }).children(
          items.map((item) =>
            VStack(h, { gap: 3 })
              .key(item.id)
              .children(
                HStack(h, { gap: 4, vAlign: "start", wrap: "wrap" }).children(
                  Thumbnail(h, {
                    key: `cart-${item.id}`,
                    src: PRODUCT_IMAGE_URL,
                    alt: item.name,
                  }),
                  VStack(h, {
                    gap: 1,
                    xstyle: stackItem({ size: "fill" }),
                  }).children(
                    HStack(h, {
                      gap: 2,
                      hAlign: "between",
                      vAlign: "start",
                    }).children(
                      HStack(h, {
                        gap: 2,
                        vAlign: "center",
                        wrap: "wrap",
                      }).children(
                        Text(h, { type: "body", weight: "medium" }).children(
                          item.name,
                        ),
                        item.isLimited &&
                          Badge(h, { variant: "green", label: "Limited" }),
                      ),
                      Text(h, { type: "body", weight: "bold" }).children(
                        money(item.price * item.quantity),
                      ),
                    ),
                    Text(h, {
                      type: "supporting",
                      color: "secondary",
                    }).children(`${item.variant} · ${money(item.price)} each`),
                    HStack(h, { gap: 2, vAlign: "center" }).children(
                      NumberInput(h, {
                        key: item.id,
                        label: `Quantity of ${item.name}`,
                        isLabelHidden: true,
                        hasNumberSteppers: true,
                        width: 96,
                        props: {
                          value: item.quantity,
                          min: 0,
                          max: 10,
                          format: { maximumFractionDigits: 0 },
                        },
                        onEmit: {
                          Updated: ({ value }) =>
                            value === null
                              ? undefined
                              : Message.ChangedQuantity({
                                  item: item.id,
                                  quantity: value,
                                }),
                          Committed: () => undefined,
                        },
                      }),
                      Button(h, {
                        label: "Remove",
                        variant: "ghost",
                        onPress: Message.ChangedQuantity({
                          item: item.id,
                          quantity: 0,
                        }),
                      }),
                    ),
                  ),
                ),
                Divider(h),
              ),
          ),
        ),
      ),
      HStack(h, { gap: 2, vAlign: "end" }).children(
        VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
          TextInput(h, {
            key: "promo",
            label: "Promo code",
            placeholder: "WELCOME10",
            status: promoStatus(model, promo),
            props: { value: model.promoCode },
            onUpdate: ({ value }) => Message.ChangedPromoCode({ value }),
            // Enter applies the code instead of submitting the step.
            element: h.input.on(
              "keydown",
              ({ key }) =>
                key === "Enter" ? Message.RequestedPromo() : undefined,
              { preventDefault: true },
            ),
          }),
        ),
        Button(h, { label: "Apply", onPress: Message.RequestedPromo() }),
      ),
    ];
  },
};

const shippingStep: CheckoutStep = {
  label: "Shipping",
  icon: MapPin,
  heading: "Where should it go?",
  description: "Delivery options and tax are calculated from this address.",
  errors: (model) => {
    const { postalCode } = countryOf(model);
    return {
      email: matching(
        model.email,
        /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u,
        "Enter an email address for order updates.",
      ),
      firstName: required(model.firstName),
      lastName: required(model.lastName),
      address: required(model.address),
      city: required(model.city),
      state:
        model.country === "us" && model.state === null ? "Required" : undefined,
      postalCode: matching(
        model.postalCode,
        postalCode.pattern,
        postalCode.error,
      ),
    };
  },
  content: (h, model, errors) =>
    FormLayout(h, { defaultOptionality: "required" }, (form) => {
      const { input } = textInputs(h, model, errors, form);
      const row = FormLayout(h, {
        direction: model.isNarrow ? "vertical" : "horizontal",
      });
      const { postalCode } = countryOf(model);
      return [
        input("email", {
          label: "Email",
          type: "email",
          placeholder: "you@example.com",
          description: "Order confirmation and tracking go here.",
        }),
        row.children(
          input("firstName", { label: "First name" }),
          input("lastName", { label: "Last name" }),
        ),
        Selector(h, {
          key: "country",
          label: "Country",
          formLayout: form,
          props: {
            items: COUNTRIES.map(({ value, label }) => ({ value, label })),
            value: model.country,
          },
          onEmit: {
            Picked: ({ value }) =>
              Message.PickedOption({ field: "country", value }),
          },
        }),
        input("address", {
          label: "Street address",
          placeholder: "123 Main Street",
        }),
        input("apartment", {
          label: "Apartment, suite, etc.",
          isOptional: true,
        }),
        row.children(
          input("city", { label: "City" }),
          model.country === "us" &&
            Selector(h, {
              key: "state",
              label: "State",
              formLayout: form,
              props: {
                items: US_STATES,
                value: model.state,
                placeholder: "Select state",
                invalid: errors.state !== undefined,
              },
              error: errors.state,
              onEmit: {
                Picked: ({ value }) =>
                  Message.PickedOption({ field: "state", value }),
              },
            }),
          input("postalCode", {
            label: postalCode.label,
            placeholder: postalCode.placeholder,
          }),
        ),
      ];
    }),
};

const deliveryStep: CheckoutStep = {
  label: "Delivery",
  icon: Truck,
  heading: "How fast do you need it?",
  description:
    "Estimates run from the day the order ships, usually 1–3 business days after you place it.",
  errors: (model) => ({
    delivery:
      model.delivery === "overnight" && model.country !== "us"
        ? "Overnight delivery is only available in the US."
        : undefined,
  }),
  content: (h, model, errors) => {
    const { shippingBy } = orderOf(model);
    return FormLayout(h, { defaultOptionality: "required" }, (form) => [
      DeliveryList(
        h,
        {
          key: "delivery",
          label: "Delivery method",
          formLayout: form,
          props: {
            value: model.delivery,
            invalid: errors.delivery !== undefined,
          },
          error: errors.delivery,
          onEmit: { Picked: ({ value }) => Message.PickedDelivery({ value }) },
        },
        Delivery.literals.map((delivery) => ({
          value: delivery,
          label: DELIVERY_OPTIONS[delivery].label,
          description: DELIVERY_OPTIONS[delivery].window,
          endContent: Text(h, { type: "body", weight: "medium" }).children(
            priceOrFree(shippingBy(delivery)),
          ),
        })),
      ),
      Divider(h),
      CheckboxInput(h, {
        key: "gift",
        label: "This is a gift",
        formLayout: form,
        props: { checked: model.isGift },
        onEmit: {
          Toggled: ({ checked }) =>
            Message.ToggledOption({ field: "isGift", checked }),
        },
      }),
      TextArea(h, {
        key: "note",
        label: model.isGift ? "Gift message" : "Delivery instructions",
        isOptional: true,
        formLayout: form,
        rows: 3,
        htmlMaxLength: 240,
        placeholder: model.isGift
          ? "Happy birthday — hope these get plenty of use."
          : "Leave with the neighbour at number 14.",
        description: model.isGift
          ? "Printed on a card. Prices are left off the packing slip."
          : "Passed to the carrier where they support it.",
        props: { value: model.deliveryNote },
        onUpdate: ({ value }) =>
          Message.ChangedText({ field: "deliveryNote", value }),
      }),
    ]);
  },
};

// Demo only: a real checkout mounts its payment provider's own card fields
// here, so that card details never reach the page.
const paymentStep: CheckoutStep = {
  label: "Payment",
  icon: CreditCard,
  heading: "Payment",
  description:
    "This template validates payment details and completes locally. No card is charged.",
  errors: (model) => ({
    cardNumber: matching(
      Redacted.value(model.cardNumber),
      /^(?:\d\s*){15,}$/u,
      "Enter the full card number.",
    ),
    cardName: required(model.cardName) && "Enter the name printed on the card.",
    expiry: matching(model.expiry, /^\d{2}\s?\/\s?\d{2}$/u, "Use MM/YY."),
    cvc: matching(Redacted.value(model.cvc), /^\d{3,4}$/u, "3 or 4 digits."),
  }),
  content: (h, model, errors) =>
    FormLayout(h, { defaultOptionality: "required" }, (form) => {
      const { input, secretInput } = textInputs(h, model, errors, form);
      return [
        secretInput("cardNumber", {
          label: "Card number",
          inputMode: "numeric",
          placeholder: "4242 4242 4242 4242",
        }),
        input("cardName", { label: "Name on card" }),
        HStack(h, { gap: 4, wrap: "wrap" }).children(
          input("expiry", {
            label: "Expiry",
            width: 140,
            placeholder: "MM/YY",
          }),
          secretInput("cvc", {
            label: "CVC",
            width: 140,
            inputMode: "numeric",
            placeholder: "123",
          }),
        ),
        Divider(h),
        CheckboxInput(h, {
          key: "billing",
          label: "Billing address matches the shipping address",
          formLayout: form,
          props: { checked: model.billingMatches },
          onEmit: {
            Toggled: ({ checked }) =>
              Message.ToggledOption({ field: "billingMatches", checked }),
          },
        }),
        !model.billingMatches &&
          Banner(h, {
            status: "info",
            title: "Connect a billing-address step",
            description:
              "This local example does not collect a separate billing address or send payment. Add that flow with your payment provider.",
          }),
      ];
    }),
};

const STEPS = [cartStep, shippingStep, deliveryStep, paymentStep];

const stepToward = (model: Model, target: number) => {
  const blocked = STEPS.findIndex(
    ({ errors }, index) =>
      index >= model.step && index < target && countErrors(errors(model)) > 0,
  );
  return blocked === -1
    ? { step: target, attemptedSteps: Math.max(model.attemptedSteps, target) }
    : {
        step: blocked,
        attemptedSteps: Math.max(model.attemptedSteps, blocked + 1),
      };
};

const CheckoutForm = Html.ref("CheckoutForm", "form");
const StepHeading = Html.ref("StepHeading", "h2");
const focusStepHeading = HtmlCommand.focus(StepHeading, () => Component.noop);

const headingRow = (h: H, label: string, value: string) =>
  HStack(h, { hAlign: "between", vAlign: "center" }).children(
    Text(h, { type: "large", weight: "bold" }).children(label),
    Text(h, { type: "large", weight: "bold" }).children(value),
  );

const totalRow = (h: H, label: string, value: string) =>
  HStack(h, { hAlign: "between", vAlign: "center" }).children(
    Text(h, { type: "body", color: "secondary" }).children(label),
    Text(h, { type: "body" }).children(value),
  );

const orderSummary = (h: H, model: Model) => {
  const order = orderOf(model);
  const body = VStack(h, { gap: 4 }).children(
    VStack(h, { gap: 3 }).children(
      order.items.map((item) =>
        HStack(h, { gap: 3, vAlign: "start" })
          .key(item.id)
          .children(
            Thumbnail(h, {
              key: `summary-${item.id}`,
              src: PRODUCT_IMAGE_URL,
              alt: item.name,
            }),
            VStack(h, {
              gap: 0.5,
              xstyle: stackItem({ size: "fill" }),
            }).children(
              HStack(h, {
                gap: 2,
                hAlign: "between",
                vAlign: "start",
              }).children(
                Text(h, { type: "body", weight: "medium" }).children(item.name),
                Text(h, { type: "body", weight: "bold" }).children(
                  money(item.price * item.quantity),
                ),
              ),
              Text(h, { type: "supporting", color: "secondary" }).children(
                `${item.variant} · Qty ${String(item.quantity)}`,
              ),
            ),
          ),
      ),
    ),
    Divider(h),
    VStack(h, { gap: 2 }).children(
      totalRow(h, "Subtotal", money(order.subtotal)),
      order.promo &&
        totalRow(h, order.promo.label, `−${money(order.discount)}`),
      totalRow(
        h,
        `${DELIVERY_OPTIONS[model.delivery].label} delivery`,
        priceOrFree(order.shippingBy(model.delivery)),
      ),
      totalRow(h, "Estimated tax", money(order.tax)),
      Divider(h),
      headingRow(h, "Total", money(order.total)),
    ),
    order.goods < FREE_SHIPPING_THRESHOLD &&
      Banner(h, {
        status: "info",
        icon: Icon(h, { icon: Truck, size: "sm" }),
        title: `${money(FREE_SHIPPING_THRESHOLD - order.goods)} away from free standard shipping`,
      }),
  );
  return Card(h, { padding: 5 }).children(
    model.isNarrow
      ? Collapsible(h, {
          props: { open: model.isSummaryOpen },
          onEmit: {
            Toggled: ({ open }) => Message.ToggledSummary({ open }),
            Settled: () => undefined,
          },
          trigger: `Order summary · ${money(order.total)}`,
          children: VStack(h, { paddingBlockStart: 3 }).children(body),
        })
      : VStack(h, { gap: 4 }).children(
          HStack(h, { gap: 2, vAlign: "center", hAlign: "between" }).children(
            Text(h, { type: "label" }).children("Order summary"),
            Badge(h, {
              label: `${String(order.itemCount)} ${order.itemCount === 1 ? "item" : "items"}`,
            }),
          ),
          body,
        ),
  );
};

const stepHeading = (h: H, text: string) =>
  Heading(h, { level: 2, xstyle: styles.focusWithoutRing })
    .ref(StepHeading)
    .attr("tabindex", "-1")
    .children(text);

const confirmation = (h: H, model: Model) =>
  VStack(h, { gap: 4 }).children(
    Banner(h, {
      status: "success",
      title: "Order confirmed",
      description: `This local example completed an order for ${money(orderOf(model).total)}. No payment was sent.`,
    }),
    stepHeading(h, "Thanks for your order"),
    Text(h, { type: "body", color: "secondary" }).children(
      "The completion is stored in this page's Model so the template ends in a real, reviewable outcome.",
    ),
  );

const stepForm = (h: H, model: Model, step: CheckoutStep) => {
  const shownErrors = STEPS.map(({ errors }, index) =>
    index < model.attemptedSteps ? errors(model) : {},
  );
  const errors = shownErrors[model.step] ?? {};
  const errorCount = countErrors(errors);
  const isFirst = model.step === 0;
  const isLast = model.step === STEPS.length - 1;
  return Form.Form(h, {
    onEmit: { Submitted: () => Message.SubmittedStep() },
    view: (form) =>
      form.root(h.form.ref(CheckoutForm)).children(
        VStack(h, { gap: 6 }).children(
          Stepper(
            h,
            {
              label: "Checkout progress",
              activeStep: model.step,
              onStepPress: (index) => Message.PressedStep({ step: index }),
            },
            STEPS.map(({ label, icon }, index) => {
              const hasError = countErrors(shownErrors[index] ?? {}) > 0;
              return {
                label,
                indicator: Icon(h, {
                  icon: hasError ? "error" : icon,
                  size: "sm",
                }),
                status: hasError ? "error" : undefined,
              };
            }),
          ),
          VStack(h, { gap: 5 })
            .key(step.label)
            .children(
              VStack(h, { gap: 1 }).children(
                stepHeading(h, step.heading),
                step.description !== undefined &&
                  Text(h, { type: "supporting", color: "secondary" }).children(
                    step.description,
                  ),
              ),
              step.content(h, model, errors),
            ),
          VStack(h, { gap: 3, hAlign: "start" }).children(
            errorCount > 0 &&
              FieldStatus(h, {
                type: "error",
                variant: "detached",
                message:
                  errorCount === 1
                    ? "One problem above needs fixing first."
                    : `${String(errorCount)} problems above need fixing first.`,
              }),
            HStack(h, { gap: 3, vAlign: "center", width: "100%" })
              .key("actions")
              .children(
                Button(h, {
                  label: isFirst ? "Continue shopping" : "Back",
                  onPress: isFirst
                    ? Message.PressedContinueShopping()
                    : Message.PressedStep({ step: model.step - 1 }),
                }),
                VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
                  Button(h, {
                    label: isLast
                      ? `Pay ${money(orderOf(model).total)}`
                      : "Continue",
                    variant: "primary",
                    width: "100%",
                    props: { type: "submit" },
                  }),
                ),
              ),
          ),
        ),
      ),
  });
};

export const CheckoutWizard = Html.component({
  name: "CheckoutWizard",
  model: Model,
  message: CheckoutWizardMessage,
  // Keeps the card details out of the browser's history.
  restore: false,
}).make({
  init: () => ({
    isNarrow: false,
    isSummaryOpen: false,
    step: 0,
    attemptedSteps: 0,
    quantities: { mug: 2, plate: 1, bowl: 1 },
    promoCode: "",
    isPromoChecked: false,
    email: "",
    firstName: "",
    lastName: "",
    country: "us",
    address: "",
    apartment: "",
    city: "",
    state: null,
    postalCode: "",
    delivery: "standard" as const,
    isGift: false,
    deliveryNote: "",
    cardNumber: Redacted.make(""),
    cardName: "",
    expiry: "",
    cvc: Redacted.make(""),
    billingMatches: true,
  }),
  update: {
    ChangedViewport: ($, { isNarrow }) => $.evolve({ isNarrow }),
    ToggledSummary: ($, { open }) => $.evolve({ isSummaryOpen: open }),
    ChangedQuantity: ($, { item, quantity }) => {
      const next = $.evolve({
        quantities: (quantities) => ({ ...quantities, [item]: quantity }),
      });
      // At zero the item's row goes, and the focus in it.
      return quantity === 0 ? next.run(focusStepHeading) : next;
    },
    ChangedPromoCode: ($, { value }) =>
      $.evolve({ promoCode: value, isPromoChecked: false }),
    RequestedPromo: ($) => $.evolve({ isPromoChecked: true }),
    ChangedText: ($, { field, value }) => ({ ...$.model, [field]: value }),
    ChangedSecret: ($, { field, value }) => ({ ...$.model, [field]: value }),
    PickedOption: ($, { field, value }) => ({ ...$.model, [field]: value }),
    PickedDelivery: ($, { value }) => $.evolve({ delivery: () => value }),
    ToggledOption: ($, { field, checked }) => ({
      ...$.model,
      [field]: checked,
    }),
    PressedContinueShopping: ($) =>
      // Demo only: replace this toast with a link to the store.
      $.send(
        ToastProvider,
        showToast({
          body: "Demo: the store would open here",
          uniqueID: "continue-shopping",
        }),
      ),
    PressedStep: ($, { step }) => {
      const next = stepToward($.model, step);
      return next.step === step
        ? $.evolve(next).run(focusStepHeading)
        : $.evolve(next).run(Form.FormFocusInvalid.make({ ref: CheckoutForm }));
    },
    // `Form` focuses the first invalid field when the step stays open.
    SubmittedStep: ($) => {
      const next = stepToward($.model, $.model.step + 1);
      return next.step === $.model.step
        ? $.evolve(next)
        : $.evolve(next).run(focusStepHeading);
    },
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(NARROW_QUERY, (isNarrow) =>
      Message.ChangedViewport({ isNarrow }),
    ),
  ],
  view: (h, model) => {
    const { isNarrow } = model;
    const step = STEPS[model.step];
    const form = VStack(h, {
      xstyle: [stackItem({ size: "fill" }), !isNarrow && styles.formColumn],
    })
      .key("form")
      .children(
        step === undefined ? confirmation(h, model) : stepForm(h, model, step),
      );
    const summary = VStack(h, { xstyle: !isNarrow && styles.summaryColumn })
      .key("summary")
      .children(orderSummary(h, model));
    return Layout(h, {
      height: "fill",
      padding: 6,
      contentWidth: 1000,
      content: LayoutContent(h, { role: "main" }).children(
        VStack(h, { gap: 6 }).children(
          HStack(h, { gap: 3, vAlign: "center" }).children(
            VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
              Heading(h, { level: 1 }).children("Checkout"),
            ),
            HStack(h, { gap: 1.5, vAlign: "center" }).children(
              Icon(h, { icon: Lock, size: "sm", color: "secondary" }),
              Text(h, { type: "supporting", color: "secondary" }).children(
                "Secure checkout",
              ),
            ),
          ),
          Stack(h, {
            direction: isNarrow ? "vertical" : "horizontal",
            wrap: isNarrow ? "nowrap" : "wrap",
            gap: 6,
            vAlign: "start",
          }).children(isNarrow ? [summary, form] : [form, summary]),
        ),
      ),
    });
  },
});
