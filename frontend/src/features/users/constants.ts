export const userSearchMinLength = 2;
export const userSearchMaxLength = 50;
export const userSearchDebounceMs = 350;

export function isUserSearchQuery(query: string) {
  const length = query.trim().length;
  return length >= userSearchMinLength && length <= userSearchMaxLength;
}
