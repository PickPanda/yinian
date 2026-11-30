import { cva } from "class-variance-authority"

const wrapper = cva(
  [
    "w-full rounded-[min(var(--radius-xl),16px)] bg-bg-panel/40 border border-border-soft shadow-sm",
    "px-4 py-3 flex flex-col gap-2",
  ],
  {
    variants: {
      disabled: {
        true: "opacity-70",
      },
    },
  }
)

const topbar = cva(["flex items-center"])

const textarea = cva([
  "min-h-[52px] max-h-[160px] resize-none",
  "border-0 bg-transparent p-0 shadow-none",
  "text-[14.5px] leading-[1.55] text-text-primary placeholder:text-text-dim caret-primary",
  "focus-visible:ring-0 focus-visible:border-transparent",
])

const bottom = cva(["flex items-center justify-between pt-1"])

const actions = cva(["flex items-center gap-2"], {
  variants: {
    align: {
      left: "gap-2",
      right: "gap-1.5",
    },
  },
  defaultVariants: {
    align: "left",
  },
})

const button = cva(
  [
    "inline-flex items-center justify-center gap-1.5",
    "select-none rounded-md transition-colors",
    "disabled:pointer-events-none disabled:opacity-50",
  ],
  {
    variants: {
      variant: {
        icon: "h-8 w-8 text-text-sub hover:bg-white/5 hover:text-foreground",
        iconRight: "h-[34px] w-[34px] text-text-dim hover:text-text-sub hover:bg-white/5",
        select: "h-8 px-2.5 text-[13px] font-medium text-text-primary hover:bg-white/5",
        action: "h-8 px-2.5 text-[13px] font-medium text-text-primary hover:bg-white/5",
      },
      active: {
        true: "",
      },
      clickable: {
        true: "",
        false: "",
      },
    },
    compoundVariants: [
      {
        variant: "iconRight",
        active: true,
        className: "text-primary hover:bg-primary/10",
      },
      {
        variant: "iconRight",
        clickable: false,
        className: "opacity-40",
      },
    ],
    defaultVariants: {
      variant: "icon",
    },
  }
)

const chevron = cva(["h-3.5 w-3.5 text-text-dim -ml-0.5 shrink-0"])

export { actions, bottom, button, chevron, textarea, topbar, wrapper }
