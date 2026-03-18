import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/src/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-2xl text-sm font-bold ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-95",
  {
    variants: {
      variant: {
        default: "bg-green-500 text-white hover:bg-green-600 border-b-4 border-green-600 active:border-b-0 active:translate-y-1",
        destructive:
          "bg-red-500 text-white hover:bg-red-600 border-b-4 border-red-600 active:border-b-0 active:translate-y-1",
        outline:
          "border-2 border-slate-200 bg-white hover:bg-slate-100 text-slate-500 border-b-4 active:border-b-2 active:translate-y-[2px]",
        secondary:
          "bg-blue-400 text-white hover:bg-blue-500 border-b-4 border-blue-500 active:border-b-0 active:translate-y-1",
        ghost: "hover:bg-slate-100 hover:text-slate-900 text-slate-500",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-12 px-4 py-2",
        sm: "h-9 rounded-xl px-3",
        lg: "h-14 rounded-2xl px-8 text-lg",
        icon: "h-12 w-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
