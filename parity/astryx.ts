/** Draws every parity case with real Astryx, in React. */
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { type ComponentType, createElement, type ReactNode } from "react";
import { createRoot } from "react-dom/client";

import { boxes } from "./boxes.ts";
import type { Child, Node } from "./cases.ts";

// The table's props are the ports', whose names and values match Astryx's.
const COMPONENTS = {
  Button,
  IconButton,
  Card,
  Stack,
  HStack,
  VStack,
  Text,
  SegmentedControl,
  SegmentedControlItem,
  TextInput,
} as unknown as Record<Node["component"], ComponentType<object>>;

/**
 * The port draws a status as Astryx's `detached` one without a message, with
 * no status icon, so the TextInput cases ask Astryx for that.
 */
const propsOf = (node: Node): object =>
  node.component === "TextInput"
    ? { ...node.props, statusVariant: "detached", onChange: () => undefined }
    : node.props;

const render = (child: Child): ReactNode =>
  typeof child === "string"
    ? child
    : createElement(
        COMPONENTS[child.component],
        propsOf(child),
        ...child.children.map(render),
      );

for (const [item, box] of boxes()) createRoot(box).render(render(item.node));
