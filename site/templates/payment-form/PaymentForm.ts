import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import { spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { Badge } from "astryx-effect/Badge.ts";
import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { Collapsible } from "astryx-effect/Collapsible.ts";
import { AlertDialog, DialogHeader } from "astryx-effect/Dialog.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent, LayoutFooter } from "astryx-effect/Layout.ts";
import { Link } from "astryx-effect/Link.ts";
import { NumberInput } from "astryx-effect/NumberInput.ts";
import { makeRadioList } from "astryx-effect/RadioList.ts";
import { Section } from "astryx-effect/Section.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { Stack } from "astryx-effect/Stack.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextArea } from "astryx-effect/TextArea.ts";
import { TextInput, type TextInputProps } from "astryx-effect/TextInput.ts";
import { Thumbnail } from "astryx-effect/Thumbnail.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as HtmlSubscription from "effect/ui/html/HtmlSubscription";
import * as KitDialog from "effect/ui/kit/Dialog";
import * as Form from "effect/ui/kit/Form";
import * as Select from "effect/ui/kit/Select";
import * as UiSchema from "effect/ui/UiSchema";
import {
  CircleCheck as CircleCheckSvg,
  CreditCard as CreditCardSvg,
  Lock as LockSvg,
  ShieldCheck as ShieldCheckSvg,
  Smartphone as SmartphoneSvg,
  Truck as TruckSvg,
  Wallet as WalletSvg,
} from "lucide-static";

const CircleCheck = svg(CircleCheckSvg);
const CreditCard = svg(CreditCardSvg);
const Lock = svg(LockSvg);
const ShieldCheck = svg(ShieldCheckSvg);
const Smartphone = svg(SmartphoneSvg);
const Truck = svg(TruckSvg);
const Wallet = svg(WalletSvg);

const NARROW_QUERY = "(max-width: 767px)";

const PRODUCT_IMAGE_URL =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const options = (labels: readonly string[]) =>
  labels.map((label) => ({ value: label, label }));

const MONTHS = options([
  "01",
  "02",
  "03",
  "04",
  "05",
  "06",
  "07",
  "08",
  "09",
  "10",
  "11",
  "12",
]);

const YEARS = options(
  Array.from({ length: 12 }, (_, index) => String(2026 + index)),
);

const US_STATES = options([
  "Alabama",
  "Alaska",
  "Arizona",
  "Arkansas",
  "California",
  "Colorado",
  "Connecticut",
  "Delaware",
  "Florida",
  "Georgia",
  "Hawaii",
  "Idaho",
  "Illinois",
  "Indiana",
  "Iowa",
  "Kansas",
  "Kentucky",
  "Louisiana",
  "Maine",
  "Maryland",
  "Massachusetts",
  "Michigan",
  "Minnesota",
  "Mississippi",
  "Missouri",
  "Montana",
  "Nebraska",
  "Nevada",
  "New Hampshire",
  "New Jersey",
  "New Mexico",
  "New York",
  "North Carolina",
  "North Dakota",
  "Ohio",
  "Oklahoma",
  "Oregon",
  "Pennsylvania",
  "Rhode Island",
  "South Carolina",
  "South Dakota",
  "Tennessee",
  "Texas",
  "Utah",
  "Vermont",
  "Virginia",
  "Washington",
  "West Virginia",
  "Wisconsin",
  "Wyoming",
]);

const ItemId = Schema.Literals(["mug", "plate", "bowl"]);

