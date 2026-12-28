import { stackItem } from "@astryxdesign/core/Stack/stackItem.stylex";
import {
  radiusVars,
  spacingVars,
} from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { AspectRatio } from "astryx-effect/AspectRatio.ts";
import { Avatar } from "astryx-effect/Avatar.ts";
import { Badge } from "astryx-effect/Badge.ts";
import { Button } from "astryx-effect/Button.ts";
import { Card } from "astryx-effect/Card.ts";
import {
  CollapsibleGroup,
  CollapsibleGroupItem,
} from "astryx-effect/CollapsibleGroup.ts";
import { Divider } from "astryx-effect/Divider.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Grid } from "astryx-effect/Grid.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { Link } from "astryx-effect/Link.ts";
import { ProgressBar } from "astryx-effect/ProgressBar.ts";
import { makeRadioList } from "astryx-effect/RadioList.ts";
import { Section } from "astryx-effect/Section.ts";
import { makeSegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Slider } from "astryx-effect/Slider.ts";
import { Text } from "astryx-effect/Text.ts";
import { showToast, ToastProvider } from "astryx-effect/Toast.ts";
import { VisuallyHidden } from "astryx-effect/VisuallyHidden.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as DateTime from "effect/DateTime";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import type * as View from "effect/ui/View";
import {
  ArrowRight as ArrowRightSvg,
  BookOpen as BookOpenSvg,
  Check as CheckSvg,
  Clock as ClockSvg,
  Globe as GlobeSvg,
  Play as PlaySvg,
  Star as StarSvg,
  Users as UsersSvg,
  Zap as ZapSvg,
} from "lucide-static";

const ArrowRight = svg(ArrowRightSvg);
const BookOpen = svg(BookOpenSvg);
const Check = svg(CheckSvg);
const Clock = svg(ClockSvg);
const Globe = svg(GlobeSvg);
const Play = svg(PlaySvg);
const Star = svg(StarSvg);
const StarSolid = svg(StarSvg.replace('fill="none"', 'fill="currentColor"'));
const Users = svg(UsersSvg);
const Zap = svg(ZapSvg);

const PLACEHOLDER_IMAGE =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20400%20300%22%20preserveAspectRatio%3D%22xMidYMid%20slice%22%3E%3Crect%20width%3D%22400%22%20height%3D%22300%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.12%22%2F%3E%3Cg%20transform%3D%22translate%28200%20150%29%22%20fill%3D%22none%22%20stroke%3D%22%23808080%22%20stroke-opacity%3D%220.55%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Crect%20x%3D%22-44%22%20y%3D%22-44%22%20width%3D%2288%22%20height%3D%2288%22%20rx%3D%2216%22%2F%3E%3Ccircle%20cx%3D%2218%22%20cy%3D%22-18%22%20r%3D%222.5%22%20fill%3D%22%23808080%22%20fill-opacity%3D%220.55%22%20stroke%3D%22none%22%2F%3E%3Cpath%20d%3D%22M-34%2030%20L-8%200%20L10%2018%20L20%208%20L34%2024%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E";

const COURSE = {
  title: "Applied AI: Build with Language Models",
  level: "Intermediate",
  language: "English",
  rating: 4.8,
  ratingCount: 1284,
  learnerCount: "12,840",
  lessonCount: 13,
  runtime: "4h 07m",
  price: 89,
  compareAt: 129,
  about:
    "Most courses show you what a model can do. This one makes you build the three features every product team is asked for — retrieval that answers the right question, output you can hand to other code, and an evaluation harness that catches regressions before your users do. Every module ends in something that runs; the reviewed project is a working extraction pipeline you can adapt.",
  skills: [
    "Retrieval-augmented generation",
    "Structured output",
    "Evaluation harnesses",
    "Prompt design",
    "Vector search",
  ],
};

