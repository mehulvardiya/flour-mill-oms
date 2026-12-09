export function normalizeIndianMobileNumber(value) {
  const input = value.trim();
  if (!/^\+?[\d\s()-]+$/.test(input)) return null;

  const digits = input.replace(/\D/g, "");
  let localNumber;

  if (input.startsWith("+")) {
    if (digits.length !== 12 || !digits.startsWith("91")) return null;
    localNumber = digits.slice(2);
  } else if (digits.length === 10) {
    localNumber = digits;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    localNumber = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    localNumber = digits.slice(2);
  } else {
    return null;
  }

  return /^[6-9]\d{9}$/.test(localNumber) ? localNumber : null;
}

export function isValidIndianMobileNumber(value) {
  return normalizeIndianMobileNumber(value) !== null;
}
