export function money(value, withSymbol = true) {
  const number = Number(value ?? 0);
  const formatted = number.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return withSymbol ? `\u20B1${formatted}` : formatted;
}

export function compactMoney(value) {
  const number = Number(value ?? 0);
  if (number >= 1000000) return `\u20B1${(number / 1000000).toFixed(1)}M`;
  if (number >= 1000) return `\u20B1${(number / 1000).toFixed(1)}k`;
  return money(number);
}

export function number(value, digits = 0) {
  return Number(value ?? 0).toLocaleString("en-PH", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function dateTime(value) {
  if (!value) return "\u2014";
  return new Date(value).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function dateOnly(value) {
  if (!value) return "\u2014";
  return new Date(value).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function timeOnly(value) {
  if (!value) return "\u2014";
  return new Date(value).toLocaleTimeString("en-PH", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function toLocalInputValue(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

export function titleCase(value) {
  if (!value) return "";
  return String(value)
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function roleLabel(role) {
  return {
    SYSTEM_ADMIN: "System Admin",
    ADMIN: "Administrator",
    STAFF: "Staff",
    CASHIER: "Cashier",
    BARISTA: "Barista",
    INVENTORY_STAFF: "Inventory Staff",
    CUSTOMER: "Customer",
  }[role] || titleCase(role);
}

export function statusTone(status) {
  const map = {
    PENDING: "warning",
    ACCEPTED: "info",
    PREPARING: "info",
    READY_FOR_PICKUP: "accent",
    COMPLETED: "success",
    CANCELLED: "danger",
    UNPAID: "neutral",
    PENDING_VERIFICATION: "warning",
    PAID: "success",
    REJECTED: "danger",
    REFUNDED: "neutral",
    LOW_STOCK: "warning",
    OUT_OF_STOCK: "danger",
  };
  return map[status] || "neutral";
}

export function initials(name) {
  if (!name) return "DC";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function downloadCsv(filename, rows, columns) {
  if (!rows?.length) return false;
  const header = columns.map((c) => `"${c.label}"`).join(",");
  const body = rows
    .map((row) =>
      columns
        .map((c) => {
          const raw = typeof c.value === "function" ? c.value(row) : row[c.key];
          const text = raw === null || raw === undefined ? "" : String(raw);
          return `"${text.replace(/"/g, '""')}"`;
        })
        .join(",")
    )
    .join("\r\n");
  const blob = new Blob([`\uFEFF${header}\r\n${body}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function percent(value, total) {
  if (!total) return 0;
  return Math.round((Number(value) / Number(total)) * 100);
}
