import { createContext, useContext, useLayoutEffect, useRef } from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";

import { cn } from "@/utils/cn";

/** box: switches the page's content. line: a second row or a filter inside a card. */
type TabsVariant = "box" | "line";

const VariantContext = createContext<TabsVariant>("box");

function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  );
}

/** Keeps the marker under the active tab; it slides when the tab changes, not when it first appears. */
function useSlidingMarker() {
  const listRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const marker = markerRef.current;
    if (!list || !marker) return;
    let current: HTMLElement | null = null;

    const place = (): void => {
      const active = list.querySelector<HTMLElement>('[role="tab"][data-state="active"]');
      marker.style.opacity = active ? "1" : "0";
      if (!active) return;
      const slides = current !== null && current !== active;
      // Resizes move it at once: only a change of tab slides.
      if (current === null || !slides) marker.style.transitionProperty = "none";
      marker.style.width = `${active.offsetWidth}px`;
      marker.style.transform = `translateX(${active.offsetLeft}px)`;
      if (slides) {
        marker.style.transitionProperty = "";
        const hiddenLeft = active.offsetLeft < list.scrollLeft;
        const hiddenRight = active.offsetLeft + active.offsetWidth > list.scrollLeft + list.clientWidth;
        if (hiddenLeft || hiddenRight) list.scrollTo({ left: active.offsetLeft - 16, behavior: "smooth" });
      }
      current = active;
    };

    place();
    const tabs = new MutationObserver(place);
    tabs.observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-state"] });
    const size = new ResizeObserver(place);
    size.observe(list);
    list.querySelectorAll('[role="tab"]').forEach((tab) => size.observe(tab));
    return () => {
      tabs.disconnect();
      size.disconnect();
    };
  }, []);

  return { listRef, markerRef };
}

function TabsList({
  className,
  variant = "box",
  children,
  ...props
}: Omit<React.ComponentProps<typeof TabsPrimitive.List>, "ref"> & { variant?: TabsVariant }) {
  const { listRef, markerRef } = useSlidingMarker();
  return (
    <VariantContext.Provider value={variant}>
      <TabsPrimitive.List
        ref={listRef}
        data-slot="tabs-list"
        className={cn(
          "relative max-w-full items-center overflow-x-auto text-muted-foreground [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          variant === "box" ? "inline-flex gap-1 self-start rounded-xl bg-muted p-1" : "flex gap-6 border-b border-border",
          className
        )}
        {...props}
      >
        <span
          ref={markerRef}
          aria-hidden
          className={cn(
            "pointer-events-none absolute left-0 transition-[transform,width] duration-200 ease-out motion-reduce:transition-none",
            variant === "box" ? "bottom-1 top-1 rounded-lg bg-card shadow-sm dark:bg-accent" : "bottom-0 h-0.5 rounded-full bg-primary"
          )}
        />
        {children}
      </TabsPrimitive.List>
    </VariantContext.Provider>
  );
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  const variant = useContext(VariantContext);
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors",
        "hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
        "disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-foreground",
        variant === "box" ? "rounded-lg px-3.5 py-1.5" : "rounded-sm py-3",
        className
      )}
      {...props}
    />
  );
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn(
        "mt-0 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:duration-200 motion-reduce:animate-none",
        className
      )}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
