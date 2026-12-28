import * as stylex from "@stylexjs/stylex";
import { Card } from "astryx-effect/Card.ts";
import { Heading } from "astryx-effect/Heading.ts";
import { HStack } from "astryx-effect/HStack.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { proportional, Table } from "astryx-effect/Table.ts";
import { Text } from "astryx-effect/Text.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const CONTACTS = [
  {
    id: "ines",
    name: "Inês Carvalho",
    company: "Atlantic Freight",
    role: "Operations lead",
    phone: "+351 21 555 0142",
    lastSeen: "Yesterday",
  },
  {
    id: "marcus",
    name: "Marcus Osei",
    company: "Harborview Hotel",
    role: "Facilities manager",
    phone: "+1 617 555 0118",
    lastSeen: "Monday",
  },
  {
    id: "yuki",
    name: "Yuki Watanabe",
    company: "Pinnacle Property",
    role: "Buyer",
    phone: "+81 3 5550 0177",
    lastSeen: "March 2",
  },
  {
    id: "dana",
    name: "Dana Whitfield",
    company: "Elm & 5th Lofts",
    role: "Owner",
    phone: "+1 303 555 0163",
    lastSeen: "February 19",
  },
];

const styles = stylex.create({
  // Beside each other where both fit, else the details go under the table.
  list: { flexBasis: 320, flexGrow: 2, minWidth: 0 },
  details: { flexBasis: 240, flexGrow: 1 },
});

const TableRowPressMessage = UiSchema.TaggedEnum({
  PressedContact: { id: Schema.String },
});

export const TableRowPress = Html.component({
  name: "TableRowPress",
  model: Schema.Struct({ openId: Schema.NullOr(Schema.String) }),
  message: TableRowPressMessage,
}).make({
  init: () => ({ openId: "ines" }),
  update: ($, { id }) =>
    $.evolve({ openId: (openId) => (openId === id ? null : id) }),
  view: (h, model) => {
    const open = CONTACTS.find(({ id }) => id === model.openId);
    return HStack(h, { gap: 4, wrap: "wrap", width: "100%" }).children(
      VStack(h, { xstyle: styles.list }).children(
        Table(h, {
          data: CONTACTS,
          idKey: "id",
          hasHover: true,
          "aria-label": "Contacts",
          rowPress: {
            currentKey: model.openId,
            onRowPress: ({ id }) => TableRowPressMessage.PressedContact({ id }),
          },
          columns: [
            { key: "name", header: "Name", width: proportional(1) },
            { key: "company", header: "Company", width: proportional(1) },
          ],
        }),
      ),
      Card(h, { xstyle: styles.details }).children(
        open === undefined
          ? Text(h, { type: "supporting" }).children(
              "Press a contact to see the details.",
            )
          : VStack(h, { gap: 3 }).children(
              Heading(h, { level: 4, accessibilityLevel: 3 }).children(
                open.name,
              ),
              MetadataList(h, { label: { width: 80 } }, [
                { label: "Role", children: open.role },
                { label: "Phone", children: open.phone },
                { label: "Last seen", children: open.lastSeen },
              ]),
            ),
      ),
    );
  },
});
