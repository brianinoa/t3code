import type { EnvironmentId, SidebarThreadGroup } from "@t3tools/contracts";
import { Atom } from "effect/reactivity";

import { appAtomRegistry } from "../rpc/atomRegistry";
import { environmentServerConfigsAtom, primaryServerConfigAtom } from "./server";

const NO_GROUPS: ReadonlyArray<SidebarThreadGroup> = [];

/**
 * The list is a shared setting written to every reachable server. The primary's copy wins; the
 * hosted app has no primary, so it reads the first server that answered.
 */
export const sidebarThreadGroupsAtom = Atom.make((get): ReadonlyArray<SidebarThreadGroup> => {
  const primary = get(primaryServerConfigAtom);
  if (primary !== null) return primary.settings.sidebarThreadGroups;
  for (const config of get(environmentServerConfigsAtom).values()) {
    return config.settings.sidebarThreadGroups;
  }
  return NO_GROUPS;
}).pipe(Atom.withLabel("web-sidebar-thread-groups"));

export function readEnvironmentSupportsThreadGroups(environmentId: EnvironmentId): boolean {
  return (
    appAtomRegistry.get(environmentServerConfigsAtom).get(environmentId)?.environment.capabilities
      .threadGroups === true
  );
}
