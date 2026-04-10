export const getIST = (): Date => {
  const utc = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000; // IST is UTC+5:30
  return new Date(utc.getTime() + istOffset);
};

export const formatDateForSheet = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const formatTimeIST = (date: Date = new Date()): string => {
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  const hours = String(ist.getUTCHours()).padStart(2, '0');
  const minutes = String(ist.getUTCMinutes()).padStart(2, '0');
  const seconds = String(ist.getUTCSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
};

export const getLast24Hours = (): { from: Date; to: Date } => {
  const to = new Date();
  const from = new Date(to.getTime() - 24 * 60 * 60 * 1000);
  return { from, to };
};

export const isoStringToDate = (isoString: string): Date => {
  return new Date(isoString);
};

export const dateToISO = (date: Date): string => {
  return date.toISOString();
};

export const getSheetNameForToday = (): string => {
  return formatDateForSheet(new Date());
};
