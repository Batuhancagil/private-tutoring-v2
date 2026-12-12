/** Client-side mirror of validatePassword() for instant feedback (Turkish copy). */
export function passwordProblems(password: string): string[] {
  const problems: string[] = [];
  if (password.length < 8) problems.push('Şifre en az 8 karakter olmalı');
  if (!/[A-Z]/.test(password)) problems.push('Şifre en az bir büyük harf içermeli');
  if (!/[a-z]/.test(password)) problems.push('Şifre en az bir küçük harf içermeli');
  if (!/[0-9]/.test(password)) problems.push('Şifre en az bir rakam içermeli');
  return problems;
}
