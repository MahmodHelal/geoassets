export const MAX_ASSET_NAME_LENGTH = 100;
export const MAX_CATEGORY_NAME_LENGTH = 100;
export const MAX_FULL_NAME_LENGTH = 100;
export const MAX_NOTES_LENGTH = 1000;
export const MAX_PHOTO_BYTES = 5_242_880;
export const USERNAME_PATTERN = /^[A-Za-z0-9._-]{3,30}$/;
export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 128;

export function passwordDiffersFromUsername(password: string, username: string): boolean {
  return password !== username;
}
