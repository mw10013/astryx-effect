import { HStack } from "astryx-effect/HStack.ts";
import { SegmentedControl } from "astryx-effect/SegmentedControl.ts";
import { Switch } from "astryx-effect/Switch.ts";
import {
  pixel,
  proportional,
  Table,
  type TableDensity,
  type TableDividers,
} from "astryx-effect/Table.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const MEMBERS = [
  { id: "ada", name: "Ada Lovelace", role: "Owner", team: "Research" },
  { id: "grace", name: "Grace Hopper", role: "Admin", team: "Compilers" },
  { id: "alan", name: "Alan Turing", role: "Member", team: "Research" },
  {
    id: "katherine",
    name: "Katherine Johnson",
    role: "Member",
    team: "Flight",
  },
];

const Density = Schema.Literals(["compact", "balanced", "spacious"]);
const Dividers = Schema.Literals(["rows", "columns", "grid", "none"]);

const TableAppearanceMessage = UiSchema.TaggedEnum({
  PickedDensity: { density: Density },
  PickedDividers: { dividers: Dividers },
  ToggledStriped: { isStriped: Schema.Boolean },
});

const DENSITIES: readonly TableDensity[] = ["compact", "balanced", "spacious"];
const DIVIDERS: readonly TableDividers[] = ["rows", "columns", "grid", "none"];

export const TableAppearance = Html.component({
  name: "TableAppearance",
  model: Schema.Struct({
    density: Density,
    dividers: Dividers,
    isStriped: Schema.Boolean,
  }),
  message: TableAppearanceMessage,
}).make({
  init: () => ({ density: "balanced", dividers: "rows", isStriped: false }),
  update: ($, message) =>
    TableAppearanceMessage.match(message, {
      PickedDensity: ({ density }) => $.evolve({ density: () => density }),
      PickedDividers: ({ dividers }) => $.evolve({ dividers: () => dividers }),
      ToggledStriped: ({ isStriped }) =>
        $.evolve({ isStriped: () => isStriped }),
    }),
  view: (h, model) =>
    VStack(h, { gap: 4, width: "100%" }).children(
      HStack(h, { gap: 4, vAlign: "center", wrap: "wrap" }).children(
        SegmentedControl(
          h,
          {
            key: "density",
            label: "Density",
            props: { value: model.density },
            onEmit: {
              Picked: ({ value }) =>
                TableAppearanceMessage.PickedDensity({
                  density: Schema.decodeUnknownSync(Density)(value),
                }),
            },
          },
          DENSITIES.map((value) => ({ value, label: value })),
        ),
        SegmentedControl(
          h,
          {
            key: "dividers",
            label: "Dividers",
            props: { value: model.dividers },
            onEmit: {
              Picked: ({ value }) =>
                TableAppearanceMessage.PickedDividers({
                  dividers: Schema.decodeUnknownSync(Dividers)(value),
                }),
            },
          },
          DIVIDERS.map((value) => ({ value, label: value })),
        ),
        Switch(h, {
          key: "striped",
          label: "Striped",
          props: { checked: model.isStriped },
          onToggle: ({ checked }) =>
            TableAppearanceMessage.ToggledStriped({ isStriped: checked }),
        }),
      ),
      Table(h, {
        data: MEMBERS,
        idKey: "id",
        density: model.density,
        dividers: model.dividers,
        isStriped: model.isStriped,
        hasHover: true,
        columns: [
          { key: "name", header: "Name", width: proportional(2) },
          { key: "role", header: "Role", width: pixel(112) },
          { key: "team", header: "Team", width: proportional(1) },
        ],
      }),
    ),
});
