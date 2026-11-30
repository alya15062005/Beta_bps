import { useEffect } from "react";
import { FiRotateCcw, FiSave, FiX } from "react-icons/fi";
import "./FormModal.css";

/**
 * Modal form standar untuk halaman admin (tambah/edit data).
 *
 * - `columns`: 1 atau 2 kolom field di desktop (di HP selalu 1 kolom).
 * - `error`: pesan error umum (misal dari server), tampil di atas form.
 * - `onReset`: jika diisi, tombol Reset ditampilkan.
 */
export default function FormModal({
  show,
  title,
  subtitle = "Kolom bertanda * wajib diisi",
  icon,
  onClose,
  onSubmit,
  onReset,
  saving = false,
  error = "",
  columns = 2,
  submitLabel = "Simpan Data",
  children,
}) {
  useEffect(() => {
    if (!show) return undefined;
    const handleKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [show, onClose]);

  if (!show) return null;

  return (
    <div className="fm-overlay" onClick={onClose}>
      <div
        className={`fm-dialog ${columns === 1 ? "fm-dialog-sm" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="fm-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="fm-header">
          <div className="fm-title">
            {icon && <span className="fm-icon">{icon}</span>}
            <div>
              <h2 id="fm-title">{title}</h2>
              {subtitle && <p>{renderSubtitle(subtitle)}</p>}
            </div>
          </div>
          <button type="button" className="fm-close" onClick={onClose} aria-label="Tutup">
            <FiX />
          </button>
        </div>

        <form className="fm-form" onSubmit={onSubmit} noValidate>
          {error && (
            <div className="fm-alert" role="alert">{error}</div>
          )}

          <div className={`fm-grid ${columns === 1 ? "fm-grid-1" : ""}`}>
            {children}
          </div>

          <div className="fm-actions">
            {onReset && (
              <button type="button" className="fm-btn fm-btn-reset" onClick={onReset} disabled={saving}>
                <FiRotateCcw /> Reset
              </button>
            )}
            <button type="submit" className="fm-btn fm-btn-save" disabled={saving}>
              <FiSave /> {saving ? "Menyimpan..." : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Tanda * di subtitle diberi warna merah agar sama dengan tanda wajib di label.
function renderSubtitle(text) {
  if (typeof text !== "string" || !text.includes("*")) return text;
  const [before, ...rest] = text.split("*");
  return (
    <>
      {before}<span className="fm-required-note">*</span>{rest.join("*")}
    </>
  );
}

/**
 * Satu field form dengan label, ikon, tanda wajib, dan pesan error/hint.
 * `full` membuat field memenuhi dua kolom.
 */
export function FormField({ id, label, icon, required, error, hint, full, children }) {
  return (
    <div className={`fm-field ${full ? "fm-full" : ""} ${error ? "has-error" : ""}`}>
      <label htmlFor={id}>
        {icon && <span className="fm-label-icon">{icon}</span>}
        {label}
        {required && <span className="fm-required">*</span>}
      </label>
      {children}
      {error ? (
        <small id={`${id}-error`} className="fm-error">{error}</small>
      ) : (
        hint && <small className="fm-hint">{hint}</small>
      )}
    </div>
  );
}
