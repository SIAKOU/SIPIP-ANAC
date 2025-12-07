import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/shared/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default: "bg-primary-500 text-primary-foreground hover:bg-primary-600 shadow-md hover:shadow-lg",
        destructive:
          "bg-danger-500 text-danger-foreground hover:bg-danger-600 shadow-md hover:shadow-lg",
        outline:
          "border border-primary-200 bg-transparent text-primary-700 hover:bg-primary-100 dark:border-primary-800 dark:text-primary-300 dark:hover:bg-primary-900",
        secondary:
          "bg-secondary-100 text-secondary-900 hover:bg-secondary-200 dark:bg-secondary-800 dark:text-secondary-50 dark:hover:bg-secondary-700",
        ghost: "hover:bg-primary-100 dark:hover:bg-primary-800 dark:hover:text-primary-50",
        link: "text-primary-600 underline-offset-4 hover:underline dark:text-primary-400",
        success: "bg-success-500 text-success-foreground hover:bg-success-600 shadow-md hover:shadow-lg",
        warning: "bg-warning-500 text-warning-foreground hover:bg-warning-600 shadow-md hover:shadow-lg",
        info: "bg-info-500 text-info-foreground hover:bg-info-600 shadow-md hover:shadow-lg",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-lg px-8",
        icon: "h-10 w-10",
        iconSm: "h-9 w-9",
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