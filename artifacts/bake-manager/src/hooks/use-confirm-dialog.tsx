import { useState, useCallback } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";

interface ConfirmOptions {
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

export function useConfirmDialog() {
  const [state, setState] = useState<{
    open: boolean;
    options: ConfirmOptions;
    resolve: ((value: boolean) => void) | null;
  }>({ open: false, options: {}, resolve: null });

  const confirm = useCallback((options: ConfirmOptions = {}) => {
    return new Promise<boolean>((resolve) => {
      setState({ open: true, options, resolve });
    });
  }, []);

  const handleClose = useCallback((confirmed: boolean) => {
    state.resolve?.(confirmed);
    setState({ open: false, options: {}, resolve: null });
  }, [state.resolve]);

  const ConfirmDialog = () => (
    <AlertDialog open={state.open} onOpenChange={(open) => { if (!open) handleClose(false); }}>
      <AlertDialogContent className="rounded-lg">
        <AlertDialogHeader>
          <AlertDialogTitle>{state.options.title || "Are you sure?"}</AlertDialogTitle>
          <AlertDialogDescription>
            {state.options.description || "This action cannot be undone."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-lg" onClick={() => handleClose(false)}>
            {state.options.cancelLabel || "Cancel"}
          </AlertDialogCancel>
          <AlertDialogAction
            className={`rounded-lg ${state.options.destructive ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}`}
            onClick={() => handleClose(true)}
          >
            {state.options.confirmLabel || "Continue"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { confirm, ConfirmDialog };
}
