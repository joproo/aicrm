"use client";

// 공통 UI: 버튼·입력·배지·모달·토스트
import { useEffect, type ComponentProps, type ReactNode } from "react";

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

type ButtonProps = ComponentProps<"button"> & { variant?: "primary" | "accent" | "ghost" | "danger"; size?: "sm"; icon?: boolean };

export function Button({ variant, size, icon, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={cx("btn", variant, size, icon && "icon", className)} {...props} />;
}

export function Badge({ tone, title, children }: { tone: "up" | "down" | "warn" | "brand" | "neutral"; title?: string; children: ReactNode }) {
  return (
    <span className={`badge ${tone}`} title={title}>
      {children}
    </span>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cx("input", className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cx("select", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cx("textarea", className)} {...props} />;
}

export function Field({ label, required, full, children }: { label: string; required?: boolean; full?: boolean; children: ReactNode }) {
  return (
    <label className={cx("field", full && "full")}>
      <span className="field-label">
        {label} {required && <span className="req">*</span>}
      </span>
      {children}
    </label>
  );
}

type ModalProps = {
  title: string;
  onClose: () => void;
  onSubmit: () => void;
  footer: ReactNode;
  children: ReactNode;
};

export function Modal({ title, onClose, onSubmit, footer, children }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="backdrop open" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <Button variant="ghost" icon className="modal-close" aria-label="닫기" onClick={onClose}>
            ✕
          </Button>
        </div>
        <div className="modal-body">{children}</div>
        <div className="modal-foot">{footer}</div>
      </form>
    </div>
  );
}

export function Toast({ message }: { message: string }) {
  return (
    <div className={cx("toast", !!message && "show")} role="status">
      {message}
    </div>
  );
}
