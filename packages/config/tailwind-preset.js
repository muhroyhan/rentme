// Design tokens per docs/development/06-design-system-seo.md §6.2, as
// implemented in docs/design/prototypes/assets/tokens.css.
// P7: no hex/rgba/raw durations in application code. Every Tailwind value
// below is a CSS custom property reference, not a literal — the literals
// live in exactly one place: apps/web/app/globals.css (:root), copied
// verbatim from tokens.css. §6.2 is completed, never revised: this file
// must not introduce a color/spacing value that isn't already in tokens.css.
function v(name) {
  return `var(--${name})`;
}

/** @type {import('tailwindcss').Config} */
module.exports = {
  theme: {
    extend: {
      colors: {
        bg: v('color-bg'),
        surface: v('color-surface'),
        border: v('color-border'),
        fg: {
          DEFAULT: v('color-fg'),
          muted: v('color-fg-muted'),
          inverse: v('color-fg-inverse'),
          'inverse-muted': v('color-fg-inverse-muted'),
          'inverse-subtle': v('color-fg-inverse-subtle'),
        },
        primary: {
          DEFAULT: v('color-primary'),
          hover: v('color-primary-hover'),
          tint: v('color-primary-tint'),
          'tint-hover': v('color-primary-tint-hover'),
        },
        success: { DEFAULT: v('color-success'), tint: v('color-success-tint'), border: v('color-success-border'), fg: v('color-success-fg') },
        warning: { DEFAULT: v('color-warning'), tint: v('color-warning-tint'), border: v('color-warning-border'), fg: v('color-warning-fg') },
        danger: { DEFAULT: v('color-danger'), tint: v('color-danger-tint'), border: v('color-danger-border'), fg: v('color-danger-fg'), hover: v('color-danger-hover') },
        info: { DEFAULT: v('color-info'), tint: v('color-info-tint'), border: v('color-info-border'), fg: v('color-info-fg') },
        'surface-inverse': v('color-surface-inverse'),
        'surface-inverse-raised': v('color-surface-inverse-raised'),
        'border-inverse': v('color-border-inverse'),
        'accent-inverse': v('color-accent-inverse'),
        scrim: v('color-scrim'),
        'scrim-soft': v('color-scrim-soft'),
        skeleton: v('color-skeleton-sheen'),
      },
      fontFamily: {
        body: [v('font-body')],
        mono: [v('font-mono')],
      },
      fontSize: {
        xs: v('text-xs'),
        sm: v('text-sm'),
        base: v('text-base'),
        lg: v('text-lg'),
        xl: v('text-xl'),
        '2xl': v('text-2xl'),
        '3xl': v('text-3xl'),
        '4xl': v('text-4xl'),
        display1: v('display-1'),
      },
      spacing: {
        1: v('space-1'),
        2: v('space-2'),
        3: v('space-3'),
        4: v('space-4'),
        5: v('space-5'),
        6: v('space-6'),
        7: v('space-7'),
        8: v('space-8'),
      },
      borderRadius: {
        sm: v('radius-sm'),
        md: v('radius-md'),
        lg: v('radius-lg'),
      },
      boxShadow: {
        sm: v('shadow-sm'),
        md: v('shadow-md'),
      },
      transitionDuration: {
        fast: v('motion-fast'),
        base: v('motion-base'),
        slow: v('motion-slow'),
        pulse: v('motion-pulse'),
      },
      transitionTimingFunction: {
        rentme: v('motion-ease'),
      },
      zIndex: {
        sticky: v('z-sticky'),
        drawer: v('z-drawer'),
        modal: v('z-modal'),
        toast: v('z-toast'),
      },
    },
  },
};
