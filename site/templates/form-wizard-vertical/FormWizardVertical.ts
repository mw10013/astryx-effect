import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Banner } from "astryx-effect/Banner.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import { Center } from "astryx-effect/Center.ts";
import { CheckboxInput } from "astryx-effect/CheckboxInput.ts";
import { CheckboxList } from "astryx-effect/CheckboxList.ts";
import { DateInput } from "astryx-effect/DateInput.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { Field } from "astryx-effect/Field.ts";
import { FileInput } from "astryx-effect/FileInput.ts";
import {
  FormLayout,
  type FormLayoutDefaults,
} from "astryx-effect/FormLayout.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  LayoutHeader,
  LayoutPanel,
} from "astryx-effect/Layout.ts";
import { List } from "astryx-effect/List.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { MultiSelector } from "astryx-effect/MultiSelector.ts";
import { NumberInput } from "astryx-effect/NumberInput.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { makeRadioList } from "astryx-effect/RadioList.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Selector } from "astryx-effect/Selector.ts";
import { StatusDot } from "astryx-effect/StatusDot.ts";
import { Stepper } from "astryx-effect/Stepper.ts";
import { Switch } from "astryx-effect/Switch.ts";
import { Text } from "astryx-effect/Text.ts";
import { TextArea } from "astryx-effect/TextArea.ts";
import { TextInput } from "astryx-effect/TextInput.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as ByteSize from "effect/ByteSize";
import * as DateTime from "effect/DateTime";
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
  BadgeCheck as BadgeCheckSvg,
  BookOpen as BookOpenSvg,
  Calendar as CalendarSvg,
  CircleDollarSign as CircleDollarSignSvg,
  Globe as GlobeSvg,
  Landmark as LandmarkSvg,
  Languages as LanguagesSvg,
  Layers as LayersSvg,
  Tag as TagSvg,
  TriangleAlert as TriangleAlertSvg,
  User as UserSvg,
} from "lucide-static";

const BadgeCheck = svg(BadgeCheckSvg);
const BookOpen = svg(BookOpenSvg);
const Calendar = svg(CalendarSvg);
const CircleDollarSign = svg(CircleDollarSignSvg);
const Globe = svg(GlobeSvg);
const Landmark = svg(LandmarkSvg);
const Languages = svg(LanguagesSvg);
const Layers = svg(LayersSvg);
const Tag = svg(TagSvg);
const TriangleAlert = svg(TriangleAlertSvg);
const User = svg(UserSvg);

const COVER_URL =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20200%20300%22%3E%3Crect%20width%3D%22200%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28100%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "pt", label: "Portuguese" },
  { value: "ja", label: "Japanese" },
];

const CATEGORIES = [
  { value: "mystery", label: "Mystery & Thriller" },
  { value: "literary", label: "Literary Fiction" },
  { value: "scifi", label: "Science Fiction" },
  { value: "romance", label: "Romance" },
  { value: "history", label: "History" },
  { value: "biography", label: "Biography & Memoir" },
  { value: "business", label: "Business" },
  { value: "selfhelp", label: "Self-help" },
];

const TERRITORIES = [
  { value: "us", label: "United States" },
  { value: "ca", label: "Canada" },
  { value: "uk", label: "United Kingdom" },
  { value: "eu", label: "European Union" },
  { value: "au", label: "Australia & New Zealand" },
  { value: "jp", label: "Japan" },
];

const CURRENCIES = [
  { value: "usd", label: "USD — US Dollar" },
  { value: "eur", label: "EUR — Euro" },
  { value: "gbp", label: "GBP — British Pound" },
];

const AGREEMENTS = [
  {
    value: "distribution",
    label: "Distribution Agreement",
    description:
      "Grants non-exclusive rights to distribute in the territories you selected.",
  },
  {
    value: "content",
    label: "Content Policy",
    description:
      "Confirms the recording is yours to publish and meets the content guidelines.",
  },
  {
    value: "tax",
    label: "Tax certification (W-9 / W-8BEN)",
    description: "Required before the first payout can be released.",
  },
];

const CHAPTERS = [
  { title: "Prologue — The Last Train", duration: "11:04" },
  { title: "1. What Margot Knew", duration: "38:22" },
  { title: "2. The Second Letter", duration: "41:15" },
  { title: "3. Aldergate", duration: "35:48" },
  { title: "4. A Very Ordinary Tuesday", duration: "44:03" },
  { title: "Epilogue", duration: "09:37" },
];

const Scope = Schema.Literals(["worldwide", "selected", "exclusive"]);
const ScopeList = makeRadioList({ value: Scope });

const SalesModel = Schema.Literals(["purchase", "subscription", "both"]);
const SalesModelControl = makeSegmentedControl({ value: SalesModel });

const SALES_MODELS = {
  purchase: {
    label: "Purchase",
    description: "Readers buy the book outright at your list price.",
  },
  subscription: {
    label: "Subscription",
    description:
      "Included in the subscription catalog; you earn per minute listened.",
  },
  both: {
    label: "Both",
    description: "Available to buy and included in the subscription catalog.",
  },
} satisfies Record<typeof SalesModel.Type, unknown>;

const MIN_BIO = 40;
const MIN_BLURB = 120;
const MAX_CATEGORIES = 3;
const EARLIEST_RELEASE = DateTime.makeUnsafe("2026-09-01T00:00:00Z");

