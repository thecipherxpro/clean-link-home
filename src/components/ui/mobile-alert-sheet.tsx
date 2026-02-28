import * as React from 'react';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetDescription,
  MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import { Button } from '@/components/ui/button';

interface MobileAlertSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  cancelLabel?: string;
  actionLabel: string;
  onAction: () => void;
  destructive?: boolean;
}

const MobileAlertSheet = ({
  open,
  onOpenChange,
  title,
  description,
  cancelLabel = 'Cancel',
  actionLabel,
  onAction,
  destructive = false,
}: MobileAlertSheetProps) => (
  <MobileSheet open={open} onOpenChange={onOpenChange}>
    <MobileSheetContent>
      <MobileSheetHeader>
        <MobileSheetTitle>{title}</MobileSheetTitle>
        {description && <MobileSheetDescription>{description}</MobileSheetDescription>}
      </MobileSheetHeader>
      <MobileSheetFooter>
        <Button
          onClick={() => {
            onAction();
            onOpenChange(false);
          }}
          variant={destructive ? 'destructive' : 'default'}
          className="w-full rounded-xl"
        >
          {actionLabel}
        </Button>
        <Button
          variant="outline"
          onClick={() => onOpenChange(false)}
          className="w-full rounded-xl"
        >
          {cancelLabel}
        </Button>
      </MobileSheetFooter>
    </MobileSheetContent>
  </MobileSheet>
);

export { MobileAlertSheet };
