import { forwardRef, useCallback, useContext } from 'react'
import {
  Link as RouterLink,
  NavLink as RouterNavLink,
  UNSAFE_DataRouterContext,
  UNSAFE_ViewTransitionContext,
  resolvePath,
  useLocation,
  useNavigate,
  useResolvedPath,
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
 * Otherwise navigation is exactly what it was. A navigation that stays on the same page (an in-page lesson jump, or a
 * `replace` such as opening the instructor-questions window) never transitions, so scroll-to-lesson is unchanged.
 * oxlint (no-restricted-imports) keeps react-router's own Link, NavLink and useNavigate out of the rest of the app.
 */

/** Whether a navigation started now should be wrapped in a view transition. */
export function useViewTransitions(): boolean {
  const dataRouter = useContext(UNSAFE_DataRouterContext) != null
  const still = useReducedMotion()
  return dataRouter && !still && typeof document !== 'undefined' && typeof document.startViewTransition === 'function'
}

/** Whether a link to `to` should transition: a new page, not a `replace`, and transitions on. */
function useLinkTransition(to: To, replace: boolean | undefined): boolean {
  const on = useViewTransitions()
  const here = useLocation().pathname
  const there = useResolvedPath(to).pathname
  return on && !replace && there !== here
}

/** Drop-in for react-router's Link that cross-fades to the next page. */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ replace, viewTransition, ...rest }, ref) {
  const on = useLinkTransition(rest.to, replace)
  return <RouterLink ref={ref} replace={replace} viewTransition={viewTransition ?? on} {...rest} />
})

/** Drop-in for react-router's NavLink that cross-fades to the next page. */
export const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(function NavLink({ replace, viewTransition, ...rest }, ref) {
  const on = useLinkTransition(rest.to, replace)
  return <RouterNavLink ref={ref} replace={replace} viewTransition={viewTransition ?? on} {...rest} />
})

/** Drop-in for useNavigate whose navigations to another page cross-fade (same-page and replace navigations do not). */
export function useNav() {
  const navigate = useNavigate()
  const on = useViewTransitions()
  const here = useLocation().pathname
  return useCallback(
    (to: To, options?: NavigateOptions) => navigate(to, { viewTransition: on && !options?.replace && resolvePath(to, here).pathname !== here, ...options }),
    [navigate, on, here],
  )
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
