"use client";

/** دکمه‌ی چاپ صفحه. */
export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="btn-primary rounded-xl px-4 py-2 text-xs font-bold print:hidden"
    >
      چاپ / ذخیره به PDF
    </button>
  );
}