const MODULES = [
  {
    id: "foundations",
    title: "Foundations and tooling",
    meta: "3 lessons · 48 min",
    lessons: [
      {
        title: "What a language model can and cannot promise",
        duration: "12 min",
      },
      {
        title: "The working setup: SDK, keys, and a scratchpad",
        duration: "18 min",
      },
      { title: "Tokens, temperature, and the cost dial", duration: "18 min" },
    ],
  },
  {
    id: "retrieval",
    title: "Retrieval that answers the question",
    meta: "4 lessons · 76 min",
    lessons: [
      {
        title: "Chunking strategies that survive real documents",
        duration: "21 min",
      },
      { title: "Vector search from first principles", duration: "19 min" },
      { title: "Rerankers and the relevance ceiling", duration: "18 min" },
      {
        title: "When the model should say it found nothing",
        duration: "18 min",
      },
    ],
  },
  {
    id: "output",
    title: "Structured output you can hand to code",
    meta: "3 lessons · 64 min",
    lessons: [
      { title: "Schemas as contracts, not suggestions", duration: "22 min" },
      { title: "Validation, repair, and retry loops", duration: "21 min" },
      { title: "Streaming partial results into a UI", duration: "21 min" },
    ],
  },
  {
    id: "evaluation",
    title: "The evaluation harness",
    meta: "3 lessons · 59 min",
    lessons: [
      { title: "Golden sets and where they come from", duration: "20 min" },
      { title: "Scoring retrieval and generation apart", duration: "19 min" },
      {
        title: "Regression gates in continuous integration",
        duration: "20 min",
      },
    ],
  },
];

const INCLUDES = [
  "Lifetime access to 13 lessons and all future revisions",
  "The reviewed project: a working extraction pipeline",
  "A graded certificate of completion",
  "Offline downloads for every lesson",
];

const INSTRUCTOR = {
  name: "Gabriela Fernández",
  role: "Applied AI engineer, formerly search infrastructure",
  learners: "12,840",
  courses: "4",
  rating: "4.9",
  bio: "Gabriela spent nine years building retrieval systems at scale before language models landed on her desk. She has shipped the exact pipeline this course teaches — twice, in production, with the scars to prove which parts matter.",
};

const ASPECTS = [
  { label: "Content depth", score: 4.9 },
  { label: "Practical exercises", score: 4.8 },
  { label: "Instructor clarity", score: 4.9 },
  { label: "Pacing", score: 4.6 },
  { label: "Materials and project", score: 4.7 },
  { label: "Community support", score: 4.5 },
];

const REVIEWS = [
  {
    name: "Drew Young",
    date: "Reviewed 2 weeks ago",
    rating: 5,
    body: "The evaluation module alone is worth the price. I walked in with a half-working RAG demo and walked out with a harness that caught two regressions in our first sprint after launch.",
    helpful: 41,
  },
  {
    name: "Jihoo Song",
    date: "Reviewed a month ago",
    rating: 5,
    body: "Gabriela explains rerankers better than the papers do. The chunking lesson changed how our team splits documentation, and the project review was concrete, not rubber-stamp.",
    helpful: 28,
  },
  {
    name: "Ana Thomas",
    date: "Reviewed 2 months ago",
    rating: 4,
    body: "Dense but fair. I wanted more on fine-tuning and got none — the course is honest about scoping to what ships. The structured-output lessons replaced three fragile regex pipelines of mine.",
    helpful: 19,
  },
  {
    name: "Pablo Morales",
    date: "Reviewed 3 months ago",
    rating: 5,
    body: "I have taken four applied-AI courses this year and finished one. This is the one. Every module ends in something that runs, exactly as promised, and the finish-date picker kept me honest about pacing.",
    helpful: 33,
  },
];

const FAQS = [
  {
    q: "Do I need production access to a language model?",
    a: "No. Every exercise runs on a free-tier API key, and the project review accepts either the free tier or a local model. The course states where results differ between them.",
  },
  {
    q: "How long do I have access?",
    a: "Access is lifetime, including every future revision of the lessons. When the tooling shifts — and it will — the affected lessons are re-recorded rather than patched with errata.",
  },
  {
    q: "What if the course is not right for me?",
    a: "Every purchase carries a 30-day money-back guarantee, no questions and no forms beyond one click. Certificates already issued are yours to keep.",
  },
  {
    q: "Is there a certificate?",
    a: "Yes — a graded certificate issued when the reviewed project passes. It lists the pipeline you built, not just attendance.",
  },
];

const CohortId = Schema.Literals(["march", "april"]);

const CohortList = makeRadioList({ value: CohortId });