/** What the user has entered so far, valid or not. */
const Draft = Schema.Struct({
  authorName: Schema.String,
  penName: Schema.String,
  bio: Schema.String,
  authorSite: Schema.String,

  title: Schema.String,
  subtitle: Schema.String,
  edition: Schema.String,
  language: Schema.String,
  series: Schema.String,
  seriesNumber: Schema.NullOr(Schema.Number),
  hasCover: Schema.Boolean,
  // The name of a file picked to replace the cover.
  coverFile: Schema.NullOr(Schema.String),
  blurb: Schema.String,
  categories: Schema.Array(Schema.String),

  scope: Scope,
  territories: Schema.Array(Schema.String),
  releaseDate: Schema.NullOr(Schema.DateTimeUtc),
  price: Schema.NullOr(Schema.Number),
  salesModel: SalesModel,
  isExplicit: Schema.Boolean,
  allowsLending: Schema.Boolean,

  isStripeLinked: Schema.Boolean,
  currency: Schema.String,
  accepted: Schema.Array(Schema.String),

  isConfirmed: Schema.Boolean,
});
type Draft = typeof Draft.Type;

// What the side panel says about a field, beyond the field's own description.
const FIELD_HELP = {
  authorName: [
    "Shown on the book page and in search results.",
    "Use the name readers already know you by.",
  ],
  penName: [
    "Replaces your display name everywhere readers look.",
    "Your legal name stays on the payout account.",
  ],
  bio: [
    "The first sentence shows in search before readers expand it.",
    "Lead with what you write, not where you studied.",
  ],
  title: [
    "Matched against reader searches exactly as typed.",
    "Leave series and volume out — they have their own fields.",
  ],
  subtitle: [
    "Optional, and set in smaller type beneath the title.",
    "Good for a hook, poor for a second title.",
  ],
  edition: [
    "Only needed if an earlier edition is already in the store.",
    "Editions are listed together rather than competing.",
  ],
  series: [
    "Books sharing a name are grouped and recommended in order.",
    "The name has to match earlier books exactly.",
  ],
  seriesNumber: [
    "Sets the reading order within the series.",
    "Readers of an earlier book are offered the next number.",
  ],
  blurb: [
    'Readers see the first two lines before a "more" link.',
    "The hook has to land early.",
  ],
  price: [
    "Set before local tax and store adjustments.",
    "Some territories will show a slightly different number.",
  ],
  isStripeLinked: [
    "Payouts run monthly, about 60 days after the month of sale.",
    "You can come back to this step before you submit.",
  ],
  isConfirmed: [
    "Confirming locks the audio for review.",
    "Metadata stays editable; new audio restarts the queue.",
  ],
} satisfies { readonly [Field in keyof Draft]?: readonly string[] };

const HelpField = Schema.Literals([
  "authorName",
  "penName",
  "bio",
  "title",
  "subtitle",
  "edition",
  "series",
  "seriesNumber",
  "blurb",
  "price",
  "isStripeLinked",
  "isConfirmed",
]);

const Model = Schema.Struct({
  ...Draft.fields,
  step: Schema.Number,
  // The steps whose errors show: those Continue was pressed on or skipped past.
  attempted: Schema.ReadonlySet(Schema.Number),
  // The focused field, when the side panel has something to say about it.
  helpField: Schema.NullOr(HelpField),
  hasRail: Schema.Boolean,
  hasGuidance: Schema.Boolean,
});
type Model = typeof Model.Type;

const Message = UiSchema.TaggedEnum({
  ChangedText: {
    field: Schema.Literals([
      "authorName",
      "penName",
      "bio",
      "authorSite",
      "title",
      "subtitle",
      "edition",
      "series",
      "blurb",
    ]),
    value: Schema.String,
  },
  ChangedNumber: {
    field: Schema.Literals(["seriesNumber", "price"]),
    value: Schema.NullOr(Schema.Number),
  },
  PickedOption: {
    field: Schema.Literals(["language", "currency"]),
    value: Select.SelectValue,
  },
  PickedList: {
    field: Schema.Literals(["categories", "territories", "accepted"]),
    value: Schema.Array(Schema.String),
  },
  Toggled: {
    field: Schema.Literals([
      "isExplicit",
      "allowsLending",
      "isStripeLinked",
      "isConfirmed",
    ]),
    checked: Schema.Boolean,
  },
  PickedScope: { scope: Scope },
  PickedSalesModel: { salesModel: SalesModel },
  PickedReleaseDate: { date: Schema.NullOr(Schema.DateTimeUtc) },
  PickedCover: { name: Schema.String },
  ClearedCoverFile: {},
  RemovedCover: {},
  FocusedField: { field: HelpField },
  LeftField: {},
  SubmittedStep: {},
  PressedStep: { step: Schema.Number },
  PressedDemo: { id: Schema.String, body: Schema.String },
  ChangedRail: { hasRail: Schema.Boolean },
  ChangedGuidance: { hasGuidance: Schema.Boolean },
});
type Message = typeof Message.Type;

type Errors = { readonly [Field in keyof Draft]?: string | undefined };

type DrawFields = (
  h: Html.H<Message>,
  model: Model,
  errors: Errors,
) => View.Content<Message>;

interface Step {
  readonly label: string;
  readonly description: string;
  /** What the side panel says while no field has something of its own. */
  readonly help: readonly string[];
  readonly errors: (draft: Draft) => Errors;
  readonly fields: DrawFields;
}

const labelOf = (
  options: readonly { readonly value: string; readonly label: string }[],
  value: string,
) => options.find((option) => option.value === value)?.label ?? value;

const usd = (price: number) => `$${price.toFixed(2)}`;

const StripeButton = Html.ref("FormWizardVertical.StripeButton", "button");
const CoverColumn = Html.ref("FormWizardVertical.CoverColumn", "div");
const StepHeading = Html.ref("FormWizardVertical.StepHeading", "h1");

