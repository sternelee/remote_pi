"use client";

import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Check, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * shadcn/ui Dropdown Menu (new-york), vendored on top of Radix.
 *
 * Same convention as `components/ui/dialog.tsx`: the primitives are re-exported
 * with `data-slot` markers and no `animate-in`/`animate-out` utilities (this
 * project has no `tw-animate-css`), so the enter motion lives in
 * `app/globals.css` against Radix's `data-state`.
 *
 * Colours come from the `--pi-*` tokens rather than shadcn's semantic ones
 * (`bg-popover`, `text-popover-foreground`): this app declares only the pi
 * palette, so a raw shadcn class would render unstyled.
 *
 * Geometry is the chat-era shadcn one — rounded rows, a soft popover shadow, a
 * comfortable 8px rhythm. These menus are floating overlays rather than part of
 * any surface's grid, so the same shape works over the square terminal
 * scrollback and inside the rounded chat composer; only the *triggers* differ
 * between the two views (`ModelSelector`'s `variant`).
 */

/** Shared row geometry: one choice per row, highlight instead of a chevron. */
const ROW = cn(
  "relative flex min-w-0 cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 outline-none select-none",
  "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
  "data-[highlighted]:bg-[color-mix(in_srgb,var(--pi-fg)_9%,transparent)]",
);

function DropdownMenu({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) {
  return <DropdownMenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}

function DropdownMenuTrigger({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>) {
  return <DropdownMenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />;
}

function DropdownMenuGroup({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Group>) {
  return <DropdownMenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />;
}

function DropdownMenuPortal({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Portal>) {
  return <DropdownMenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />;
}

function DropdownMenuContent({
  className,
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        sideOffset={sideOffset}
        className={cn(
          "z-50 max-h-[min(24rem,var(--radix-dropdown-menu-content-available-height))] min-w-[13rem] overflow-y-auto overflow-x-hidden rounded-2xl border p-1.5 text-[13px]",
          "shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45)]",
          className,
        )}
        style={{
          background: "var(--pi-popover)",
          borderColor: "var(--pi-border)",
          color: "var(--pi-fg)",
        }}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}

function DropdownMenuItem({
  className,
  destructive,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & { destructive?: boolean }) {
  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-destructive={destructive ? "" : undefined}
      className={cn(ROW, className)}
      style={{ color: destructive ? "var(--pi-red)" : undefined }}
      {...props}
    />
  );
}

function DropdownMenuRadioGroup({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>) {
  return <DropdownMenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" {...props} />;
}

function DropdownMenuRadioItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.RadioItem>) {
  return (
    <DropdownMenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      className={cn(ROW, className)}
      {...props}
    >
      {/* The indicator slot holds its width whether or not the row is selected,
          so labels across a radio group stay aligned. Radix owns the checked
          state; reading it off props here is not possible. */}
      <span
        aria-hidden
        className="inline-flex w-4 shrink-0 items-center justify-center"
        style={{ color: "var(--pi-fg)" }}
      >
        <DropdownMenuPrimitive.ItemIndicator>
          <Check className="h-3.5 w-3.5" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.RadioItem>
  );
}

function DropdownMenuCheckboxItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem>) {
  return (
    <DropdownMenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      className={cn(ROW, className)}
      {...props}
    >
      <span
        aria-hidden
        className="inline-flex w-4 shrink-0 items-center justify-center"
        style={{ color: "var(--pi-fg)" }}
      >
        <DropdownMenuPrimitive.ItemIndicator>
          <Check className="h-3.5 w-3.5" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.CheckboxItem>
  );
}

function DropdownMenuLabel({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Label>) {
  return (
    <DropdownMenuPrimitive.Label
      data-slot="dropdown-menu-label"
      className={cn("px-2.5 py-1.5 text-[11px] font-medium tracking-wider uppercase", className)}
      style={{ color: "var(--pi-dim)" }}
      {...props}
    />
  );
}

function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("my-1.5 h-px", className)}
      style={{ background: "var(--pi-border-soft)" }}
      {...props}
    />
  );
}

function DropdownMenuShortcut({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn("ml-auto pl-3 text-[11px] tracking-wide", className)}
      style={{ color: "var(--pi-dim)" }}
      {...props}
    />
  );
}

function DropdownMenuSub({ ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Sub>) {
  return <DropdownMenuPrimitive.Sub data-slot="dropdown-menu-sub" {...props} />;
}

function DropdownMenuSubTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubTrigger>) {
  return (
    <DropdownMenuPrimitive.SubTrigger
      data-slot="dropdown-menu-sub-trigger"
      className={cn(ROW, "data-[state=open]:bg-[color-mix(in_srgb,var(--pi-fg)_9%,transparent)]", className)}
      {...props}
    >
      {children}
      <ChevronRight className="ml-auto h-3.5 w-3.5" style={{ color: "var(--pi-dim)" }} />
    </DropdownMenuPrimitive.SubTrigger>
  );
}

function DropdownMenuSubContent({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubContent>) {
  return (
    <DropdownMenuPrimitive.SubContent
      data-slot="dropdown-menu-sub-content"
      className={cn(
        "z-50 min-w-[10rem] overflow-hidden rounded-xl border p-1.5 text-[13px]",
        "shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45)]",
        className,
      )}
      style={{
        background: "var(--pi-popover)",
        borderColor: "var(--pi-border)",
        color: "var(--pi-fg)",
      }}
      {...props}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
};
