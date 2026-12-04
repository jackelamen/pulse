/**
 * Sidebar themes.
 *
 * The sidebar is chrome: its job is to hold the nav and recede, never to
 * compete with the content beside it. Every theme therefore shares one
 * envelope, measured off Midnight -- lightness 21/28/33% across the three
 * stops (a 12-point range) at roughly 51/48/44% saturation -- and hue is the
 * only variable between them.
 *
 * This replaced six independently-chosen gradients that ramped from near-black
 * into a bright, high-chroma endpoint: Indigo spanned 40 lightness points up to
 * L=59%, Violet 35, and Ocean reached 91% saturation. At those values the
 * navigation glowed brighter than the tasks it framed and read as garish
 * rather than quiet. Keep new themes inside the envelope; if a hue needs to
 * look right at a different lightness, move the hue, not the range.
 *
 * Green and cyan read lighter than blue at equal lightness, so Ocean and
 * Forest sit two points lower to match perceived weight.
 *
 * White is the text colour on these surfaces; every theme keeps it at 6.7:1 or
 * better against its lightest stop.
 *
 * `hero` and `heroDark` are the matching solid content-panel colours on Today,
 * applied by SettingsRuntime. Light mode uses the rail's middle stop so the
 * hero anchors rather than glows; dark mode uses the rail's lightest stop, one
 * clear step above the dark card surface. The hero is flat: only the narrow
 * rail carries a ramp, so the violet and plum themes never put a purple
 * gradient panel on a light page. Muted text (74% white) stays at 4.5:1 or
 * better on every hero colour.
 *
 * Preview strings must stay literal -- Tailwind scans this file for them.
 */
export const SIDEBAR_THEMES = {
  /** Default. Its measured envelope is the spec every other theme follows. */
  midnight: {
    label: "Midnight",
    rail: "linear-gradient(180deg, #1a2550 0%, #253568 48%, #303b7a 100%)",
    hero: "#253568",
    heroDark: "#303b7a",
    preview: "bg-[linear-gradient(135deg,#1a2550,#303b7a)]",
  },
  /** Blue-violet, one clear step off Midnight. */
  indigo: {
    label: "Indigo",
    rail: "linear-gradient(180deg, #271a51 0%, #34256a 48%, #442f79 100%)",
    hero: "#34256a",
    heroDark: "#442f79",
    preview: "bg-[linear-gradient(135deg,#271a51,#442f79)]",
  },
  /** Plum. Pushed toward magenta so it reads distinctly from Indigo. */
  violet: {
    label: "Violet",
    rail: "linear-gradient(180deg, #451b50 0%, #592768 48%, #6d3177 100%)",
    hero: "#592768",
    heroDark: "#6d3177",
    preview: "bg-[linear-gradient(135deg,#451b50,#6d3177)]",
  },
  /** Deep teal. Hue shifts cyan-ward as it lightens. Two lightness points lower for perceptual weight. */
  ocean: {
    label: "Ocean",
    rail: "linear-gradient(180deg, #17374a 0%, #225063 48%, #2b6373 100%)",
    hero: "#225063",
    heroDark: "#2b6373",
    preview: "bg-[linear-gradient(135deg,#17374a,#2b6373)]",
  },
  /** Near-neutral slate for anyone who wants no hue at all. */
  graphite: {
    label: "Graphite",
    rail: "linear-gradient(180deg, #272b35 0%, #353a46 48%, #414853 100%)",
    hero: "#353a46",
    heroDark: "#414853",
    preview: "bg-[linear-gradient(135deg,#272b35,#414853)]",
  },
  /** Muted deep green. Two lightness points lower for perceptual weight. */
  forest: {
    label: "Forest",
    rail: "linear-gradient(180deg, #1b4134 0%, #255543 48%, #30644d 100%)",
    hero: "#255543",
    heroDark: "#30644d",
    preview: "bg-[linear-gradient(135deg,#1b4134,#30644d)]",
  },
} as const;

export type SidebarTheme = keyof typeof SIDEBAR_THEMES;

export const DEFAULT_SIDEBAR_THEME: SidebarTheme = "midnight";

export function sidebarThemeValue(value: unknown): SidebarTheme {
  return typeof value === "string" && value in SIDEBAR_THEMES
    ? (value as SidebarTheme)
    : DEFAULT_SIDEBAR_THEME;
}
