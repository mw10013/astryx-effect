import { Button } from "astryx-effect/Button.ts";
import { Drawer, DrawerHeader } from "astryx-effect/Drawer.ts";
import { Layout, LayoutContent } from "astryx-effect/Layout.ts";
import { MetadataList } from "astryx-effect/MetadataList.ts";
import { proportional, Table } from "astryx-effect/Table.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";

const MEMBERS = [
  {
    id: "ada",
    name: "Ada Lovelace",
    role: "Owner",
    team: "Research",
    email: "ada@example.com",
  },
  {
    id: "grace",
    name: "Grace Hopper",
    role: "Admin",
    team: "Compilers",
    email: "grace@example.com",
  },
  {
    id: "alan",
    name: "Alan Turing",
    role: "Member",
    team: "Research",
    email: "alan@example.com",
  },
];

const DrawerRowDetailsMessage = UiSchema.TaggedEnum({
  PressedDetails: { id: Schema.String },
  RequestedClose: {},
});

export const DrawerRowDetails = Html.component({
  name: "DrawerRowDetails",
  // The last member picked stays drawn while the drawer slides out.
  model: Schema.Struct({ open: Schema.Boolean, picked: Schema.String }),
  message: DrawerRowDetailsMessage,
}).make({
  init: () => ({ open: false, picked: "ada" }),
  update: {
    PressedDetails: ($, { id }) => $.evolve({ open: true, picked: id }),
    RequestedClose: ($) => $.evolve({ open: false }),
  },
  view: (h, model) => {
    const member = MEMBERS.find(({ id }) => id === model.picked) ?? MEMBERS[0];
    return h.div.children(
      Table(h, {
        data: MEMBERS,
        idKey: "id",
        columns: [
          { key: "name", header: "Name", width: proportional(2) },
          { key: "role", header: "Role", width: proportional(1) },
          {
            key: "details",
            header: "",
            align: "end",
            renderCell: (item) =>
              Button(h, {
                label: "Details",
                variant: "ghost",
                size: "sm",
                onPress: DrawerRowDetailsMessage.PressedDetails({
                  id: item.id,
                }),
              }),
          },
        ],
      }),
      Drawer(
        h,
        {
          width: 360,
          experimental: { isFullWidthOnMobile: true },
          props: { open: model.open },
          onEmit: {
            RequestedOpen: () => undefined,
            RequestedClose: () => DrawerRowDetailsMessage.RequestedClose(),
            Settled: () => undefined,
            Snapped: () => undefined,
          },
        },
        (drawer) =>
          Layout(h, {
            header: DrawerHeader(h, drawer, {
              title: member.name,
              subtitle: member.role,
              hasClose: true,
            }),
            content: LayoutContent(h).children(
              MetadataList(h, {}, [
                { label: "Team", children: member.team },
                { label: "Email", children: member.email },
              ]),
            ),
          }),
      ),
    );
  },
});
