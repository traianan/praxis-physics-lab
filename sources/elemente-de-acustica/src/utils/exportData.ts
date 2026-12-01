export interface SimulationLogEntry {
  id: string;
  timestamp: string;
  experiment: 'Undă sonoră' | 'Bătăi acustice' | 'Intensitate dB' | 'Ecou și sonar' | 'Circuit electric';
  summary: string;
  parameters: Record<string, string | number>;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportLogsToJSON(logs: SimulationLogEntry[], filename = 'acustica_date_simulate.json'): void {
  const payload = {
    lesson: 'Elemente de acustică',
    exportedAt: new Date().toISOString(),
    totalRecords: logs.length,
    records: logs,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, filename);
}

export function exportLogsToCSV(logs: SimulationLogEntry[], filename = 'acustica_date_simulate.csv'): void {
  if (logs.length === 0) return;

  // Collect all unique parameter keys across rows
  const paramKeys = Array.from(
    new Set(logs.flatMap((entry) => Object.keys(entry.parameters)))
  );

  const headers = ['ID', 'Timestamp', 'Experiment', 'Descriere', ...paramKeys];
  const escapeCell = (val: unknown): string => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = logs.map((entry) => [
    entry.id,
    entry.timestamp,
    entry.experiment,
    entry.summary,
    ...paramKeys.map((k) => entry.parameters[k] ?? ''),
  ]);

  const csvContent =
    '\uFEFF' + // UTF-8 BOM for proper Romanian diacritics in Excel
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, filename);
}

export function exportAnyTableToCSV(
  headers: string[],
  rows: (string | number)[][],
  filename: string
): void {
  const escapeCell = (val: unknown): string => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, filename);
}

export function exportAnyObjectToJSON(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, filename);
}
