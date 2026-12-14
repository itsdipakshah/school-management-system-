import React from "react"
import { ArrowRight } from "lucide-react"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

export function InteractiveHoverButton({
  children,
  className,
  asChild = false,
  ...props
}) {
  const child = asChild ? React.Children.only(children) : null
  const label = child ? child.props.children : children
  const buttonClassName = cn(
    "group bg-background relative w-auto cursor-pointer overflow-hidden rounded-full border p-2 px-6 text-center font-semibold",
    className
  )

  const content = (
    <>
      <div className="flex items-center justify-center gap-2">
        <div className="bg-primary h-2 w-2 rounded-full transition-all duration-300 group-hover:scale-[100.8]"></div>
        <span className="inline-block transition-all duration-300 group-hover:translate-x-12 group-hover:opacity-0">
          {label}
        </span>
      </div>
      <div className="text-primary-foreground absolute top-0 z-10 flex h-full w-full translate-x-12 items-center justify-center gap-2 opacity-0 transition-all duration-300 group-hover:-translate-x-5 group-hover:opacity-100">
        <span>{label}</span>
        <ArrowRight />
      </div>
    </>
  )

  if (asChild) {
    return (
      <Slot.Root className={buttonClassName} {...props}>
        {React.cloneElement(child, {}, content)}
      </Slot.Root>
    )
  }

  return (
    <button
      className={buttonClassName}
      {...props}
    >
      {content}
    </button>
  );
}
