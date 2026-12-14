// Every validator returns "" when the value is OK, otherwise an error message.

export function validateName(name: string): string {
  const v = name.trim();
  if (v === "") return "Please enter your name";
  if (v.length < 2) return "Name must be at least 2 characters";
  if (!/^[A-Za-z][A-Za-z .'-]*$/.test(v)) return "Name can only contain letters and spaces";
  return "";
}

export function validateEmail(email: string): string {
  const v = email.trim();
  if (v === "") return "Please enter your email";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Please enter a valid email address";
  return "";
}

export function validatePassword(password: string): string {
  if (password === "") return "Please enter your password";
  if (password.length < 6) return "Password must be at least 6 characters";
  return "";
}

export function validatePhone(phone: string): string {
  const v = phone.replace(/[\s-]/g, "");
  if (v === "") return "Please enter your phone number";
  if (!/^0\d{9}$/.test(v)) return "Phone number must be 10 digits, e.g. 0771234567";
  return "";
}

export function validateRequired(value: string, label: string): string {
  if (value.trim() === "") return "Please enter " + label;
  if (value.trim().length < 3) return label.charAt(0).toUpperCase() + label.slice(1) + " is too short";
  return "";
}

function luhnValid(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = digits.charCodeAt(i) - 48;
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
}

export function validateCardNumber(card: string): string {
  const digits = card.replace(/\s/g, "");
  if (digits === "") return "Please enter your card number";
  if (!/^\d{16}$/.test(digits)) return "Card number must be 16 digits";
  if (!luhnValid(digits)) return "Card number is not valid";
  return "";
}

export function validateExpiry(expiry: string): string {
  if (expiry.trim() === "") return "Please enter the card expiry date";
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry.trim());
  if (match === null) return "Expiry must be in MM/YY format";
  const month = parseInt(match[1], 10);
  const year = 2000 + parseInt(match[2], 10);
  if (month < 1 || month > 12) return "Expiry month must be between 01 and 12";
  const now = new Date();
  const nowYear = now.getFullYear();
  const nowMonth = now.getMonth() + 1;
  if (year < nowYear || (year === nowYear && month < nowMonth)) return "This card has expired";
  return "";
}

export function validateCvv(cvv: string): string {
  if (cvv === "") return "Please enter the CVV";
  if (!/^\d{3}$/.test(cvv)) return "CVV must be 3 digits";
  return "";
}

// Returns the first non-empty error from a list, or "".
export function firstError(errors: string[]): string {
  for (const e of errors) {
    if (e !== "") return e;
  }
  return "";
}