const focusStripeButton = HtmlCommand.focus(StripeButton, () => Component.noop);
const focusCoverColumn = HtmlCommand.focus(CoverColumn, () => Component.noop);
const focusStepHeading = HtmlCommand.focus(StepHeading, () => Component.noop);

const COVER_WIDTH = 140;
// The cover is 2:3. The dropzone leaves room for the buttons below it, a 28px
// row and a 12px gap, so both columns end level.
const DROPZONE_HEIGHT = COVER_WIDTH * 1.5 - 28 - 12;

// The form and the footer's buttons share one measure.
const MEASURE = 640;
const PANEL_WIDTH = 300;
// The Layout's `padding: 4`, in pixels.
const LAYOUT_INSET = 16;

const styles = stylex.create({
  form: { height: "100%" },
  // Focused only by the wizard, to put the next Tab in the right place.
  focusTarget: { outlineStyle: "none" },
  // Wraps under the cover before its widest button has to give up its label.
  coverColumn: { flexBasis: 0, minWidth: "min-content" },
  dropzone: { height: DROPZONE_HEIGHT },
  // With the rail and no guidance panel, the form sits right of the page's
  // center; this moves the footer's buttons with it.
  footerLean: { flexShrink: 0, width: PANEL_WIDTH - LAYOUT_INSET },
});

const className = (style: stylex.StyleXStyles) =>
  stylex.props(style).className ?? "";

/** Lets the side panel speak about a field while focus is in it. */
const explained = (
  h: Html.H<Message>,
  field: typeof HelpField.Type,
  control: View.Input<Message>,
) =>
  h.div
    .on("focusin", Message.FocusedField({ field }))
    .on("focusout", Message.LeftField())
    .children(control);

const fieldsLayout = (
  h: Html.H<Message>,
  fields: (layout: FormLayoutDefaults) => View.Children<Message, never>,
) => FormLayout(h, { defaultOptionality: "optional" }, fields);

/** Two fields side by side, stacked once the page is too narrow for a rail. */
const pairLayout = (
  h: Html.H<Message>,
  model: Model,
  fields: (layout: FormLayoutDefaults) => View.Children<Message, never>,
) =>
  FormLayout(
    h,
    {
      direction: model.hasRail ? "horizontal" : "vertical",
      defaultOptionality: "optional",
    },
    fields,
  );

const profileFields: DrawFields = (h, model, errors) =>
  fieldsLayout(h, (formLayout) => [
    explained(
      h,
      "authorName",
      TextInput(h, {
        key: "author-name",
        label: "Display name",
        description: "The name shown on the book page and in search results.",
        isRequired: true,
        formLayout,
        props: {
          value: model.authorName,
          invalid: errors.authorName !== undefined,
        },
        error: errors.authorName,
        onUpdate: ({ value }) =>
          Message.ChangedText({ field: "authorName", value }),
      }),
    ),
    explained(
      h,
      "penName",
      TextInput(h, {
        key: "pen-name",
        label: "Pen name",
        placeholder: "Used instead of your display name on this book",
        formLayout,
        props: { value: model.penName },
        onUpdate: ({ value }) =>
          Message.ChangedText({ field: "penName", value }),
      }),
    ),
    explained(
      h,
      "bio",
      TextArea(h, {
        key: "bio",
        label: "Author bio",
        description:
          "Shown on your author page. Two or three sentences is plenty.",
        isRequired: true,
        rows: 4,
        htmlMaxLength: 600,
        formLayout,
        props: { value: model.bio, invalid: errors.bio !== undefined },
        error: errors.bio,
        onUpdate: ({ value }) => Message.ChangedText({ field: "bio", value }),
      }),
    ),
    TextInput(h, {
      key: "author-site",
      label: "Website",
      placeholder: "example.com",
      formLayout,
      props: { value: model.authorSite },
      onUpdate: ({ value }) =>
        Message.ChangedText({ field: "authorSite", value }),
    }),
  ]);

const coverField = (
  h: Html.H<Message>,
  model: Model,
  errors: Errors,
  formLayout: FormLayoutDefaults,
) =>
  Field(
    h,
    {
      key: "cover",
      label: "Cover image",
      description: "1200 × 1800 px or larger, JPG or PNG, under 5 MB.",
      isRequired: true,
      statusVariant: "detached",
      formLayout,
      props: { invalid: errors.hasCover !== undefined },
      error: errors.hasCover,
    },
    HStack(h, { gap: 4, vAlign: "start", wrap: "wrap" }).children(
      model.hasCover &&
        Card(h, { width: COVER_WIDTH, padding: 0 }).children(
          AspectRatio(
            h,
            { ratio: 2 / 3, fit: "cover" },
            h.img
              .attr("src", COVER_URL)
              .attr(
                "alt",
                `Current cover art for ${model.title.trim() || "this book"}`,
              ),
          ),
        ),
      VStack(h, {
        gap: 3,
        xstyle: [
          stackItem({ size: "fill" }),
          styles.coverColumn,
          styles.focusTarget,
        ],
      })
        .ref(CoverColumn)
        .attr("tabindex", "-1")
        .children(
          FileInput(h, {
            key: "cover-file",
            label: "Cover image",
            isLabelHidden: true,
            mode: "dropzone",
            placeholder: model.hasCover
              ? "Drop a new cover, or click to browse"
              : "Drop a cover here, or click to browse",
            controlXstyle: model.hasCover ? styles.dropzone : undefined,
            props: {
              accept: ["image/png", "image/jpeg"],
              maxSize: ByteSize.mebibytes(5),
              invalid: errors.hasCover !== undefined,
            },
            fileNames: model.coverFile === null ? [] : [model.coverFile],
            onEmit: (event) => {
              const file =
                event._tag === "Picked" ? event.files.at(0) : undefined;
              return file && Message.PickedCover({ name: file.name });
            },
            onClear: Message.ClearedCoverFile(),
          }),
          HStack(h, { gap: 2, wrap: "wrap" }).children(
            Button(h, {
              label: "Crop image",
              size: "sm",
              props: { disabled: !model.hasCover },
              onPress: Message.PressedDemo({
                id: "crop-cover",
                body: "Demo: the cover crop would open here",
              }),
            }),
            Button(h, {
              label: "Preview on device",
              variant: "ghost",
              size: "sm",
              props: { disabled: !model.hasCover },
              onPress: Message.PressedDemo({
                id: "preview-device",
                body: "Demo: the device preview would open here",
              }),
            }),
            model.hasCover &&
              Button(h, {
                label: "Remove cover",
                variant: "ghost",
                size: "sm",
                onPress: Message.RemovedCover(),
              }),
          ),
        ),
    ),
  );

