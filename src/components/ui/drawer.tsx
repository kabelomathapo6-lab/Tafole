"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/** Accessible slide-over panel with native modal focus management. */
export function Drawer({ open, onClose, title, children }: DrawerProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      dialog
        .querySelector<HTMLElement>(
          "input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])",
        )
        ?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleClose() {
    onCloseRef.current();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClick={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();

        const clickedOutside =
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom;

        if (event.target === event.currentTarget && clickedOutside) {
          handleClose();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClose={() => {
        if (open) handleClose();
      }}
      className="fixed inset-y-0 right-0 m-0 h-full max-h-none w-full max-w-[420px] flex-col gap-4 overflow-y-auto border-0 bg-porcelain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-pine shadow-raised backdrop:bg-pine/40 open:flex"
    >
      <header className="flex items-center justify-between gap-3">
        <h2 id={titleId} className="font-display text-xl font-bold">
          {title}
        </h2>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-2xl text-olive hover:bg-oat"
        >
          &times;
        </button>
      </header>
      {children}
    </dialog>
  );
}