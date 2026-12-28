import type { ChatMessageMetadataProps } from "#astryx-effect/ChatMessageMetadata.ts";
import type { Case, Node } from "#parity/cases.ts";
import { W } from "#parity/shared/cases.ts";

type MetadataProps = Pick<ChatMessageMetadataProps<never>, "status"> & {
  readonly timestamp?: string | undefined;
  readonly footer?: string | undefined;
};

declare module "#parity/cases.ts" {
  interface NodeRegistry {
    readonly ChatMessageMetadata: {
      readonly props: MetadataProps;
      readonly children: readonly [];
    };
  }
}

const metadata = (props: MetadataProps): Node => ({
  component: "ChatMessageMetadata",
  props,
  children: [],
});

export const cases: readonly Case[] = [
  ...(["sending", "sent", "delivered", "read", "error"] as const).map(
    (status) => ({
      id: `chat-message-metadata-${status}`,
      width: W,
      node: metadata({ timestamp: "2:30 PM", status }),
    }),
  ),
  {
    id: "chat-message-metadata-timestamp",
    width: W,
    node: metadata({ timestamp: "2:30 PM" }),
  },
  {
    id: "chat-message-metadata-all",
    width: W,
    node: metadata({ timestamp: "2:30 PM", footer: "Edited", status: "read" }),
  },
];
