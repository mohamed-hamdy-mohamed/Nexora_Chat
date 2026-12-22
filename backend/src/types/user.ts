export type UserRole = "admin" | "user";

export interface IUser {
  username: string;
  usernameLower: string;
  email: string;
  password: string;
  message?: string;
  role: UserRole;
  avatarUrl?: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PublicUser = {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  avatarUrl?: string | null;
};

export type UserSearchResult = {
  id: string;
  username: string;
  createdAt: string;
  avatarUrl?: string | null;
};