const ORDER_ITEMS = [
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
type OrderItem = (typeof ORDER_ITEMS)[number];

const Delivery = Schema.Literals(["standard", "expedited"]);
type Delivery = typeof Delivery.Type;

const DeliveryList = makeRadioList({ value: Delivery });

const DELIVERY_OPTIONS = {
  standard: { label: "Standard (3–7 business days)", price: 4.95 },
  expedited: { label: "Expedited (1–2 business days)", price: 9.95 },
};

const TAX_RATE = 0.08;
const FREE_SHIPPING_THRESHOLD = 300;

const TRUST_MARKS = [
  { icon: ShieldCheck, label: "Secure Payment" },
  { icon: Lock, label: "SSL Encrypted" },
  { icon: CircleCheck, label: "Free Returns" },
];

const POLICIES = [
  "Refund policy",
  "Privacy policy",
  "Terms of service",
  "Cancellations",
];

// Demo only: replace each toast with the call it names.
const DEMO_TOASTS = {
  signIn: "Demo: sign-in would start here",
  payPal: "Demo: PayPal checkout would start here",
  googlePay: "Demo: Google Pay checkout would start here",
  applyPromo: "Demo: the promo code would be applied here",
  removeItem: "Demo: this item would be removed from your cart here",
  saveForLater: "Demo: this item would be saved for later here",
  continueShopping: "Demo: the store would open here",
  placeOrder: "Demo: your order would be placed here",
};

const DemoAction = Schema.Literals([
  "signIn",
  "payPal",
  "googlePay",
  "applyPromo",
  "saveForLater",
  "continueShopping",
]);

const demoToast = (action: keyof typeof DEMO_TOASTS) =>
  showToast({ body: DEMO_TOASTS[action], uniqueID: action });

const styles = stylex.create({
  // The minimum widths wrap the summary below the form on a phone's first
  // paint, before the media query answers.
  formColumn: { flexBasis: 0, minWidth: "min(100%, 320px)" },
  summaryColumn: {
    flexBasis: 0,
    minWidth: "min(100%, 300px)",
    position: "sticky",
    top: spacingVars["--spacing-4"],
    alignSelf: "flex-start",
  },
  itemName: { flexBasis: 0, flexGrow: 1 },
  itemPrice: { marginInlineStart: "auto" },
});

const TextField = Schema.Literals([
  "email",
  "firstName",
  "lastName",
  "address",
  "city",
  "zip",
  "phone",
  "cardName",
  "billingAddress",
  "billingCity",
  "billingZip",
  "promoCode",
  "giftTo",
  "giftFrom",
  "giftMessage",
]);
type TextField = typeof TextField.Type;

const SecretField = Schema.Literals(["cardNumber", "cvc"]);
type SecretField = typeof SecretField.Type;
const Secret = Schema.Redacted(Schema.String);

const SelectField = Schema.Literals([
  "state",
  "expiryMonth",
  "expiryYear",
  "billingState",
]);
type SelectField = typeof SelectField.Type;

const ToggleField = Schema.Literals([
  "emailOffers",
  "saveInfo",
  "billingMatchesShipping",
  "hasGiftMessage",
]);
type ToggleField = typeof ToggleField.Type;

const Model = Schema.Struct({
  isNarrow: Schema.Boolean,
  isSummaryOpen: Schema.Boolean,
  removing: Schema.NullOr(ItemId),
  showsErrors: Schema.Boolean,
  quantities: Schema.Record(ItemId, Schema.Number),
  email: Schema.String,
  emailOffers: Schema.Boolean,
  firstName: Schema.String,
  lastName: Schema.String,
  address: Schema.String,
  city: Schema.String,
  zip: Schema.String,
  state: Select.SelectValue,
  phone: Schema.String,
  saveInfo: Schema.Boolean,
  delivery: Delivery,
  cardNumber: Secret,
  expiryMonth: Select.SelectValue,
  expiryYear: Select.SelectValue,
  cvc: Secret,
  cardName: Schema.String,
  billingMatchesShipping: Schema.Boolean,
  billingAddress: Schema.String,
  billingCity: Schema.String,
  billingZip: Schema.String,
  billingState: Select.SelectValue,
  promoCode: Schema.String,
  hasGiftMessage: Schema.Boolean,
  giftTo: Schema.String,
  giftFrom: Schema.String,
  giftMessage: Schema.String,
});
type Model = typeof Model.Type;

const PaymentFormMessage = UiSchema.TaggedEnum({
  ChangedViewport: { isNarrow: Schema.Boolean },
  ToggledSummary: { open: Schema.Boolean },
  ChangedQuantity: { item: ItemId, quantity: Schema.Number },
  RequestedRemoval: { item: ItemId },
  CanceledRemoval: {},
  ConfirmedRemoval: {},
  ChangedText: { field: TextField, value: Schema.String },
  ChangedSecret: { field: SecretField, value: Secret },
  PickedOption: { field: SelectField, value: Select.SelectValue },
  PickedDelivery: { value: Delivery },
  ToggledOption: { field: ToggleField, checked: Schema.Boolean },
  PressedDemoAction: { action: DemoAction },
  SubmittedOrder: {},
});
const Message = PaymentFormMessage;
type H = Html.H<typeof Message.Type>;

const money = (amount: number) => `$${amount.toFixed(2)}`;

const REQUIRED_FIELDS = [
  "email",
  "firstName",
  "lastName",
  "address",
  "city",
  "zip",
  "state",
  "phone",
  "cardNumber",
  "expiryMonth",
  "expiryYear",
  "cvc",
  "cardName",
] as const;

const BILLING_FIELDS = [
  "billingAddress",
  "billingCity",
  "billingZip",
  "billingState",
] as const;

type Errors = Partial<Record<TextField | SecretField | SelectField, string>>;

const isBlank = (value: Select.SelectValue | typeof Secret.Type) => {
  const answer = Redacted.isRedacted(value) ? Redacted.value(value) : value;
  return typeof answer === "string" ? answer.trim() === "" : answer === null;
};

const errorsOf = (model: Model): Errors =>
  Object.fromEntries(
    [
      ...REQUIRED_FIELDS,
      ...(model.billingMatchesShipping ? [] : BILLING_FIELDS),
    ]
      .filter((field) => isBlank(model[field]))
      .map((field) => [field, "Required"]),
  );

const sectionTitle = (h: H, title: string) =>
  Text(h, { type: "large", weight: "bold", as: "h2" }).children(title);

const supportingText = (h: H, text: string) =>
  Text(h, { type: "supporting", color: "secondary" }).children(text);

const checkoutForm = (h: H, model: Model) => {
  const errors = model.showsErrors ? errorsOf(model) : {};
  type InputLook = Omit<TextInputProps<typeof Message.Type>, "props">;
  const drawInput = (
    field: TextField | SecretField,
    look: InputLook,
    value: string,
    onChange: (value: string) => typeof Message.Type,
  ) =>
    TextInput(h, {
      size: "lg",
      ...look,
      key: field,
      props: { value, invalid: errors[field] !== undefined },
      error: errors[field],
      onUpdate: (event) => onChange(event.value),
    });
  const input = (field: TextField, look: InputLook) =>
    drawInput(field, look, model[field], (value) =>
      Message.ChangedText({ field, value }),
    );
  const secretInput = (field: SecretField, look: InputLook) =>
    drawInput(field, look, Redacted.value(model[field]), (value) =>
      Message.ChangedSecret({ field, value: Redacted.make(value) }),
    );
  const select = (
    field: SelectField,
    label: string,
    placeholder: string,
    items: ReturnType<typeof options>,
  ) =>
    Selector(h, {
      key: field,
      size: "lg",
      label,
      props: {
        items,
        placeholder,
        value: model[field],
        invalid: errors[field] !== undefined,
      },
      error: errors[field],
      onEmit: {
        Picked: ({ value }) => Message.PickedOption({ field, value }),
      },
    });
  const checkbox = (field: ToggleField, label: string) =>
    CheckboxInput(h, {
      key: field,
      label,
      props: { checked: model[field] },
      onEmit: {
        Toggled: ({ checked }) => Message.ToggledOption({ field, checked }),
      },
    });
  return Form.Form(h, {
    onEmit: { Submitted: () => Message.SubmittedOrder() },
    view: (form) =>
      form.root(h.form).children(
        VStack(h, { gap: 8 }).children(
          VStack(h, { gap: 1 }).children(
            HStack(h, { gap: 2, hAlign: "between", vAlign: "center" }).children(
              sectionTitle(h, "Sign in to check out"),
              Button(h, {
                label: "Sign In",
                size: "sm",
                onPress: Message.PressedDemoAction({ action: "signIn" }),
              }),
            ),
            supportingText(
              h,
              "Sign in to track your order and save your information for faster checkout.",
            ),
          ),
          VStack(h, { gap: 3 }).children(
            sectionTitle(h, "Contact Information"),
            input("email", {
              label: "Email",
              type: "email",
              placeholder: "you@example.com",
            }),
            checkbox("emailOffers", "Email me with news and offers"),
          ),
          VStack(h, { gap: 3 }).children(
            sectionTitle(h, "Shipping Information"),
            Grid(h, { columns: 2, gap: 3 }).children(
              input("firstName", { label: "First Name", placeholder: "John" }),
              input("lastName", { label: "Last Name", placeholder: "Doe" }),
            ),
            input("address", {
              label: "Address",
              placeholder: "123 Main Street",
            }),
            Grid(h, { columns: 2, gap: 3 }).children(
              input("city", { label: "City", placeholder: "New York" }),
              input("zip", { label: "ZIP Code", placeholder: "10001" }),
            ),
            select("state", "State", "Select state", US_STATES),
            input("phone", {
              label: "Phone Number",
              type: "tel",
              placeholder: "+1 (555) 123-4567",
            }),
            checkbox("saveInfo", "Save my information for a faster checkout"),
          ),
          VStack(h, { gap: 3 }).children(
            VStack(h, { gap: 1 }).children(
              sectionTitle(h, "Delivery"),
              supportingText(
                h,
                "Please allow 1–3 business days processing time before your order ships.",
              ),
            ),
            DeliveryList(
              h,
              {
                key: "delivery",
                label: "Delivery method",
                props: { value: model.delivery },
                onEmit: {
                  Picked: ({ value }) => Message.PickedDelivery({ value }),
                },
              },
              Delivery.literals.map((delivery) => ({
                value: delivery,
                label: DELIVERY_OPTIONS[delivery].label,
                endContent: Text(h, {
                  type: "body",
                  weight: "medium",
                }).children(money(DELIVERY_OPTIONS[delivery].price)),
              })),
            ),
          ),
          VStack(h, { gap: 3 }).children(
            VStack(h, { gap: 1 }).children(
              sectionTitle(h, "Payment Method"),
              supportingText(h, "All transactions are secure and encrypted."),
            ),
            Grid(h, { columns: { minWidth: 140, max: 2 }, gap: 3 }).children(
              Button(h, {
                label: "PayPal",
                size: "lg",
                icon: Icon(h, { icon: Wallet }),
                onPress: Message.PressedDemoAction({ action: "payPal" }),
              }),
              Button(h, {
                label: "Google Pay",
                size: "lg",
                icon: Icon(h, { icon: Smartphone }),
                onPress: Message.PressedDemoAction({ action: "googlePay" }),
              }),
            ),
            HStack(h, { gap: 3, vAlign: "center" }).children(
              VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
                Divider(h),
              ),
              supportingText(h, "OR"),
              VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
                Divider(h),
              ),
            ),
            // Demo only: a real checkout mounts its payment provider's own
            // card fields here, so that card details never reach the page.
            HStack(h, { gap: 1.5, vAlign: "center", wrap: "wrap" }).children(
              Icon(h, { icon: CreditCard, color: "secondary" }),
              Badge(h, { label: "Visa" }),
              Badge(h, { label: "Mastercard" }),
              Badge(h, { label: "Amex" }),
            ),
            secretInput("cardNumber", {
              label: "Card Number",
              inputMode: "numeric",
              placeholder: "1234 5678 9012 3456",
            }),
            Grid(h, { columns: 3, gap: 3 }).children(
              select("expiryMonth", "Expiry Month", "MM", MONTHS),
              select("expiryYear", "Expiry Year", "YY", YEARS),
              secretInput("cvc", {
                label: "CVC",
                inputMode: "numeric",
                placeholder: "123",
              }),
            ),
            input("cardName", {
              label: "Name on Card",
              placeholder: "John Doe",
            }),
            checkbox(
              "billingMatchesShipping",
              "Use shipping address as billing address",
            ),
            !model.billingMatchesShipping && [
              input("billingAddress", {
                label: "Address",
                placeholder: "123 Main Street",
              }),
              Grid(h, { columns: 2, gap: 3 }).children(
                input("billingCity", {
                  label: "City",
                  placeholder: "New York",
                }),
                input("billingZip", {
                  label: "ZIP Code",
                  placeholder: "10001",
                }),
              ),
              select("billingState", "State", "Select state", US_STATES),
            ],
          ),
          VStack(h, { gap: 3 }).children(
            sectionTitle(h, "Promo Code"),
            HStack(h, { gap: 2, vAlign: "center" }).children(
              VStack(h, { xstyle: stackItem({ size: "fill" }) }).children(
                input("promoCode", {
                  label: "Promo code",
                  isLabelHidden: true,
                  placeholder: "Enter promo code",
                  // Enter applies the code instead of placing the order.
                  element: h.input.on(
                    "keydown",
                    ({ key }) =>
                      key === "Enter"
                        ? Message.PressedDemoAction({ action: "applyPromo" })
                        : undefined,
                    { preventDefault: true },
                  ),
                }),
              ),
              Button(h, {
                label: "Apply",
                size: "lg",
                onPress: Message.PressedDemoAction({ action: "applyPromo" }),
              }),
            ),
          ),
          VStack(h, { gap: 3 }).children(
            sectionTitle(h, "Gift Options"),
            checkbox("hasGiftMessage", "Add a gift message"),
            model.hasGiftMessage && [
              Grid(h, { columns: 2, gap: 3 }).children(
                input("giftTo", {
                  label: "To",
                  isLabelHidden: true,
                  placeholder: "To",
                }),
                input("giftFrom", {
                  label: "From",
                  isLabelHidden: true,
                  placeholder: "From",
                }),
              ),
              TextArea(h, {
                key: "giftMessage",
                label: "Gift message",
                isLabelHidden: true,
                placeholder: "Write something here",
                props: { value: model.giftMessage },
                onUpdate: ({ value }) =>
                  Message.ChangedText({ field: "giftMessage", value }),
              }),
            ],
          ),
          VStack(h, { gap: 4 }).children(
            HStack(h, { gap: 5, hAlign: "center", wrap: "wrap" }).children(
              TRUST_MARKS.map(({ icon, label }) =>
                HStack(h, { gap: 1, vAlign: "center" }).children(
                  Icon(h, { icon, size: "sm", color: "secondary" }),
                  supportingText(h, label),
                ),
              ),
            ),
            VStack(h, { gap: 2 }).children(
              Button(h, {
                label: "Place Order",
                variant: "primary",
                size: "lg",
                width: "100%",
                props: { type: "submit" },
              }),
              Button(h, {
                label: "Continue Shopping",
                size: "lg",
                width: "100%",
                onPress: Message.PressedDemoAction({
                  action: "continueShopping",
                }),
              }),
            ),
            Divider(h),
            HStack(h, { gap: 4, vAlign: "center" }).children(
              POLICIES.map((policy) =>
                Link(h, { href: "#", type: "supporting" }, policy),
              ),
            ),
          ),
        ),
      ),
  });
};

