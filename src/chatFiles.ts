/**
 * Which pasted files a composer takes. The kit's `FileDrop` sorts dropped and
 * picked ones by the same rules, but no paste reaches it.
 */

export interface ChatFileRules {
  /** As a file input's `accept`: `.csv`, `image/png` or `image/*`. */
  readonly accept?: readonly string[] | undefined;
  readonly maxSize?: bigint | undefined;
}

export interface SortedFiles {
  readonly taken: readonly File[];
  readonly wrongType: readonly File[];
  readonly tooLarge: readonly File[];
}

const matches = ({ name, type }: File, rule: string) => {
  if (rule === "*/*") return true;
  if (rule.startsWith(".")) return name.toLowerCase().endsWith(rule);
  const mime = (type.split(";", 1)[0] ?? "").trim().toLowerCase();
  if (mime === "") return false;
  return rule.endsWith("/*")
    ? mime.startsWith(rule.slice(0, -1))
    : mime === rule;
};

export const sortFiles = (
  files: readonly File[],
  { accept = [], maxSize }: ChatFileRules,
): SortedFiles => {
  const rules = accept
    .map((rule) => rule.trim().toLowerCase())
    .filter((rule) => rule !== "");
  const isAccepted = (file: File) =>
    rules.length === 0 || rules.some((rule) => matches(file, rule));
  const isSmall = ({ size }: File) =>
    maxSize === undefined || BigInt(size) <= maxSize;
  const accepted = files.filter((file) => isAccepted(file));
  return {
    taken: accepted.filter((file) => isSmall(file)),
    wrongType: files.filter((file) => !isAccepted(file)),
    tooLarge: accepted.filter((file) => !isSmall(file)),
  };
};
