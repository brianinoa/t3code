import { useAtomValue } from "@effect/atom-react";
import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import {
  type AtomCommandResult,
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import {
  THREAD_COLORS,
  type ScopedThreadRef,
  type SidebarThreadGroup,
  type ThreadColor,
} from "@t3tools/contracts";
import { msg } from "gt-react";

import { requestThreadGroupName } from "../components/ThreadGroupNameDialog";
import { pinOrderKeyBetween } from "../components/Sidebar.logic";
import type { ThreadActionMenuId } from "../components/threadActionMenu.logic";
import { stackedThreadToast, toastManager } from "../components/ui/toast";
import { m } from "../i18n/messages";
import { randomUUID } from "../lib/utils";
import { readThreadShell, readThreadShells } from "../state/entities";
import {
  readEnvironmentSupportsThreadGroups,
  sidebarThreadGroupsAtom,
} from "../state/threadGroups";
import { threadEnvironment } from "../state/threads";
import { useOrchestrationCommand } from "../state/use-orchestration-command";
import { useUpdatePrimarySettings } from "./useSettings";

function reportFailure(title: string, result: AtomCommandResult<unknown, unknown>) {
  if (result._tag !== "Failure" || isAtomCommandInterrupted(result)) return;
  toastManager.add(
    stackedThreadToast({
      type: "error",
      title,
      description:
        thrownErrorMessage(squashAtomCommandFailure(result), m) ?? m(msg("An error occurred.")),
    }),
  );
}

/** A key that sorts ahead of every loaded member of the group. */
function topOfGroupOrderKey(groupId: string): string | undefined {
  let first: string | null = null;
  for (const shell of readThreadShells()) {
    if (shell.groupId !== groupId || shell.groupOrderKey == null) continue;
    if (first === null || shell.groupOrderKey < first) first = shell.groupOrderKey;
  }
  return pinOrderKeyBetween(null, first) ?? undefined;
}

export function useThreadGrouping() {
  const groups = useAtomValue(sidebarThreadGroupsAtom);
  const updateSettings = useUpdatePrimarySettings();
  const setGroupMutation = useOrchestrationCommand(threadEnvironment.setGroup, {
    reportFailure: false,
  });
  const setColorMutation = useOrchestrationCommand(threadEnvironment.setColor, {
    reportFailure: false,
  });

  const saveGroups = (next: ReadonlyArray<SidebarThreadGroup>) =>
    updateSettings({ sidebarThreadGroups: next });

  const setThreadGroup = async (
    target: ScopedThreadRef,
    groupId: string | null,
    orderKey?: string,
  ) => {
    if (!readEnvironmentSupportsThreadGroups(target.environmentId)) return;
    const result = await setGroupMutation({
      environmentId: target.environmentId,
      input: {
        threadId: target.threadId,
        groupId,
        ...(orderKey === undefined ? {} : { orderKey }),
      },
    });
    reportFailure(m(msg("Failed to move thread")), result);
    return result;
  };

  const moveThreadToGroup = (target: ScopedThreadRef, groupId: string | null) =>
    setThreadGroup(target, groupId, groupId === null ? undefined : topOfGroupOrderKey(groupId));

  const setThreadColor = async (target: ScopedThreadRef, color: ThreadColor | null) => {
    if (!readEnvironmentSupportsThreadGroups(target.environmentId)) return;
    const result = await setColorMutation({
      environmentId: target.environmentId,
      input: { threadId: target.threadId, color },
    });
    reportFailure(m(msg("Failed to change thread color")), result);
  };

  const createGroup = async (): Promise<SidebarThreadGroup | null> => {
    const name = await requestThreadGroupName();
    if (name === null) return null;
    const group: SidebarThreadGroup = { id: randomUUID(), name };
    saveGroups([...groups, group]);
    return group;
  };

  const renameGroup = async (groupId: string) => {
    const group = groups.find((candidate) => candidate.id === groupId);
    if (group === undefined) return;
    const name = await requestThreadGroupName(group.name);
    if (name === null || name === group.name) return;
    saveGroups(
      groups.map((candidate) => (candidate.id === groupId ? { ...candidate, name } : candidate)),
    );
  };

  const setGroupColor = (groupId: string, color: ThreadColor | null) =>
    saveGroups(
      groups.map((group) => {
        if (group.id !== groupId) return group;
        const { color: _previous, ...rest } = group;
        return color === null ? rest : { ...rest, color };
      }),
    );

  const moveGroup = (groupId: string, offset: -1 | 1) => {
    const from = groups.findIndex((group) => group.id === groupId);
    const to = from + offset;
    if (from < 0 || to < 0 || to >= groups.length) return;
    const next = [...groups];
    next.splice(to, 0, next.splice(from, 1)[0]!);
    saveGroups(next);
  };

  /** Members return to the plain list; threads on unreachable servers read as ungrouped anyway. */
  const deleteGroup = (groupId: string) => {
    saveGroups(groups.filter((group) => group.id !== groupId));
    for (const shell of readThreadShells()) {
      if (shell.groupId !== groupId) continue;
      void setThreadGroup(scopeThreadRef(shell.environmentId, shell.id), null);
    }
  };

  /** Runs a group or color item from a thread's action menu; false when the item is another kind. */
  const runThreadMenuAction = async (
    target: ScopedThreadRef,
    action: ThreadActionMenuId,
  ): Promise<boolean> => {
    if (action === "group:none") {
      await moveThreadToGroup(target, null);
      return true;
    }
    if (action === "group:new") {
      const group = await createGroup();
      if (group !== null) await moveThreadToGroup(target, group.id);
      return true;
    }
    if (action.startsWith("group:id:")) {
      await moveThreadToGroup(target, action.slice("group:id:".length));
      return true;
    }
    if (action === "color:none") {
      await setThreadColor(target, null);
      return true;
    }
    if (action.startsWith("color:")) {
      const color = THREAD_COLORS.find((candidate) => `color:${candidate}` === action);
      if (color !== undefined) await setThreadColor(target, color);
      return true;
    }
    return false;
  };

  /** Menu state for a thread, or undefined when its server cannot store groups. */
  const threadMenuGrouping = (target: ScopedThreadRef) => {
    if (!readEnvironmentSupportsThreadGroups(target.environmentId)) return undefined;
    const thread = readThreadShell(target);
    const groupId = thread?.groupId ?? null;
    return {
      groups,
      groupId: groups.some((group) => group.id === groupId) ? groupId : null,
      color: thread?.color ?? null,
    };
  };

  return {
    groups,
    setThreadGroup,
    setThreadColor,
    createGroup,
    renameGroup,
    setGroupColor,
    moveGroup,
    deleteGroup,
    runThreadMenuAction,
    threadMenuGrouping,
  };
}