const detailsFields: DrawFields = (h, model, errors) =>
  fieldsLayout(h, (formLayout) => [
    explained(
      h,
      "title",
      TextInput(h, {
        key: "title",
        label: "Book title",
        description:
          "Enter the title exactly as it should appear in the store.",
        isRequired: true,
        formLayout,
        props: { value: model.title, invalid: errors.title !== undefined },
        error: errors.title,
        onUpdate: ({ value }) => Message.ChangedText({ field: "title", value }),
      }),
    ),
    coverField(h, model, errors, formLayout),
    explained(
      h,
      "subtitle",
      TextInput(h, {
        key: "subtitle",
        label: "Subtitle",
        description: "A short line that complements the title.",
        formLayout,
        props: { value: model.subtitle },
        onUpdate: ({ value }) =>
          Message.ChangedText({ field: "subtitle", value }),
      }),
    ),
    pairLayout(h, model, (pair) => [
      explained(
        h,
        "edition",
        TextInput(h, {
          key: "edition",
          label: "Edition",
          placeholder: "Second edition",
          formLayout: pair,
          props: { value: model.edition },
          onUpdate: ({ value }) =>
            Message.ChangedText({ field: "edition", value }),
        }),
      ),
      Selector(h, {
        key: "language",
        label: "Language",
        formLayout: pair,
        props: { items: LANGUAGES, value: model.language },
        onEmit: {
          Picked: ({ value }) =>
            Message.PickedOption({ field: "language", value }),
        },
      }),
    ]),
    pairLayout(h, model, (pair) => [
      explained(
        h,
        "series",
        TextInput(h, {
          key: "series",
          label: "Series",
          description: "We create the series if it does not exist yet.",
          formLayout: pair,
          props: { value: model.series },
          onUpdate: ({ value }) =>
            Message.ChangedText({ field: "series", value }),
        }),
      ),
      explained(
        h,
        "seriesNumber",
        NumberInput(h, {
          key: "series-number",
          label: "Number in series",
          description: "Where this book falls in the reading order.",
          formLayout: pair,
          props: {
            value: model.seriesNumber,
            min: 1,
            max: 99,
            // Left as typed, so the step's own rule can say what is wrong.
            allowOutOfRange: true,
            locale: "en-US",
            format: { maximumFractionDigits: 0 },
            disabled: model.series.trim() === "",
            invalid: errors.seriesNumber !== undefined,
          },
          error: errors.seriesNumber,
          onEmit: {
            Updated: ({ value }) =>
              Message.ChangedNumber({ field: "seriesNumber", value }),
            Committed: () => undefined,
          },
        }),
      ),
    ]),
    explained(
      h,
      "blurb",
      TextArea(h, {
        key: "blurb",
        label: "Description",
        description:
          "The blurb readers see. Lead with the hook, not the genre.",
        isRequired: true,
        rows: 5,
        htmlMaxLength: 2000,
        formLayout,
        props: { value: model.blurb, invalid: errors.blurb !== undefined },
        error: errors.blurb,
        onUpdate: ({ value }) => Message.ChangedText({ field: "blurb", value }),
      }),
    ),
    MultiSelector(h, {
      key: "categories",
      label: "Categories",
      description: `Choose up to ${String(MAX_CATEGORIES)}. The first one decides which charts the book appears in.`,
      isRequired: true,
      options: CATEGORIES,
      hasSearch: true,
      triggerDisplay: "badges",
      formLayout,
      props: {
        value: model.categories,
        invalid: errors.categories !== undefined,
      },
      error: errors.categories,
      onEmit: {
        Picked: ({ value }) =>
          Message.PickedList({
            field: "categories",
            value: [value ?? []].flat(),
          }),
        RequestedInputValue: () => undefined,
      },
    }),
  ]);

