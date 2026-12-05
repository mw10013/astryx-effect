/**
 * The values another service issues for a deployed stage, each named after the
 * variable `vp run stage up` writes to the stage's Workers Builds configuration
 * from `.env.<stage>`. The docs site is static and reads none, so the struct is
 * empty and `.env.<stage>` is an empty file.
 *
 * @module
 */

import * as Schema from "effect/Schema";

export default Schema.Struct({});
