/** Props aksesibilitas standar untuk input yang terhubung ke FormField. */
export const fieldA11y = (id, error) => ({
  id,
  "aria-invalid": Boolean(error),
  "aria-describedby": error ? `${id}-error` : undefined,
});

/** Hanya angka, +, -, dan spasi (untuk input nomor telepon). */
export const sanitizePhoneInput = (value) => value.replace(/[^\d+\-\s]/g, "");

/** Validasi nomor telepon/WhatsApp: 10-15 digit. Mengembalikan pesan error atau "". */
export const validatePhone = (value, label = "No. kontak") => {
  const digits = (value || "").replace(/\D/g, "");
  if (!digits) return `${label} wajib diisi`;
  if (digits.length < 10 || digits.length > 15) return `${label} harus 10-15 digit`;
  return "";
};
