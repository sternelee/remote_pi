"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * shadcn/ui Input Group (new-york), vendored.
 *
 * A container whose textarea sits above a rail of small controls
 * (`InputGroupAddon align="block-end"`). This is the shell the shadcn
 * Model Selector pattern puts a composer inside, so the model/effort menus read
 * as part of the input rather than as a separate toolbar.
 *
 * No border of its own: pi's composer is the Codex prompt, whose input surface
 * is already a filled block, so an outline would double up on it.
 *
 * Colours come from the `--pi-*` tokens: this app declares only the pi palette,
 * so shadcn's semantic classes (`bg-background`, `text-muted-foreground`) would
 * render unstyled here.
 *
 * The textarea and button are `forwardRef` because Radix's `asChild` trigger and
 * the composer's focus management both need a real DOM node to take hold of.
 */

const InputGroup = React.forwardRef<HTMLDivElement, React.ComponentProps<"div">>(
  function InputGroup({ className, ...props }, ref) {
    return (
      <div
        ref={ref}
        data-slot="input-group"
        className={cn("flex min-w-0 flex-col", className)}
        {...props}
      />
    );
  },
);

const InputGroupTextarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(function InputGroupTextarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      data-slot="input-group-textarea"
      className={cn(
        "term-input w-full min-w-0 resize-none bg-transparent px-2 py-1.5 outline-none",
        "placeholder:text-[var(--pi-codex-dim)]",
        className,
      )}
      style={{ color: "var(--pi-term-fg)", caretColor: "var(--pi-term-fg)" }}
      {...props}
    />
  );
});

const InputGroupInput = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  function InputGroupInput({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        data-slot="input-group-input"
        className={cn(
          "term-input w-full min-w-0 flex-1 bg-transparent outline-none",
          "placeholder:text-[var(--pi-codex-dim)]",
          className,
        )}
        style={{ color: "var(--pi-term-fg)", caretColor: "var(--pi-term-fg)" }}
        {...props}
      />
    );
  },
);

const InputGroupAddon = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<"div"> & {
    align?: "inline-start" | "inline-end" | "block-start" | "block-end";
  }
>(function InputGroupAddon({ className, align = "inline-start", ...props }, ref) {
  return (
    <div
      ref={ref}
      data-slot="input-group-addon"
      data-align={align}
      className={cn(
        "flex min-w-0 items-baseline gap-x-2 gap-y-0.5",
        // A block rail sits outside the textarea, separated by a hairline.
        align === "block-end" && "flex-wrap border-t px-1.5 py-1",
        align === "block-start" && "flex-wrap border-b px-1.5 py-1",
        (align === "inline-start" || align === "inline-end") && "px-1.5 py-1",
        className,
      )}
      style={
        align === "block-end" || align === "block-start"
          ? { borderColor: "var(--pi-border-soft)" }
          : undefined
      }
      {...props}
    />
  );
});

const InputGroupButton = React.forwardRef<
  HTMLButtonElement,
  React.ComponentProps<"button"> & { size?: "sm" | "icon" }
>(function InputGroupButton({ className, size = "sm", ...props }, ref) {
  return (
    <button
      ref={ref}
      data-slot="input-group-button"
      data-size={size}
      type="button"
      className={cn(
        "inline-flex min-w-0 cursor-pointer items-baseline gap-1 underline-offset-2 disabled:cursor-default disabled:opacity-50",
        size === "icon" && "shrink-0 px-1",
        className,
      )}
      {...props}
    />
  );
});

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
};