const distributionFields: DrawFields = (h, model, errors) =>
  fieldsLayout(h, (formLayout) => [
    ScopeList(
      h,
      {
        key: "scope",
        label: "Where the book is sold",
        formLayout,
        props: { value: model.scope },
        onEmit: {
          Picked: ({ value }) => Message.PickedScope({ scope: value }),
        },
      },
      [
        {
          value: "worldwide",
          label: "Worldwide",
          description: "Available everywhere the store operates.",
        },
        {
          value: "selected",
          label: "Selected territories",
          description:
            "Useful when print or audio rights are already licensed elsewhere.",
        },
        {
          value: "exclusive",
          label: "Exclusive to this store",
          description:
            "Higher revenue share, but the book cannot be sold elsewhere for 12 months.",
        },
      ],
    ),
    model.scope === "selected" &&
      MultiSelector(h, {
        key: "territories",
        label: "Territories",
        options: TERRITORIES,
        triggerDisplay: "badges",
        formLayout,
        props: {
          value: model.territories,
          invalid: errors.territories !== undefined,
        },
        error: errors.territories,
        onEmit: {
          Picked: ({ value }) =>
            Message.PickedList({
              field: "territories",
              value: [value ?? []].flat(),
            }),
          RequestedInputValue: () => undefined,
        },
      }),
    pairLayout(h, model, (pair) => [
      DateInput(h, {
        key: "release-date",
        label: "Release date",
        description: "Review takes up to 5 business days.",
        isRequired: true,
        formLayout: pair,
        props: {
          value: model.releaseDate,
          today: EARLIEST_RELEASE,
          min: EARLIEST_RELEASE,
          invalid: errors.releaseDate !== undefined,
        },
        error: errors.releaseDate,
        onEmit: {
          Picked: ({ date }) => Message.PickedReleaseDate({ date }),
        },
      }),
      explained(
        h,
        "price",
        NumberInput(h, {
          key: "price",
          label: "List price",
          description: "Before local tax and store adjustments.",
          formLayout: pair,
          props: {
            value: model.price,
            min: 0.99,
            max: 99,
            allowOutOfRange: true,
            locale: "en-US",
            format: { style: "currency", currency: "USD" },
            invalid: errors.price !== undefined,
          },
          error: errors.price,
          onEmit: {
            Updated: ({ value }) =>
              Message.ChangedNumber({ field: "price", value }),
            Committed: () => undefined,
          },
        }),
      ),
    ]),
    Field(
      h,
      {
        key: "sales-model",
        label: "Sales model",
        description: SALES_MODELS[model.salesModel].description,
        formLayout,
      },
      SalesModelControl(
        h,
        {
          label: "Sales model",
          layout: "fill",
          props: { value: model.salesModel },
          onEmit: {
            Picked: ({ value }) =>
              Message.PickedSalesModel({ salesModel: value }),
          },
        },
        SalesModel.literals.map((value) => ({
          value,
          label: SALES_MODELS[value].label,
        })),
      ),
    ),
    Divider(h),
    Switch(h, {
      key: "explicit",
      label: "Contains explicit content",
      description:
        "Adds an advisory label and excludes the book from all-ages recommendations.",
      labelPosition: "start",
      labelSpacing: "spread",
      formLayout,
      props: { checked: model.isExplicit },
      onToggle: ({ checked }) =>
        Message.Toggled({ field: "isExplicit", checked }),
    }),
    Switch(h, {
      key: "lending",
      label: "Allow library lending",
      description:
        "Libraries can license the audiobook for time-limited loans.",
      labelPosition: "start",
      labelSpacing: "spread",
      formLayout,
      props: { checked: model.allowsLending },
      onToggle: ({ checked }) =>
        Message.Toggled({ field: "allowsLending", checked }),
    }),
  ]);

const payoutFields: DrawFields = (h, model, errors) =>
  fieldsLayout(h, (formLayout) => [
    Field(
      h,
      {
        key: "stripe",
        label: "Stripe account",
        isLabelHidden: true,
        statusVariant: "detached",
        formLayout,
        props: { invalid: errors.isStripeLinked !== undefined },
        error: errors.isStripeLinked,
      },
      // Inside the field, whose own group takes the focus events.
      explained(
        h,
        "isStripeLinked",
        Card(h, { padding: 4 }).children(
          HStack(h, { gap: 3, vAlign: "center", wrap: "wrap" }).children(
            VStack(h, {
              gap: 1,
              xstyle: stackItem({ size: "fill" }),
            }).children(
              HStack(h, { gap: 2, vAlign: "center" }).children(
                Text(h, { type: "label" }).children("Stripe account"),
                StatusDot(h, {
                  variant: model.isStripeLinked ? "success" : "warning",
                  label: model.isStripeLinked ? "Linked" : "Not linked",
                }),
              ),
              Text(h, { type: "supporting" }).children(
                model.isStripeLinked
                  ? "Payouts go to Imogen Hale · **** 4417, on the 15th of each month."
                  : "Royalties are held until an account is linked. Linking takes about two minutes.",
              ),
            ),
            Button(h, {
              label: model.isStripeLinked ? "Manage" : "Connect Stripe",
              variant: model.isStripeLinked ? "secondary" : "primary",
              element: h.button
                .ref(StripeButton)
                .attr("type", "button")
                .on(
                  "click",
                  Message.Toggled({
                    field: "isStripeLinked",
                    checked: !model.isStripeLinked,
                  }),
                ),
            }),
          ),
        ),
      ),
    ),
    Selector(h, {
      key: "currency",
      label: "Payout currency",
      description: "Conversion happens at the rate on the payout date.",
      formLayout,
      props: { items: CURRENCIES, value: model.currency },
      onEmit: {
        Picked: ({ value }) =>
          Message.PickedOption({ field: "currency", value }),
      },
    }),
    Divider(h),
    CheckboxList(
      h,
      {
        key: "agreements",
        label: "Agreements",
        description: "All three are required before a book can be submitted.",
        formLayout,
        props: {
          value: model.accepted,
          invalid: errors.accepted !== undefined,
        },
        error: errors.accepted,
        onEmit: {
          Updated: ({ value }) =>
            Message.PickedList({ field: "accepted", value }),
        },
      },
      AGREEMENTS.map(({ value, label, description }) => ({
        value,
        label,
        // An element wraps on a narrow screen; a string stays on one line.
        description: h.span.children(description),
      })),
    ),
  ]);

const availabilityOf = ({ scope, territories }: Draft) => {
  switch (scope) {
    case "worldwide": {
      return "Worldwide";
    }
    case "exclusive": {
      return "Exclusive, 12 months";
    }
    case "selected": {
      return `${String(territories.length)} territories`;
    }
  }
};

