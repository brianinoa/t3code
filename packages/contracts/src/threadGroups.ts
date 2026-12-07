import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";

import { TrimmedNonEmptyString } from "./baseSchemas.ts";

export const ThreadGroupId = TrimmedNonEmptyString.check(Schema.isMaxLength(64));
export type ThreadGroupId = typeof ThreadGroupId.Type;

/** Named swatches, not CSS colors: each client maps them to theme-aware tokens. */
export const THREAD_COLORS = [
  "red",
  "orange",
  "yellow",
  "green",
  "teal",
  "blue",
  "purple",
  "pink",
] as const;
export const ThreadColor = Schema.Literals(THREAD_COLORS);
export type ThreadColor = typeof ThreadColor.Type;

/** A color written by a newer client reads as no color instead of failing the thread. */
export const StoredThreadColor = Schema.NullOr(ThreadColor).pipe(
  Schema.catchDecoding(() => Effect.succeedSome(null)),
);

const MAX_SIDEBAR_THREAD_GROUPS = 50;

export const SidebarThreadGroup = Schema.Struct({
  id: ThreadGroupId,
  name: TrimmedNonEmptyString.check(Schema.isMaxLength(80)),
  color: Schema.optionalKey(ThreadColor),
});
export type SidebarThreadGroup = typeof SidebarThreadGroup.Type;

export const SidebarThreadGroups = Schema.Array(SidebarThreadGroup).check(
  Schema.isMaxLength(MAX_SIDEBAR_THREAD_GROUPS),
);
