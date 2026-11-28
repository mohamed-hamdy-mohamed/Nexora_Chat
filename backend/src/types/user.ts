export type UserRole = "admin" | "user";

export interface IUser {
  username: string;
  usernameLower: string;
  email: string;
  password: string;
  message?: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export type PublicUser = {
  id: string;
  username: string;
  email: string;
  role: UserRole;
};

export type UserSearchResult = {
  id: string;
  username: string;
  createdAt: string;
};