const removeButton = (h: H, model: Model, item: OrderItem) => {
  const open = model.removing === item.id;
  const popupId = `remove-${item.id}`;
  return [
    Button(h, {
      label: "Remove",
      variant: "ghost",
      size: "sm",
      element: KitDialog.DialogTrigger(h, {
        props: { open, popupId },
        onPress: Message.RequestedRemoval({ item: item.id }),
      }),
    }),
    AlertDialog(
      h,
      {
        key: popupId,
        props: { open, id: popupId },
        onEmit: {
          RequestedOpen: () => Message.RequestedRemoval({ item: item.id }),
          RequestedClose: () => Message.CanceledRemoval(),
          Settled: () => undefined,
        },
      },
      (dialog) =>
        Layout(h, {
          header: DialogHeader(h, dialog, {
            title: `Remove ${item.name} from your cart?`,
            subtitle: "This demo won't change your cart.",
          }),
          footer: LayoutFooter(
            h,
            {},
            HStack(h, { gap: 2, hAlign: "end" }).children(
              Button(h, {
                label: "Cancel",
                variant: "ghost",
                element: dialog.close(h.button),
              }),
              Button(h, {
                label: "Remove",
                variant: "destructive",
                onPress: Message.ConfirmedRemoval(),
              }),
            ),
          ),
        }),
    ),
  ];
};