const COHORTS = [
  {
    value: "march",
    label: "Cohort of March 10",
    description: "Live reviews · 14 seats left",
  },
  {
    value: "april",
    label: "Cohort of April 7",
    description: "Live reviews · 6 seats left",
  },
] as const;

const StartMode = Schema.Literals(["self-paced", "cohort"]);

const StartModeControl = makeSegmentedControl({ value: StartMode });

const START_MODES = [
  { value: "self-paced", label: "Self-paced" },
  { value: "cohort", label: "Cohort" },
] as const;

const FIXED_SELF_PACED_START = DateTime.makeUnsafe("2026-03-02");
const TOTAL_HOURS = 42;
const PACE_MIN = 2;
const PACE_MAX = 12;

const formatPrice = (n: number) => `$${n.toFixed(0)}`;
const formatCount = (n: number) => n.toLocaleString("en-US");
const formatPace = (hours: number) => `${String(hours)} h/week`;

const finishFrom = (pace: number) => {
  const weeks = Math.ceil(TOTAL_HOURS / pace);
  const finish = DateTime.formatUtc(
    DateTime.add(FIXED_SELF_PACED_START, { weeks }),
    {
      locale: "en-US",
      month: "short",
      day: "numeric",
    },
  );
  return `${String(weeks)} weeks · finish around ${finish}`;
};

const styles = stylex.create({
  fillViewport: { minHeight: "100dvh" },
  // Astryx's `rtlStyles.mirror`, which its package does not export alone.
  mirror: { transform: { default: null, ':is([dir="rtl"] *)': "scaleX(-1)" } },
  stickyRail: {
    position: "sticky",
    top: spacingVars["--spacing-8"],
    alignSelf: "start",
  },
  poster: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    borderRadius: radiusVars["--radius-container"],
  },
});

const DemoAction = Schema.Literals([
  "enroll",
  "lesson-one",
  "profile",
  "follow",
]);
type DemoAction = typeof DemoAction.Type;

const DEMO_TOASTS: Record<DemoAction, string> = {
  enroll: "Demo: enrollment would start here",
  "lesson-one": "Demo: lesson one would play here",
  profile: "Demo: the instructor profile would open here",
  follow: "Demo: you would follow the instructor here",
};

const CourseDetailMessage = UiSchema.TaggedEnum({
  ToggledModules: { open: Schema.Array(Schema.String) },
  ToggledQuestions: { open: Schema.Array(Schema.String) },
  PickedStartMode: { value: StartMode },
  MovedPace: { pace: Schema.Number },
  PickedCohort: { value: CohortId },
  PressedDemoAction: { action: DemoAction },
  PressedHelpful: { reviewer: Schema.String },
});
const Message = CourseDetailMessage;
type Message = typeof Message.Type;

const Model = Schema.Struct({
  openModules: Schema.Array(Schema.String),
  openQuestions: Schema.Array(Schema.String),
  startMode: StartMode,
  pace: Schema.Number,
  cohort: CohortId,
});
type Model = typeof Model.Type;

const secondary = (h: Html.H<Message>, text: string) =>
  Text(h, { type: "body", color: "secondary" }).children(text);

const supporting = (h: Html.H<Message>, text: string) =>
  Text(h, { type: "supporting", color: "secondary" }).children(text);

const fact = (h: Html.H<Message>, icon: Glyph, text: string) =>
  HStack(h, { gap: 1, vAlign: "center" }).children(
    Icon(h, { icon, size: "sm" }),
    secondary(h, text),
  );

const starRating = (h: Html.H<Message>, rating: number, count?: number) =>
  HStack(h, { gap: 1, vAlign: "center" }).children(
    Array.from({ length: 5 }, (_, index) =>
      Icon(h, {
        icon: index < Math.round(rating) ? StarSolid : Star,
        size: "sm",
      }),
    ),
    count === undefined
      ? VisuallyHidden(h).children(`Rated ${String(rating)} out of 5`)
      : secondary(h, `${String(rating)} (${formatCount(count)})`),
  );

