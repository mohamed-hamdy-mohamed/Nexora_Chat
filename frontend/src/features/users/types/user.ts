/** Matches `GET /users/search` user objects: `id` and `username` only. */
export type UserSearchResult = {
  id: string;
  username: string;
  createdAt: string;
};

/** Body returned by `GET /users/search`. */
export type UserSearchResponse = {
  users: UserSearchResult[];
};
