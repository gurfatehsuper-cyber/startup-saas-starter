export const PASSWORD_MIN_LENGTH = 12;

export function passwordRequirements(password: string) {
  return [
    { label: "At least 12 characters", met: password.length >= PASSWORD_MIN_LENGTH },
    { label: "An uppercase letter (A–Z)", met: /[A-Z]/.test(password) },
    { label: "A lowercase letter (a–z)", met: /[a-z]/.test(password) },
    { label: "A number (0–9)", met: /[0-9]/.test(password) },
    { label: "A symbol (such as !, @, or #)", met: /[^A-Za-z0-9\s]/.test(password) },
  ];
}

export function isStrongPassword(password: string) {
  return passwordRequirements(password).every((requirement) => requirement.met);
}