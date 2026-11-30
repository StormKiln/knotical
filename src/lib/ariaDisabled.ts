/**
 * Props for a Back/Next-style button that is "off" at the end of its range. A native `disabled` button that holds
 * focus drops it to <body> the moment it turns off (the student pressed Next onto the last step), so the button stays
 * focusable and carries `aria-disabled` with a no-op click instead. The `[aria-disabled='true']` rules in styles.css
 * draw it like a disabled button.
 */
export const ariaDisabled = (off: boolean, onClick: () => void) => ({
  'aria-disabled': off || undefined,
  onClick: () => {
    if (!off) onClick()
  },
})
