import { useDroppable } from "@dnd-kit/core";
import type { ContextMenuSource, SidebarThreadGroup } from "@t3tools/contracts";
import { ChevronDownIcon, FolderIcon } from "lucide-react";
import { memo } from "react";

import { cn } from "~/lib/utils";
import { contextMenuSourceOf } from "../../contextMenuSource";
import { sidebarThreadGroupDropId } from "../Sidebar.logic";
import { THREAD_COLOR_BG_CLASS } from "./threadColor";

/** The group's sidebar tree row; its thread rows name it as their parent. */
export function sidebarThreadGroupRowId(groupId: string) {
  return `thread-group:${groupId}`;
}

/** A user-made thread group. Dropping a thread on it puts the thread first in the group. */
export const SidebarThreadGroupHeader = memo(function SidebarThreadGroupHeader(props: {
  group: SidebarThreadGroup;
  collapsed: boolean;
  count: number;
  onToggle: (groupId: string) => void;
  onContextMenu: (
    group: SidebarThreadGroup,
    position: { x: number; y: number },
    source: ContextMenuSource,
  ) => void;
}) {
  const { group, collapsed, count } = props;
  const { setNodeRef, isOver } = useDroppable({ id: sidebarThreadGroupDropId(group.id) });
  return (
    <li
      ref={setNodeRef}
      data-testid="sidebar-thread-group"
      className="relative mt-2 list-none first:mt-0"
    >
      <button
        type="button"
        data-sidebar-row={sidebarThreadGroupRowId(group.id)}
        aria-expanded={!collapsed}
        onClick={() => props.onToggle(group.id)}
        onContextMenu={(event) => {
          event.preventDefault();
          props.onContextMenu(
            group,
            { x: event.clientX, y: event.clientY },
            contextMenuSourceOf(event),
          );
        }}
        className={cn(
          "flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-(--control-radius) px-(--sidebar-row-content-inset) text-left outline-none hover:bg-sidebar-row-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          isOver && "bg-sidebar-row-hover ring-1 ring-inset ring-ring",
        )}
      >
        {group.color ? (
          <span className="flex size-4 shrink-0 items-center justify-center">
            <span
              aria-hidden
              className={cn("size-2.5 rounded-full", THREAD_COLOR_BG_CLASS[group.color])}
            />
          </span>
        ) : (
          <FolderIcon aria-hidden className="size-4 shrink-0 text-sidebar-muted-foreground" />
        )}
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-sidebar-foreground/90">
          {group.name}
        </span>
        {collapsed && count > 0 ? (
          <span className="text-xs tabular-nums text-sidebar-muted-foreground">{count}</span>
        ) : null}
        <ChevronDownIcon
          aria-hidden
          className={cn(
            "size-3 shrink-0 text-sidebar-muted-foreground transition-transform",
            collapsed && "-rotate-90",
          )}
        />
      </button>
    </li>
  );
});
