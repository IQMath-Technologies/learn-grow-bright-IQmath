import { Toaster as Sonner } from "sonner";

import { useIsMobile } from "@/hooks/use-mobile";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const phone = useIsMobile();
  return (
    <Sonner
      className="toaster group"
      // At the top on a phone: the bottom belongs to the menu bar, the main button and the pop-ups.
      position={phone ? "top-center" : "bottom-right"}
      mobileOffset={{ top: "calc(4.5rem + env(safe-area-inset-top))", left: "1rem", right: "1rem" }}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:rounded-2xl! group-[.toaster]:border-border! group-[.toaster]:bg-popup! group-[.toaster]:text-sm! group-[.toaster]:text-foreground! group-[.toaster]:shadow-lift!",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:min-h-9! group-[.toast]:rounded-full! group-[.toast]:bg-secondary! group-[.toast]:px-4! group-[.toast]:font-medium! group-[.toast]:text-navy!",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