const section = (
  h: Html.H<Message>,
  title: string,
  action: View.Input<Message>,
  ...children: View.Input<Message>[]
) =>
  Section(
    h,
    { padding: 6 },
    VStack(h, { gap: 4 }).children(
      HStack(h, {
        gap: 2,
        vAlign: "center",
        hAlign: "between",
        wrap: "wrap",
      }).children(Heading(h, { level: 2 }).children(title), action),
      ...children,
    ),
  );

const courseHead = (h: Html.H<Message>) =>
  VStack(h, { gap: 4 }).children(
    VStack(h, { gap: 2 }).children(
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Badge(h, { variant: "warning", label: "Bestseller" }),
        Badge(h, { label: COURSE.level }),
      ),
      Heading(h, { level: 1, maxLines: 3 }).children(COURSE.title),
      HStack(h, { gap: 2, vAlign: "center" }).children(
        starRating(h, COURSE.rating, COURSE.ratingCount),
        secondary(h, `· ${COURSE.learnerCount} learners`),
      ),
    ),
    AspectRatio(
      h,
      { ratio: 16 / 9 },
      h.img
        .attr("src", PLACEHOLDER_IMAGE)
        .attr(
          "alt",
          "Course preview: a laptop showing the extraction pipeline built in the project",
        )
        .class(stylex.props(styles.poster).className ?? ""),
    ),
    HStack(h, { gap: 5, vAlign: "center", wrap: "wrap" }).children(
      fact(h, Clock, COURSE.runtime),
      fact(h, BookOpen, `${String(COURSE.lessonCount)} lessons`),
      fact(h, Globe, COURSE.language),
      fact(h, Zap, "Self-paced or cohort"),
    ),
  );

const about = (h: Html.H<Message>) =>
  section(
    h,
    "About this course",
    null,
    Text(h, { type: "body" }).children(COURSE.about),
    VStack(h, { gap: 2 }).children(
      Text(h, { type: "label" }).children("Skills you practice"),
      HStack(h, { gap: 2, wrap: "wrap" }).children(
        COURSE.skills.map((label) => Badge(h, { label })),
      ),
    ),
  );

const syllabus = (h: Html.H<Message>, model: Model) =>
  section(
    h,
    "Syllabus",
    supporting(
      h,
      `${String(MODULES.length)} modules · ${String(COURSE.lessonCount)} lessons`,
    ),
    CollapsibleGroup(
      h,
      {
        props: { value: model.openModules, multiple: true },
        onEmit: {
          Toggled: ({ value }) => Message.ToggledModules({ open: value }),
        },
      },
      (group) =>
        MODULES.map((module) =>
          CollapsibleGroupItem(h, {
            key: module.id,
            group,
            props: { value: module.id },
            trigger: VStack(h, { gap: 1 }).children(
              Text(h, { type: "large", weight: "bold" }).children(module.title),
              supporting(h, module.meta),
            ),
            children: VStack(h, { gap: 2 }).children(
              module.lessons.map((lesson) =>
                HStack(h, {
                  gap: 2,
                  vAlign: "center",
                  hAlign: "between",
                }).children(
                  HStack(h, { gap: 2, vAlign: "center" }).children(
                    Icon(h, { icon: Play, size: "sm" }),
                    Text(h, { type: "body" }).children(lesson.title),
                  ),
                  supporting(h, lesson.duration),
                ),
              ),
            ),
          }),
        ),
    ),
  );

const instructor = (h: Html.H<Message>) =>
  section(
    h,
    "Your instructor",
    null,
    Card(h, { padding: 5 }).children(
      VStack(h, { gap: 4 }).children(
        HStack(h, { gap: 4, vAlign: "start" }).children(
          Avatar(h, {
            key: INSTRUCTOR.name,
            name: INSTRUCTOR.name,
            size: "xl",
            props: { src: PLACEHOLDER_IMAGE },
          }),
          VStack(h, { gap: 1 }).children(
            Text(h, { type: "large", weight: "bold" }).children(
              INSTRUCTOR.name,
            ),
            secondary(h, INSTRUCTOR.role),
          ),
        ),
        HStack(h, { gap: 5, vAlign: "center" }).children(
          fact(h, Users, `${INSTRUCTOR.learners} learners`),
          fact(h, BookOpen, `${INSTRUCTOR.courses} courses`),
          fact(h, Star, `${INSTRUCTOR.rating} instructor rating`),
        ),
        Text(h, { type: "body" }).children(INSTRUCTOR.bio),
        HStack(h, { gap: 2 }).children(
          Button(h, {
            label: "View full profile",
            onPress: Message.PressedDemoAction({ action: "profile" }),
          }),
          Button(h, {
            label: "Follow",
            variant: "ghost",
            onPress: Message.PressedDemoAction({ action: "follow" }),
          }),
        ),
      ),
    ),
  );

