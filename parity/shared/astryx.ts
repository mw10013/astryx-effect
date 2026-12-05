/** The Astryx-side helpers several components' renderers share. */
import type { ComponentType } from "react";

/**
 * An Astryx component typed to take a case's props, which are the port's:
 * the same names and values, with optional ones `undefined`.
 */
export const loose = (component: unknown) => component as ComponentType<object>;
