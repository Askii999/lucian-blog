'use client'

// GlassMenu — a menu its button grows into. The button's glass is the menu: pressed, its outline
// pours towards where the menu lies (below, above or beside it), the label goes, and the items
// show as the glass opens over them. Closing runs the same path back, and a close turned round
// half way carries on from where it is (GlassPopup with `opening: 'grow'`, `glass-popup.tsx`).
//
// The menu uses the UI SDK for positioning, keyboard navigation, focus and ARIA.
// The glass surface degrades to a frosted list without WebGL2.

import {
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  type MenuProps,
} from '@ui-sdk/react/menu'
import { Children, useContext, type ComponentProps, type ReactElement, type ReactNode } from 'react'

import { GlassPopupAnchor, GlassPopupContext, GlassPopupSurface, useGlassPopup } from './glass-popup'

export type GlassMenuProps = MenuProps

export type GlassMenuTriggerProps = {
  children?: ReactNode
  /** Render the trigger on the single child element: a GlassButtonGroupItem, whose group's glass then grows into the menu. */
  asChild?: boolean
  className?: string
} & Omit<ComponentProps<typeof MenuTrigger>, 'children' | 'className' | 'render'>

export type GlassMenuContentProps = { children?: ReactNode; className?: string } & Omit<ComponentProps<typeof MenuContent>, 'children' | 'className' | 'render'>

export type GlassMenuItemProps = { className?: string } & Omit<ComponentProps<typeof MenuItem>, 'className' | 'render'>

const ROW =
  'relative flex h-10 cursor-pointer items-center gap-2.5 rounded-2xl px-3.5 font-medium whitespace-nowrap outline-none select-none transition-colors duration-100 data-[disabled]:cursor-not-allowed data-[highlighted]:bg-current/10 [&_svg]:size-4 [&_svg]:shrink-0'
const SURFACE = 'min-w-44 rounded-3xl p-1.5 text-[15px] text-neutral-900 outline-none data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900'

export function GlassMenu({ children, ...options }: GlassMenuProps) {
  const popup = useGlassPopup({ opening: 'grow' })
  return (
    <Menu {...options}>
      <GlassPopupContext.Provider value={popup}>{children}</GlassPopupContext.Provider>
    </Menu>
  )
}

/**
 * The button whose glass becomes the menu. Round it for a single icon (`className="w-12 px-0"`, with an `aria-label`).
 * With `asChild`, an item of a GlassButtonGroup inside the GlassMenu: the group's glass is the one that grows.
 */
export function GlassMenuTrigger({ children, asChild = false, className = '', ...rest }: GlassMenuTriggerProps) {
  const popup = useContext(GlassPopupContext)
  if (asChild || !popup) return <MenuTrigger render={Children.only(children) as ReactElement} {...rest} />
  return (
    <MenuTrigger
      data-glass-host=""
      className={`inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-black/10 bg-white/60 px-5 text-[15px] font-medium whitespace-nowrap text-neutral-900 outline-none select-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-white/10 dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900 [&_svg]:size-4 [&_svg]:shrink-0 ${className}`}
      {...rest}
    >
      {popup && <GlassPopupAnchor popup={popup} />}
      {/* One element: the label softens and goes as the glass leaves it, and is back as the glass lands. */}
      <span className="inline-flex items-center gap-[inherit]">{children}</span>
    </MenuTrigger>
  )
}

/** The menu. `side` (default `bottom`) and `align` (default `start`) say where it lies against its button; it flips when there is no room. */
export function GlassMenuContent({ children, className = '', side = 'bottom', align = 'start', sideOffset = 8, ...rest }: GlassMenuContentProps) {
  const popup = useContext(GlassPopupContext)
  return (
    <MenuContent data-glass-popup="" data-glass-skip="" side={side} align={align} sideOffset={sideOffset} className={`group/glass ${SURFACE} ${className}`} {...rest}>
      {popup && <GlassPopupSurface popup={popup} />}
      {/* A submenu inside is a surface of its own, not this menu's. */}
      <GlassPopupContext.Provider value={null}>
        <div data-glass-list="" className="flex flex-col">
          {children}
        </div>
      </GlassPopupContext.Provider>
    </MenuContent>
  )
}

/** An action. Pressing it runs `onSelect` and closes the menu. `destructive` paints it red. */
export function GlassMenuItem({ className = '', ...rest }: GlassMenuItemProps) {
  return <MenuItem className={`${ROW} data-[destructive]:text-red-600 group-data-[glass-tone=dark]/glass:data-[destructive]:text-red-400 ${className}`} {...rest} />
}
