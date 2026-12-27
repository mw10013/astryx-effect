/**
 * The values another service issues for `staging`, each named after the
 * variable `vp run stage up` writes to the stage's repository secret from
 * `.env.staging`. The docs site is static and reads none, so the struct is
 * empty and `.env.staging` is an empty file.
 *
 * @module
 */

import * as Schema from "effect/Schema";

export default Schema.Struct({});
