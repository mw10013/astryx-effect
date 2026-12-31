import { Card } from "astryx-effect/Card.ts";
import { type Glyph, svg } from "astryx-effect/glyph.ts";
import { Icon } from "astryx-effect/Icon.ts";
import { Text } from "astryx-effect/Text.ts";
import { TreeList } from "astryx-effect/TreeList.ts";
import { VStack } from "astryx-effect/VStack.ts";
import * as Schema from "effect/Schema";
import * as Html from "effect/ui/html/Html";
import * as UiSchema from "effect/ui/UiSchema";
import { File as FileSvg, Folder as FolderSvg } from "lucide-static";

const File = svg(FileSvg);
const Folder = svg(FolderSvg);

const TreeListFilesMessage = UiSchema.TaggedEnum({
  SelectedFile: { file: Schema.String },
});

export const TreeListFiles = Html.component({
  name: "TreeListFiles",
  model: Schema.Struct({ file: Schema.String }),
  message: TreeListFilesMessage,
}).make({
  init: () => ({ file: "App.ts" }),
  update: ($, { file }) => $.evolve({ file: () => file }),
  view: (h, model) => {
    const icon = (glyph: Glyph) =>
      Icon(h, { icon: glyph, size: "sm", color: "secondary" });
    const file = (name: string) => ({
      id: name,
      label: name,
      startContent: icon(File),
      isSelected: name === model.file,
      onPress: TreeListFilesMessage.SelectedFile({ file: name }),
    });
    const containerId = h.id("layout");
    const stack = VStack(h, { gap: 3, width: 320, maxWidth: "100%" });
    return stack.id(containerId).children(
      Card(h, { padding: 2 }).children(
        TreeList(h, {
          "aria-label": "Files",
          animatedLayout: { containerId },
          items: [
            {
              id: "src",
              label: "src",
              startContent: icon(Folder),
              isExpanded: true,
              children: [
                {
                  id: "components",
                  label: "components",
                  startContent: icon(Folder),
                  isExpanded: true,
                  children: [file("Button.ts"), file("TreeList.ts")],
                },
                file("App.ts"),
              ],
            },
            {
              id: "public",
              label: "public",
              startContent: icon(Folder),
              children: [file("favicon.ico"), file("robots.txt")],
            },
            file("package.json"),
            { ...file("pnpm-lock.yaml"), isDisabled: true },
          ],
        }),
      ),
      Text(h, { color: "secondary" }).children(`Showing ${model.file}`),
    );
  },
});
