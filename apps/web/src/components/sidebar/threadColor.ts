import type { ThreadColor } from "@t3tools/contracts";

/** Full class names so Tailwind keeps them; mid tones read on light and dark sidebars. */
export const THREAD_COLOR_BG_CLASS: Record<ThreadColor, string> = {
  red: "bg-red-500",
  orange: "bg-orange-500",
  yellow: "bg-yellow-400",
  green: "bg-green-500",
  teal: "bg-teal-500",
  blue: "bg-blue-500",
  purple: "bg-purple-500",
  pink: "bg-pink-500",
};
