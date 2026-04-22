import * as React from 'react';
import { Drawer as DrawerPrimitive } from 'vaul';
import { cn } from '@/lib/utils';

const MobileSheet = ({ shouldScaleBackground = true, ...props }: React.ComponentProps<typeof DrawerPrimitive.Root>) => (
  <DrawerPrimitive.Root shouldScaleBackground={shouldScaleBackground} {...props} />
);
MobileSheet.displayName = 'MobileSheet';

const MobileSheetTrigger = DrawerPrimitive.Trigger;
const MobileSheetClose = DrawerPrimitive.Close;
const MobileSheetPortal = DrawerPrimitive.Portal;

const MobileSheetOverlay = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DrawerPrimitive.Overlay ref={ref} className={cn('fixed inset-0 z-50 bg-black/60', className)} {...props} />
));
MobileSheetOverlay.displayName = 'MobileSheetOverlay';

const MobileSheetContent = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <MobileSheetPortal>
    <MobileSheetOverlay />
    <DrawerPrimitive.Content
      ref={ref}
      className={cn(
        'fixed inset-x-0 bottom-0 z-50 mt-24 flex h-auto max-h-[min(92dvh,48rem)] flex-col rounded-t-3xl border-t bg-background',
        className,
      )}
      {...props}
    >
      {/* Drag handle */}
      <div className="mx-auto mt-3 mb-1 h-1.5 w-10 shrink-0 rounded-full bg-muted-foreground/20" />
      {children}
    </DrawerPrimitive.Content>
  </MobileSheetPortal>
));
MobileSheetContent.displayName = 'MobileSheetContent';

const MobileSheetHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('px-5 pb-2 pt-1', className)} {...props} />
);
MobileSheetHeader.displayName = 'MobileSheetHeader';

const MobileSheetFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('mt-auto flex flex-col gap-2 px-5 pb-[calc(2rem+max(env(safe-area-inset-bottom,0px),12px))] pt-2', className)} {...props} />
);
MobileSheetFooter.displayName = 'MobileSheetFooter';

const MobileSheetTitle = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DrawerPrimitive.Title ref={ref} className={cn('text-lg font-bold text-foreground', className)} {...props} />
));
MobileSheetTitle.displayName = 'MobileSheetTitle';

const MobileSheetDescription = React.forwardRef<
  React.ElementRef<typeof DrawerPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DrawerPrimitive.Description ref={ref} className={cn('text-sm text-muted-foreground', className)} {...props} />
));
MobileSheetDescription.displayName = 'MobileSheetDescription';

const MobileSheetBody = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex-1 overflow-y-auto px-5 py-2 pb-[calc(1rem+max(env(safe-area-inset-bottom,0px),8px))]', className)} {...props} />
);
MobileSheetBody.displayName = 'MobileSheetBody';

export {
  MobileSheet,
  MobileSheetTrigger,
  MobileSheetClose,
  MobileSheetPortal,
  MobileSheetOverlay,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetFooter,
  MobileSheetTitle,
  MobileSheetDescription,
  MobileSheetBody,
};
