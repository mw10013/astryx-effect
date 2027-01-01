import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "Gestures",
  description:
    "Mounts that let an element follow a finger or a mouse, and report where it was let go. They move the element themselves, so nothing is drawn again while it moves.",
  examples: [
    {
      id: "pan",
      title: "Pan a board",
      description:
        "TrackPan follows the pointer both ways. release coast lets the board go on until friction stops it, and Released says where. Focus the board and press an arrow key: a new position moves it there.",
      file: "GesturesBoard",
    },
    {
      id: "snap-points",
      title: "Snap points",
      description:
        "TrackSnapPoints always rests on one of its points. Drag the panel up, or flick it to the next height. Its button sets the index instead. snapStartStyle puts it at its index in server-rendered HTML.",
      file: "GesturesPanel",
    },
    {
      id: "long-press",
      title: "Long press",
      description:
        "TrackLongPress reports a finger held for half a second. Hold the message on a touch screen; the button does the same for everyone else.",
      file: "GesturesHold",
    },
    {
      id: "animate",
      title: "Spring to a value",
      description:
        "AnimateTo springs its element to the values in the Model. Pick another stop on the way and it turns around with the speed it has. makeAnimator does the same by hand, in the body of a mount of your own.",
      file: "GesturesStops",
    },
    {
      id: "entry",
      title: "Animate new content",
      description:
        "`withEntryAnimation` uses the element’s mount to play once when it appears after the first frame. The default is `slideDown`. Server-rendered content stays still, as does new content when the user prefers reduced motion.",
      file: "GesturesEntry",
    },
  ],
};
