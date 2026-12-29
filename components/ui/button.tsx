import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold transition-colors disabled:opacity-50 focus-visible:ring-2 ring-emerald-500",
  {
    variants: {
      variant: {
        default: "bg-[#05845f] text-white hover:bg-emerald-800",
        outline:
          "border border-[#dfe5e6] bg-white text-slate-700 hover:bg-slate-50",
        ghost: "text-emerald-700 hover:bg-emerald-50",
        destructive: "bg-red-700 text-white",
      },
      size: {
        default: "h-11 px-4 text-sm",
        sm: "h-9 px-3 text-[13px]",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);
export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
