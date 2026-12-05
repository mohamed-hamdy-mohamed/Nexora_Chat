/** Matches `GET /users/search` user objects. */
export type UserSearchResult = {
  id: string;
  username: string;
  createdAt: string;
  avatarUrl: string | null;
};

/** Body returned by `GET /users/search`. */
export type UserSearchResponse = {
  users: UserSearchResult[];
};
