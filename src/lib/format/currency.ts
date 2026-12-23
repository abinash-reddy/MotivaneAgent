/**
 * Indian currency formatting utilities.
 * Uses Indian numbering system (lakhs, crores, commas as ##,##,###).
 */

export function formatINR(amount: number | null | undefined, options?: { compact?: boolean }): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return "Not available";
  }
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";

  if (options?.compact) {
    if (abs >= 1_00_00_000) {
      const val = abs / 1_00_00_000;
      const formatted = val % 1 === 0 ? val.toFixed(0) : Number(val.toFixed(2)).toString();
      return `${sign}₹${formatted} crore`;
    }
    if (abs >= 1_00_000) {
      const val = abs / 1_00_000;
      const formatted = val % 1 === 0 ? val.toFixed(0) : Number(val.toFixed(2)).toString();
      return `${sign}₹${formatted} lakh`;
    }
  }

  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}

export function formatPriceCompact(amount: number | null | undefined): string {
  return formatINR(amount, { compact: true });
}

export function formatNumberIN(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "Not available";
  }
  return value.toLocaleString("en-IN");
}

/**
 * Prevents CSV formula injection by prefixing cells that start with =, +, -, or @
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(headers: string[], rows: Array<Array<string | number | boolean | null | undefined>>): string {
  const headerLine = headers.map(escapeCsvCell).join(",");
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(","));
  return [headerLine, ...bodyLines].join("\n");
}

/**
 * Minimal browser-safe RFC 4180 CSV parser.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        currentRow.push(currentField.trim());
        currentField = "";
      } else if (ch === "\r" && next === "\n") {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = "";
        i++;
      } else if (ch === "\n" || ch === "\r") {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = "";
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    rows.push(currentRow);
  }

  return rows.filter((r) => r.some((cell) => cell.length > 0));
}