const reviewCard = (h: Html.H<Message>, review: (typeof REVIEWS)[number]) =>
  Card(h, { padding: 4 }).children(
    VStack(h, { gap: 3 }).children(
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Avatar(h, {
          key: review.name,
          name: review.name,
          size: "sm",
          props: { src: PLACEHOLDER_IMAGE },
        }),
        VStack(h, { gap: 1 }).children(
          Text(h, { type: "body", weight: "bold" }).children(review.name),
          supporting(h, review.date),
        ),
      ),
      starRating(h, review.rating),
      Text(h, { type: "body" }).children(review.body),
      HStack(h, { gap: 2, vAlign: "center" }).children(
        Button(h, {
          label: `Helpful (${String(review.helpful)})`,
          variant: "ghost",
          size: "sm",
          icon: Icon(h, { icon: Check, size: "xsm" }),
          onPress: Message.PressedHelpful({ reviewer: review.name }),
        }),
      ),
    ),
  );

const reviews = (h: Html.H<Message>) =>
  section(
    h,
    "Reviews",
    Link(
      h,
      { href: "#", type: "supporting", color: "secondary" },
      "How reviews work",
    ),
    Card(h, { padding: 5 }).children(
      HStack(h, { gap: 5, vAlign: "center" }).children(
        VStack(h, { gap: 1 }).children(
          Text(h, { type: "display-3" }).children(String(COURSE.rating)),
          starRating(h, COURSE.rating),
          supporting(h, `${formatCount(COURSE.ratingCount)} reviews`),
        ),
        h.div
          .class(stylex.props(stackItem({ size: "fill" })).className ?? "")
          .children(
            VStack(h, { gap: 3 }).children(
              ASPECTS.map((aspect) =>
                VStack(h, { gap: 1 }).children(
                  HStack(h, {
                    gap: 2,
                    vAlign: "center",
                    hAlign: "between",
                  }).children(
                    secondary(h, aspect.label),
                    secondary(h, aspect.score.toFixed(1)),
                  ),
                  ProgressBar(h, {
                    key: aspect.label,
                    label: aspect.label,
                    isLabelHidden: true,
                    props: { value: (aspect.score / 5) * 100 },
                  }),
                ),
              ),
            ),
          ),
      ),
    ),
    Grid(h, {
      columns: { minWidth: 280, max: 4, repeat: "fit" },
      gap: 4,
    }).children(REVIEWS.map((review) => reviewCard(h, review))),
  );

const questions = (h: Html.H<Message>, model: Model) =>
  section(
    h,
    "Common questions",
    null,
    CollapsibleGroup(
      h,
      {
        key: "questions",
        props: { value: model.openQuestions, multiple: true },
        onEmit: {
          Toggled: ({ value }) => Message.ToggledQuestions({ open: value }),
        },
      },
      (group) =>
        FAQS.map(({ q, a }) =>
          CollapsibleGroupItem(h, {
            key: q,
            group,
            props: { value: q },
            trigger: Text(h, { type: "large", weight: "bold" }).children(q),
            children: Text(h, { type: "body" }).children(a),
          }),
        ),
    ),
  );

const startPicker = (h: Html.H<Message>, model: Model) =>
  VStack(h, { gap: 3 }).children(
    Text(h, { type: "label" }).children("Start"),
    StartModeControl(
      h,
      {
        key: "start-mode",
        label: "Start mode",
        props: { value: model.startMode },
        onEmit: { Picked: ({ value }) => Message.PickedStartMode({ value }) },
      },
      START_MODES,
    ),
    model.startMode === "self-paced"
      ? VStack(h, { gap: 2 }).children(
          Slider(h, {
            label: "Weekly pace",
            marks: [{ value: PACE_MIN }, { value: PACE_MAX }],
            formatValue: formatPace,
            props: { value: model.pace, min: PACE_MIN, max: PACE_MAX },
            onEmit: {
              Moved: ({ value }) => Message.MovedPace({ pace: Number(value) }),
              Committed: () => undefined,
            },
          }),
          supporting(
            h,
            `At ${formatPace(model.pace)} — ${finishFrom(model.pace)}`,
          ),
        )
      : CohortList(
          h,
          {
            key: "cohort",
            label: "Cohort start",
            props: { value: model.cohort },
            onEmit: { Picked: ({ value }) => Message.PickedCohort({ value }) },
          },
          COHORTS,
        ),
  );

