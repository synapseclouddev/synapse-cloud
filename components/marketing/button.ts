import { cva } from "class-variance-authority";

export const button = cva(
  "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover",
        outline: "border border-border bg-transparent text-foreground hover:border-border-hover hover:bg-surface-hover",
        ghost: "text-secondary hover:bg-surface-hover hover:text-foreground",
        destructive: "border border-border text-foreground hover:border-foreground hover:bg-surface-hover",
        danger: "bg-[#dc2626] text-white hover:bg-[#b91c1c] focus-visible:ring-[#f87171]",
      },
      size: { sm: "h-8 px-3", md: "h-9 px-4", lg: "h-[42px] px-[18px] rounded-[7px]", icon: "h-8 w-8", xl: "h-12 px-6 text-base rounded-lg [&:hover_.arrow]:translate-x-1 [&_.arrow]:transition-transform [&_.arrow]:duration-200" },
    },
    defaultVariants: { variant: "default", size: "md" },
  },
);