const summaryOf = (
  draft: Draft,
): readonly {
  readonly label: string;
  readonly icon: Glyph;
  readonly value: string;
}[] => [
  { label: "Title", icon: BookOpen, value: draft.title.trim() },
  {
    label: "Author",
    icon: User,
    value: draft.penName.trim() || draft.authorName.trim(),
  },
  {
    label: "Series",
    icon: Layers,
    value:
      draft.series.trim() === ""
        ? "Standalone"
        : `${draft.series.trim()}, book ${String(draft.seriesNumber ?? "—")}`,
  },
  {
    label: "Language",
    icon: Languages,
    value: labelOf(LANGUAGES, draft.language),
  },
  {
    label: "Categories",
    icon: Tag,
    value: draft.categories
      .map((category) => labelOf(CATEGORIES, category))
      .join(", "),
  },
  { label: "Availability", icon: Globe, value: availabilityOf(draft) },
  {
    label: "Release date",
    icon: Calendar,
    value:
      draft.releaseDate === null
        ? ""
        : DateTime.formatIsoDateUtc(draft.releaseDate),
  },
  {
    label: "List price",
    icon: CircleDollarSign,
    value: draft.price === null ? "" : `${usd(draft.price)} ${draft.currency}`,
  },
  {
    label: "Advisory",
    icon: TriangleAlert,
    value: draft.isExplicit ? "Explicit content" : "None",
  },
  {
    label: "Library lending",
    icon: Landmark,
    value: draft.allowsLending ? "Allowed" : "Not allowed",
  },
];

const finalizeFields: DrawFields = (h, model, errors) =>
  VStack(h, { gap: 5 }).children(
    Banner(h, {
      status: "info",
      title: "Review takes up to 5 business days",
      description:
        "You can keep editing metadata while the book is in review. Replacing the audio restarts it.",
      icon: Icon(h, { icon: BadgeCheck, size: "sm" }),
    }),
    VStack(h, { gap: 3 }).children(
      HStack(h, { gap: 3, vAlign: "center", hAlign: "between" }).children(
        Text(h, { type: "label" }).children("Audio processing"),
        Text(h, { type: "supporting" }).children(
          `${String(CHAPTERS.length)} chapters · 3 h 20 m`,
        ),
      ),
      ProgressBar(h, {
        label: "Audio processing",
        isLabelHidden: true,
        hasValueLabel: true,
        variant: "success",
        props: { value: 100 },
      }),
      Divider(h),
      VStack(h, { gap: 2 }).children(
        CHAPTERS.map(({ title, duration }) =>
          HStack(h, { gap: 3, vAlign: "center", hAlign: "between" }).children(
            Text(h).children(title),
            Text(h, { type: "supporting" }).children(duration),
          ),
        ),
      ),
    ),
    Divider(h),
    MetadataList(
      h,
      { columns: "multi" },
      summaryOf(model).map(({ label, icon, value }) => ({
        label,
        icon: Icon(h, { icon, size: "sm" }),
        children: value || "—",
      })),
    ),
    Divider(h),
    explained(
      h,
      "isConfirmed",
      CheckboxInput(h, {
        key: "confirm",
        label:
          "This is the final audio. I understand replacing it restarts review.",
        props: {
          checked: model.isConfirmed,
          invalid: errors.isConfirmed !== undefined,
        },
        error: errors.isConfirmed,
        onEmit: {
          Toggled: ({ checked }) =>
            Message.Toggled({ field: "isConfirmed", checked }),
        },
      }),
    ),
  );

const blurbError = (blurb: string) => {
  const missing = MIN_BLURB - blurb.trim().length;
  return missing > 0
    ? `Descriptions need at least ${String(MIN_BLURB)} characters. ${String(missing)} to go.`
    : undefined;
};

const categoriesError = ({ length }: readonly string[]) => {
  if (length === 0) return "Pick at least one category.";
  return length > MAX_CATEGORIES
    ? `Pick at most ${String(MAX_CATEGORIES)} categories.`
    : undefined;
};

const acceptedError = (accepted: readonly string[]) => {
  const missing = AGREEMENTS.filter(({ value }) => !accepted.includes(value));
  return missing.length > 0
    ? `Accept the ${missing.map(({ label }) => label).join(", ")} to continue.`
    : undefined;
};