const orderLine = (h: H, model: Model, item: OrderItem) =>
  VStack(h, { gap: 3 })
    .key(item.id)
    .children(
      HStack(h, { gap: 3, vAlign: "start" }).children(
        Thumbnail(h, {
          key: item.id,
          src: PRODUCT_IMAGE_URL,
          alt: item.name,
        }),
        VStack(h, { gap: 1, xstyle: stackItem({ size: "fill" }) }).children(
          HStack(h, {
            gap: 2,
            hAlign: "between",
            vAlign: "start",
            wrap: "wrap",
          }).children(
            HStack(h, {
              gap: 2,
              vAlign: "center",
              wrap: "wrap",
              maxWidth: "100%",
              xstyle: styles.itemName,
            }).children(
              Text(h, { type: "body", weight: "medium" }).children(item.name),
              item.isLimited &&
                Badge(h, { variant: "green", label: "LIMITED EDITION" }),
            ),
            Text(h, {
              type: "body",
              weight: "bold",
              xstyle: styles.itemPrice,
            }).children(money(item.price * model.quantities[item.id])),
          ),
          supportingText(h, item.variant),
          HStack(h, { gap: 2, vAlign: "center" }).children(
            NumberInput(h, {
              key: item.id,
              label: `Quantity of ${item.name}`,
              isLabelHidden: true,
              width: 64,
              props: {
                value: model.quantities[item.id],
                min: 1,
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
            removeButton(h, model, item),
            Button(h, {
              label: "Save",
              variant: "ghost",
              size: "sm",
              onPress: Message.PressedDemoAction({ action: "saveForLater" }),
            }),
          ),
        ),
      ),
      Divider(h),
    );

const totalRow = (h: H, label: string, amount: number) =>
  HStack(h, { hAlign: "between", vAlign: "center" }).children(
    Text(h, { type: "body", color: "secondary" }).children(label),
    Text(h, { type: "body" }).children(money(amount)),
  );

const orderSummary = (h: H, model: Model) => {
  const subtotal = ORDER_ITEMS.reduce(
    (sum, { id, price }) => sum + price * model.quantities[id],
    0,
  );
  const shipping =
    subtotal > FREE_SHIPPING_THRESHOLD
      ? 0
      : DELIVERY_OPTIONS[model.delivery].price;
  const tax = subtotal * TAX_RATE;
  return Card(h, { padding: 5 }).children(
    Collapsible(h, {
      props: { open: model.isSummaryOpen },
      onEmit: {
        Toggled: ({ open }) => Message.ToggledSummary({ open }),
        Settled: () => undefined,
      },
      trigger: "Order Summary",
      children: VStack(h, { gap: 4, paddingBlockStart: 2 }).children(
        ORDER_ITEMS.map((item) => orderLine(h, model, item)),
        VStack(h, { gap: 3 }).children(
          sectionTitle(h, "Order Total"),
          VStack(h, { gap: 2 }).children(
            totalRow(h, "Subtotal", subtotal),
            totalRow(h, "Shipping", shipping),
            totalRow(h, "Tax", tax),
          ),
          Divider(h),
          HStack(h, { hAlign: "between", vAlign: "center" }).children(
            Text(h, { type: "large", weight: "bold" }).children("Total"),
            Text(h, { type: "large", weight: "bold" }).children(
              money(subtotal + shipping + tax),
            ),
          ),
          Banner(h, {
            status: "info",
            icon: Icon(h, { icon: Truck, size: "sm" }),
            title: `Free shipping on orders over $${String(FREE_SHIPPING_THRESHOLD)}`,
          }),
        ),
      ),
    }),
  );
};

export const PaymentForm = Html.component({
  name: "PaymentForm",
  model: Model,
  message: PaymentFormMessage,
  // Keeps the card details out of the browser's history.
  restore: false,
}).make({
  init: () => ({
    isNarrow: false,
    isSummaryOpen: true,
    removing: null,
    showsErrors: false,
    quantities: { mug: 1, plate: 1, bowl: 1 },
    email: "",
    emailOffers: false,
    firstName: "",
    lastName: "",
    address: "",
    city: "",
    zip: "",
    state: null,
    phone: "",
    saveInfo: false,
    delivery: "standard" as const,
    cardNumber: Redacted.make(""),
    expiryMonth: null,
    expiryYear: null,
    cvc: Redacted.make(""),
    cardName: "",
    billingMatchesShipping: true,
    billingAddress: "",
    billingCity: "",
    billingZip: "",
    billingState: null,
    promoCode: "",
    hasGiftMessage: false,
    giftTo: "",
    giftFrom: "",
    giftMessage: "",
  }),
  update: {
    ChangedViewport: ($, { isNarrow }) => $.evolve({ isNarrow }),
    ToggledSummary: ($, { open }) => $.evolve({ isSummaryOpen: open }),
    ChangedQuantity: ($, { item, quantity }) =>
      $.evolve({
        quantities: (quantities) => ({ ...quantities, [item]: quantity }),
      }),
    RequestedRemoval: ($, { item }) => $.evolve({ removing: () => item }),
    CanceledRemoval: ($) => $.evolve({ removing: () => null }),
    ConfirmedRemoval: ($) =>
      $.evolve({ removing: () => null }).send(
        ToastProvider,
        demoToast("removeItem"),
      ),
    ChangedText: ($, { field, value }) => ({ ...$.model, [field]: value }),
    ChangedSecret: ($, { field, value }) => ({ ...$.model, [field]: value }),
    PickedOption: ($, { field, value }) => ({ ...$.model, [field]: value }),
    PickedDelivery: ($, { value }) => $.evolve({ delivery: () => value }),
    ToggledOption: ($, { field, checked }) => ({
      ...$.model,
      [field]: checked,
    }),
    PressedDemoAction: ($, { action }) =>
      $.send(ToastProvider, demoToast(action)),
    // `Form` focuses the first field with an error.
    SubmittedOrder: ($) =>
      Object.keys(errorsOf($.model)).length > 0
        ? $.evolve({ showsErrors: true })
        : $.send(ToastProvider, demoToast("placeOrder")),
  },
  subscriptions: () => [
    HtmlSubscription.onMediaQuery(NARROW_QUERY, (isNarrow) =>
      Message.ChangedViewport({ isNarrow }),
    ),
  ],
  view: (h, model) => {
    const { isNarrow } = model;
    const form = VStack(h, {
      xstyle: [stackItem({ size: "fill" }), !isNarrow && styles.formColumn],
    })
      .key("form")
      .children(checkoutForm(h, model));
    const summary = VStack(h, {
      xstyle: [stackItem({ size: "fill" }), !isNarrow && styles.summaryColumn],
    })
      .key("summary")
      .children(orderSummary(h, model));
    return Layout(h, {
      height: "fill",
      content: LayoutContent(h, { role: "main", padding: 0 }).children(
        Center(h, { axis: "horizontal" }).children(
          Section(
            h,
            {
              variant: "transparent",
              maxWidth: 1100,
              width: "100%",
              padding: 6,
            },
            VStack(h, { gap: 5 }).children(
              VStack(h, { gap: 6 }).children(
                VStack(h, { gap: 2 }).children(
                  Text(h, { type: "display-1", as: "h1" }).children(
                    "Payment Request",
                  ),
                  Text(h, { type: "body", color: "secondary" }).children(
                    "Review your order and complete your purchase. All transactions are secured with 256-bit SSL encryption.",
                  ),
                ),
                Divider(h),
              ),
              Stack(h, {
                direction: isNarrow ? "vertical" : "horizontal",
                wrap: isNarrow ? "nowrap" : "wrap",
                gap: 8,
                vAlign: "start",
              }).children(isNarrow ? [summary, form] : [form, summary]),
            ),
          ),
        ),
      ),
    });
  },
});
