"use client";

import type React from "react";
import { Icon } from "@astryxdesign/core/Icon";
import {
  Bell,
  Boxes,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  Folder,
  FolderOpen,
  LayoutDashboard,
  Moon,
  Plus,
  RefreshCw,
  Sun,
} from "lucide-react";

/**
 * The app's named glyphs. Lucide owns the artwork; Astryx `Icon` owns size and
 * colour (`astryx docs icons`: a meaning not in the semantic list takes an SVG
 * component directly), so every glyph here follows the active theme and is
 * sized by the slot it sits in (`Button`/`IconButton`/`SideNavItem` ask for
 * `sm`/`md` contextually) — no hand-drawn `<svg>`, no `className` defaults.
 *
 * None of these meanings is an Astryx icon definition (the neutral theme has no
 * `dashboard`/`folder`/`moon`/`sun`/`refresh`/`plus`), which is why they stay
 * wrappers rather than `<Icon icon="folder">`.
 */
export function DashboardIcon() {
  return <Icon icon={LayoutDashboard} />;
}

export function FolderIcon() {
  return <Icon icon={Folder} />;
}

export function BellIcon() {
  return <Icon icon={Bell} />;
}

// Menu / close / panel-collapse use Astryx semantic icons
// (`<Icon icon="menu" | "close" | "chevronsLeft" | "chevronsRight" />`) in the
// sidebar, so they need no wrapper here.

export function MoonIcon() {
  return <Icon icon={Moon} />;
}

export function SunIcon() {
  return <Icon icon={Sun} />;
}

export function RefreshIcon() {
  return <Icon icon={RefreshCw} />;
}

export function PlusIcon() {
  return <Icon icon={Plus} />;
}

/** Brand mark in the sidebar heading (design: `deployed_code` tile). */
export function BrandIcon() {
  return <Icon icon={Boxes} />;
}

// KPI card glyphs (design: folder_open / description / check_circle /
// pending_actions), one per overview metric. `color` picks the semantic ink.
type IconColor = React.ComponentProps<typeof Icon>["color"];

export function FolderOpenIcon({ color }: { color?: IconColor }) {
  return <Icon icon={FolderOpen} color={color} />;
}

/**
 * Raw lucide glyphs for the `du-an` design pages, which paint with their own
 * Tailwind token classes instead of Astryx `Icon` slots (see
 * `design-nav.tsx` / `design-add-project-form.tsx`). Size is fixed per the
 * mockup (18px); colour inherits from the button's `text-*` class.
 */
export function FolderOpenGlyph() {
  return <Folder size={18} aria-hidden="true" />;
}

export function PlusGlyph() {
  return <Plus size={18} aria-hidden="true" />;
}

/** Pagination chevrons for the design pages (mockup: `chevron_left/right`). */
export function ChevronLeftGlyph() {
  return <ChevronLeft size={18} aria-hidden="true" />;
}

export function ChevronRightGlyph() {
  return <ChevronRight size={18} aria-hidden="true" />;
}

export function FileTextIcon({ color }: { color?: IconColor }) {
  return <Icon icon={FileText} color={color} />;
}

export function CheckCircleIcon({ color }: { color?: IconColor }) {
  return <Icon icon={CheckCircle2} color={color} />;
}

export function ClipboardListIcon({ color }: { color?: IconColor }) {
  return <Icon icon={ClipboardList} color={color} />;
}
