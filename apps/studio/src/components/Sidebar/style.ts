import { cva } from 'class-variance-authority'

const wrapper = cva(['w-[var(--sidebar-width)] py-[16px] px-[12px] flex-shrink-0 bg-bg-sidebar/92 flex flex-col z-20 rounded-sm'], {
  variants: {
    hidden: { true: 'cascader-value-has' },
  },
})

const navItem = cva(['relative flex items-center gap-3 px-3 py-2 text-[12px] font-medium rounded text-[var(--text-sub)] rounded-[8px]  hover:text-foreground hover:bg-[var(--panel-alt)] transition-colors group'], {
  variants: {
    active: {
      true:
        "active bg-[var(--primary-dim)] text-foreground after:content-[''] after:w-[6px] after:h-[6px] after:rounded-full after:bg-[var(--primary)] after:shadow-[0_0_6px_rgba(124,92,255,.35)] after:absolute after:right-3 after:top-1/2 after:-translate-y-1/2",
    },
  },
})

export { wrapper, navItem }
