import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium cursor-pointer transition-[color,background-color,border-color,filter,scale] duration-(--motion-quick) active:duration-(--motion-press) motion-reduce:transition-none focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] motion-reduce:active:scale-100 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-link",
        brand: "bg-brand-green text-navy hover:brightness-95",
        onNavy: "border border-navy-foreground/25 text-navy-foreground hover:bg-navy-foreground/10",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-input/60",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-link underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5 py-2 lg:h-9",
        xs: "h-6 gap-1 px-2 text-xs [&_svg]:size-3",
        sm: "h-10 px-4 text-xs lg:h-8",
        lg: "h-11 px-7",
        xl: "h-12 px-7 text-base font-medium",
        icon: "h-11 w-11 lg:h-9 lg:w-9",
        "icon-xs": "h-6 w-6 [&_svg]:size-3",
        "icon-sm": "h-10 w-10 lg:h-8 lg:w-8",
        "icon-lg": "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** The work this button started is still running: shows a spinner, keeps the width, ignores more presses. */
  pending?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, pending = false, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    if (pending && !asChild) {
      return (
        <button
          {...props}
          ref={ref}
          // Not "disabled", which would drop the keyboard's place on the page.
          aria-busy="true"
          aria-disabled="true"
          onClick={(event) => event.preventDefault()}
          className={cn(buttonVariants({ variant, size, className }), "pointer-events-none relative")}
        >
          <span className="inline-flex items-center gap-2 opacity-0">{children}</span>
          <span className="absolute inset-0 inline-flex items-center justify-center">
            <LoaderCircle className="size-5! animate-spin motion-reduce:animate-none" aria-hidden="true" />
          </span>
        </button>
      );
    }
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props}>
        {children}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
