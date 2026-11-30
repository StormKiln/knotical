import { forwardRef, useCallback, useContext } from 'react'
import {
  Link as RouterLink,
  NavLink as RouterNavLink,
  UNSAFE_DataRouterContext,
  UNSAFE_ViewTransitionContext,
  useNavigate,
  type LinkProps,
  type NavLinkProps,
  type NavigateOptions,
  type To,
} from 'react-router-dom'
import { useReducedMotion } from '../lib/motion'
import '../viewTransitions.css'

/*
 * Page transitions (#430): a cross-fade between pages, and a section card that morphs into the section header.
 * Every in-app page link goes through this file, so the policy lives in one place. A transition runs only when
 *  - the app is on a data router (App.tsx), which is the only router React Router's viewTransition works on,
 *  - the browser has document.startViewTransition, and
 *  - the student has not asked for less motion (the OS setting or the site's Pause switch).
 * Otherwise navigation is exactly what it was. Links that `replace` (in-page lesson jumps) never transition.
 */

/** Whether a navigation started now should be wrapped in a view transition. */
export function useViewTransitions(): boolean {
  const dataRouter = useContext(UNSAFE_DataRouterContext) != null
  const still = useReducedMotion()
  return dataRouter && !still && typeof document !== 'undefined' && typeof document.startViewTransition === 'function'
}

/** Drop-in for react-router's Link that cross-fades to the next page. */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ replace, viewTransition, ...rest }, ref) {
  const on = useViewTransitions()
  return <RouterLink ref={ref} replace={replace} viewTransition={viewTransition ?? (on && !replace)} {...rest} />
})

/** Drop-in for react-router's NavLink that cross-fades to the next page. */
export const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(function NavLink({ replace, viewTransition, ...rest }, ref) {
  const on = useViewTransitions()
  return <RouterNavLink ref={ref} replace={replace} viewTransition={viewTransition ?? (on && !replace)} {...rest} />
})

/** Drop-in for useNavigate whose navigations cross-fade (replace navigations do not). */
export function useNav() {
  const navigate = useNavigate()
  const on = useViewTransitions()
  return useCallback((to: To, options?: NavigateOptions) => navigate(to, { viewTransition: on && !options?.replace, ...options }), [navigate, on])
}

/**
 * The view-transition-name for the element that morphs into (or out of) the page at `path`: set only while a
 * transition to or from that page is running, so no two elements ever share the name. Safe on any router.
 */
export function useMorphName(path: string, name: string): string | undefined {
  const vt = useContext(UNSAFE_ViewTransitionContext)
  if (!vt.isTransitioning) return undefined
  return vt.nextLocation.pathname === path || vt.currentLocation.pathname === path ? name : undefined
}