const STEPS: readonly [Step, ...Step[]] = [
  {
    label: "Author profile",
    description: "Create the profile readers see on your books.",
    help: [
      "Shared across every book you publish.",
      "Edits here reach titles already on sale.",
      "Readers see this before they see the book.",
    ],
    errors: ({ authorName, bio }) => ({
      authorName:
        authorName.trim() === ""
          ? "Enter the name readers should see."
          : undefined,
      bio:
        bio.trim().length < MIN_BIO
          ? `Write at least a sentence or two — ${String(MIN_BIO)} characters minimum.`
          : undefined,
    }),
    fields: profileFields,
  },
  {
    label: "Book details",
    description: "Add the metadata that helps readers discover the book.",
    help: [
      "Everything here feeds search and the store page.",
      "The cover and title are judged first.",
      "All of it stays editable after publishing.",
    ],
    errors: (draft) => ({
      title:
        draft.title.trim() === ""
          ? "Enter the title as it should appear in the store."
          : undefined,
      hasCover: draft.hasCover
        ? undefined
        : "A book cannot go on sale without cover art.",
      seriesNumber:
        draft.series.trim() !== "" && (draft.seriesNumber ?? 0) < 1
          ? "Books in a series are numbered from 1."
          : undefined,
      blurb: blurbError(draft.blurb),
      categories: categoriesError(draft.categories),
    }),
    fields: detailsFields,
  },
  {
    label: "Distribution",
    description: "Choose where, when, and at what price the book goes on sale.",
    help: [
      "Territory and price take effect at release.",
      "Moving a date earlier needs a fresh review.",
      "Pre-orders open once the book clears review.",
    ],
    errors: ({ scope, territories, releaseDate, price }) => ({
      territories:
        scope === "selected" && territories.length === 0
          ? "Choose at least one territory."
          : undefined,
      releaseDate: releaseDate === null ? "Pick a release date." : undefined,
      price:
        price === null || price < 0.99 || price > 99
          ? "List price must be between $0.99 and $99.00."
          : undefined,
    }),
    fields: distributionFields,
  },
  {
    label: "Payouts and agreements",
    description: "Link a payout account and accept the publishing terms.",
    help: [
      "Royalties accrue from the release date.",
      "They pay out only once an account is linked.",
      "Linking late delays the money, never loses it.",
    ],
    errors: ({ isStripeLinked, accepted }) => ({
      isStripeLinked: isStripeLinked
        ? undefined
        : "Link a Stripe account to receive payouts.",
      accepted: acceptedError(accepted),
    }),
    fields: payoutFields,
  },
  {
    label: "Finalize and submit",
    description: "Confirm the audio is ready and send the book for review.",
    help: [
      "Nothing is final until you submit.",
      "Metadata stays editable during review.",
      "Replacing the audio restarts the queue.",
    ],
    errors: ({ isConfirmed }) => ({
      isConfirmed: isConfirmed
        ? undefined
        : "Confirm the audio is final before submitting.",
    }),
    fields: finalizeFields,
  },
];

const isBroken = (step: Step, draft: Draft) =>
  Object.values(step.errors(draft)).some((error) => error !== undefined);

const shownErrors = (model: Model, step: Step, index: number) =>
  model.attempted.has(index) ? step.errors(model) : {};

const enterStep = (step: number) => ({ step, helpField: () => null });

const attempt = (...steps: readonly number[]) => ({
  attempted: (attempted: Model["attempted"]) =>
    new Set([...attempted, ...steps]),
});

const progress = (
  h: Html.H<Message>,
  model: Model,
  orientation: "vertical" | "horizontal",
) =>
  Stepper(
    h,
    {
      key: orientation,
      label: "Publishing progress",
      activeStep: model.step,
      orientation,
      onStepPress: (step) => Message.PressedStep({ step }),
    },
    STEPS.map((step, index) => {
      const hasError = model.attempted.has(index) && isBroken(step, model);
      return {
        label: step.label,
        // Only the rail has room for descriptions.
        description: orientation === "vertical" ? step.description : undefined,
        status: hasError ? "error" : undefined,
        indicator: hasError
          ? Icon(h, { icon: TriangleAlert, size: "sm" })
          : "number",
      };
    }),
  );

const guidance = (h: Html.H<Message>, tips: readonly string[]) =>
  VStack(h, { gap: 3 }).children(
    // Small, but a level 2: the panel sits beside the step, not under it.
    Heading(h, { level: 5, accessibilityLevel: 2 }).children("Helpful tips"),
    List(
      h,
      { listStyle: "disc", density: "compact" },
      tips.map((tip) => ({
        // An element wraps; a string stays on one line.
        label: Text(h, { color: "secondary" }).children(tip),
      })),
    ),
  );

