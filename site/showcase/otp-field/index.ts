import type { ShowcasePage } from "#site/showcase.ts";

export const showcase: ShowcasePage = {
  name: "OTPField",
  description:
    "A one-time code field: a box for each character, which takes a pasted or autofilled code whole.",
  examples: [
    {
      id: "verify",
      title: "Verify a code",
      description:
        "Type or paste six digits. 123456 is right; any other code shows the error until you change it.",
      file: "OTPFieldVerify",
    },
    {
      id: "sizes",
      title: "Sizes",
      description:
        "Small, medium and large. The large one is masked and takes letters too.",
      file: "OTPFieldSizes",
    },
    {
      id: "states",
      title: "Status, read-only and disabled",
      file: "OTPFieldStates",
    },
  ],
};