const enrollRail = (h: Html.H<Message>, model: Model) =>
  Card(h, { padding: 5 }).children(
    VStack(h, { gap: 4 }).children(
      VStack(h, { gap: 1 }).children(
        HStack(h, { gap: 2, vAlign: "center" }).children(
          Text(h, { type: "display-3" }).children(formatPrice(COURSE.price)),
          Text(h, {
            type: "body",
            color: "secondary",
            hasStrikethrough: true,
          }).children(formatPrice(COURSE.compareAt)),
          Badge(h, { variant: "error", label: "Sale" }),
        ),
        supporting(h, "One-time purchase · yours to keep"),
      ),
      VStack(h, { gap: 2 }).children(
        Button(h, {
          label: "Enroll now",
          variant: "primary",
          size: "lg",
          icon: Icon(h, {
            icon: ArrowRight,
            size: "sm",
            xstyle: styles.mirror,
          }),
          onPress: Message.PressedDemoAction({ action: "enroll" }),
        }),
        Button(h, {
          label: "Start lesson one free",
          size: "lg",
          icon: Icon(h, { icon: Play, size: "sm" }),
          onPress: Message.PressedDemoAction({ action: "lesson-one" }),
        }),
      ),
      supporting(h, "30-day money-back guarantee"),
      Divider(h),
      startPicker(h, model),
      Divider(h),
      VStack(h, { gap: 2 }).children(
        Text(h, { type: "label" }).children("This course includes"),
        INCLUDES.map((item) =>
          HStack(h, { gap: 2, vAlign: "start" }).children(
            Icon(h, { icon: Check, size: "sm" }),
            secondary(h, item),
          ),
        ),
      ),
    ),
  );

export const CourseDetail = Html.component({
  name: "CourseDetail",
  model: Model,
  message: CourseDetailMessage,
}).make({
  init: () => ({
    openModules: ["foundations"],
    openQuestions: [],
    startMode: "self-paced" as const,
    pace: 7,
    cohort: "march" as const,
  }),
  update: {
    ToggledModules: ($, { open }) => $.evolve({ openModules: () => open }),
    ToggledQuestions: ($, { open }) => $.evolve({ openQuestions: () => open }),
    PickedStartMode: ($, { value }) => $.evolve({ startMode: () => value }),
    MovedPace: ($, { pace }) => $.evolve({ pace: () => pace }),
    PickedCohort: ($, { value }) => $.evolve({ cohort: () => value }),
    // Demo only: replace this toast with the call that performs the action.
    PressedDemoAction: ($, { action }) =>
      $.send(
        ToastProvider,
        showToast({ body: DEMO_TOASTS[action], uniqueID: action }),
      ),
    // Demo only: replace this toast with the call that counts the vote.
    PressedHelpful: ($, { reviewer }) =>
      $.send(
        ToastProvider,
        showToast({
          body: "Demo: your vote would be counted here",
          uniqueID: `helpful-${reviewer}`,
        }),
      ),
  },
  view: (h, model) =>
    Layout(h, {
      height: "fill",
      xstyle: styles.fillViewport,
      contentWidth: 1200,
      content: LayoutContent(h, { role: "main", padding: 6 }).children(
        Grid(h, {
          columns: { minWidth: 320, max: 2, repeat: "fit" },
          gap: 6,
        }).children(
          VStack(h, { gap: 4 }).children(
            courseHead(h),
            about(h),
            syllabus(h, model),
            instructor(h),
            reviews(h),
            questions(h, model),
          ),
          VStack(h, { gap: 4, xstyle: styles.stickyRail }).children(
            enrollRail(h, model),
          ),
        ),
      ),
    }),
});