export const FormWizardVertical = Html.component({
  name: "FormWizardVertical",
  model: Model,
  message: Message,
}).make({
  // Opens on the second step, where the rail shows a finished step, the
  // current one and those ahead.
  init: () => ({
    authorName: "Imogen Hale",
    penName: "",
    bio: "Imogen Hale writes quiet thrillers about people who notice too much. She lives in Bristol with a badly behaved lurcher.",
    authorSite: "imogenhale.co.uk",
    title: "Words She Never Said",
    subtitle: "",
    edition: "",
    language: "en",
    series: "The Aldergate Files",
    seriesNumber: 2,
    hasCover: true,
    coverFile: null,
    blurb:
      "When a retired stenographer starts receiving transcripts of conversations she never had, the only person who believes her is the detective who put her husband away.",
    categories: ["mystery", "literary"],
    scope: "worldwide" as const,
    territories: ["us", "uk", "eu"],
    releaseDate: DateTime.makeUnsafe("2026-10-06T00:00:00Z"),
    price: 18.99,
    salesModel: "both" as const,
    isExplicit: false,
    allowsLending: true,
    isStripeLinked: false,
    currency: "usd",
    accepted: [],
    isConfirmed: false,
    step: 1,
    attempted: new Set([0]),
    helpField: null,
    hasRail: true,
    hasGuidance: true,
  }),
  update: {
    ChangedText: ($, { field, value }) => ({ ...$.model, [field]: value }),
    ChangedNumber: ($, { field, value }) => ({ ...$.model, [field]: value }),
    PickedOption: ($, { field, value }) =>
      typeof value === "string" ? { ...$.model, [field]: value } : $.model,
    PickedList: ($, { field, value }) => ({ ...$.model, [field]: value }),
    Toggled: ($, { field, checked }) => ({ ...$.model, [field]: checked }),
    PickedScope: ($, { scope }) => $.evolve({ scope }),
    PickedSalesModel: ($, { salesModel }) => $.evolve({ salesModel }),
    PickedReleaseDate: ($, { date }) => $.evolve({ releaseDate: () => date }),
    PickedCover: ($, { name }) =>
      $.evolve({ hasCover: true, coverFile: () => name }),
    ClearedCoverFile: ($) => $.evolve({ coverFile: () => null }),
    // The pressed button goes with the cover, and the focus in it.
    RemovedCover: ($) =>
      $.evolve({ hasCover: false, coverFile: () => null }).run(
        focusCoverColumn,
      ),
    FocusedField: ($, { field }) => $.evolve({ helpField: () => field }),
    LeftField: ($) => $.evolve({ helpField: () => null }),
    SubmittedStep: ($) => {
      const { step } = $.model;
      const current = STEPS[step] ?? STEPS[0];
      if (isBroken(current, $.model)) {
        const blocked = $.evolve(attempt(step));
        // The form focuses the first control marked invalid. A button can't be
        // marked, so this covers the account being the only thing missing.
        return current.errors($.model).isStripeLinked === undefined
          ? blocked
          : blocked.run(focusStripeButton);
      }
      if (step < STEPS.length - 1)
        return $.evolve({ ...attempt(step), ...enterStep(step + 1) }).run(
          focusStepHeading,
        );
      // The rail lets a step be skipped, so an earlier one can still be broken.
      const firstBroken = STEPS.findIndex((other) => isBroken(other, $.model));
      return firstBroken === -1
        ? $.evolve(attempt(step)).send(
            ToastProvider,
            showToast({
              body: "Demo: your audiobook would be submitted for review here",
              uniqueID: "submit-review",
            }),
          )
        : $.evolve({
            ...attempt(step, firstBroken),
            ...enterStep(firstBroken),
          }).run(focusStepHeading);
    },
    PressedStep: ($, { step }) =>
      $.evolve({
        ...(step > $.model.step ? attempt($.model.step) : {}),
        ...enterStep(step),
      }).run(focusStepHeading),
    PressedDemo: ($, { id, body }) =>
      $.send(ToastProvider, showToast({ body, uniqueID: id })),
    ChangedRail: ($, { hasRail }) => $.evolve({ hasRail }),
    ChangedGuidance: ($, { hasGuidance }) => $.evolve({ hasGuidance }),
  },
  // The widths are the columns added up: one panel and the form, then both.
  subscriptions: () => [
    HtmlSubscription.onMediaQuery("(min-width: 1000px)", (hasRail) =>
      Message.ChangedRail({ hasRail }),
    ),
    HtmlSubscription.onMediaQuery("(min-width: 1320px)", (hasGuidance) =>
      Message.ChangedGuidance({ hasGuidance }),
    ),
  ],
  view: (h, model) => {
    const { step: index, hasRail, hasGuidance, helpField } = model;
    const step = STEPS[index] ?? STEPS[0];
    return Form.Form(h, {
      onEmit: () => Message.SubmittedStep(),
      view: (form) =>
        form.root(h.form.class(className(styles.form))).children(
          Layout(h, {
            height: "fill",
            padding: 4,
            header: LayoutHeader(
              h,
              { hasDivider: true },
              VStack(h, { gap: 4 }).children(
                HStack(h, { gap: 3, vAlign: "center", wrap: "wrap" }).children(
                  Text(h, {
                    type: "label",
                    xstyle: stackItem({ size: "fill" }),
                  }).children("Publish audiobook"),
                  Button(h, {
                    label: "Cancel",
                    variant: "ghost",
                    onPress: Message.PressedDemo({
                      id: "cancel-audiobook",
                      body: "Demo: leaving the audiobook flow would return you to the app here",
                    }),
                  }),
                  Button(h, {
                    label: "Save & exit",
                    onPress: Message.PressedDemo({
                      id: "save-exit",
                      body: "Demo: the draft would be saved here",
                    }),
                  }),
                ),
                !hasRail && progress(h, model, "horizontal"),
              ),
            ),
            start:
              hasRail &&
              LayoutPanel(h, { width: PANEL_WIDTH }).children(
                progress(h, model, "vertical"),
              ),
            end:
              hasGuidance &&
              LayoutPanel(h, {
                width: PANEL_WIDTH,
                role: "complementary",
                label: "Field guidance",
              }).children(
                guidance(
                  h,
                  helpField === null ? step.help : FIELD_HELP[helpField],
                ),
              ),
            content: LayoutContent(h, { role: "main" }).children(
              Center(h, { axis: "horizontal" }).children(
                VStack(h, {
                  gap: 6,
                  width: "100%",
                  maxWidth: MEASURE,
                }).children(
                  VStack(h, { gap: 1 }).children(
                    Heading(h, { level: 1, xstyle: styles.focusTarget })
                      .ref(StepHeading)
                      .attr("tabindex", "-1")
                      .children(step.label),
                    Text(h, { color: "secondary" }).children(step.description),
                    Text(h, { type: "supporting" }).children(
                      "Fields marked required must be filled before you can continue.",
                    ),
                  ),
                  step.fields(h, model, shownErrors(model, step, index)),
                ),
              ),
            ),
            footer: LayoutFooter(
              h,
              { hasDivider: true },
              HStack(h).children(
                hasRail &&
                  !hasGuidance &&
                  h.div.class(className(styles.footerLean)),
                Center(h, {
                  axis: "horizontal",
                  xstyle: stackItem({ size: "fill" }),
                }).children(
                  HStack(h, {
                    hAlign: "between",
                    width: "100%",
                    maxWidth: MEASURE,
                  }).children(
                    Button(h, {
                      label: "Back",
                      props: { disabled: index === 0 },
                      onPress: Message.PressedStep({ step: index - 1 }),
                    }),
                    Button(h, {
                      label:
                        index === STEPS.length - 1
                          ? "Submit for review"
                          : "Continue",
                      variant: "primary",
                      props: { type: "submit" },
                    }),
                  ),
                ),
              ),
            ),
          }),
        ),
    });
  },
});
