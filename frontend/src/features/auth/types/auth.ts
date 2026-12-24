/** Matches backend `UserRole`. */
export type UserRole = "admin" | "user";

/** Matches backend `PublicUser`. */
export type AuthUser = {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  avatarUrl: string | null;
};

/** Body returned by `POST /auth/login` and `GET /auth/me`. */
export type AuthUserResponse = {
  user: AuthUser;
};

export type SignupRequest = {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export type LoginRequest = {
  email: string;
  password: string;
  rememberMe: boolean;
};

export type ForgetPasswordRequest = {
  email: string;
};

export type ResetPasswordRequest = {
  token: string;
  password: string;
  confirmPassword: string;
};

export type VerifyEmailRequest = {
  token: string;
};

export type ResendVerificationRequest = {
  email: string;
};

export type ChangePasswordRequest = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

/** Body returned by `POST /auth/signup`. */
export type SignupResponse = {
  message: string;
  emailVerificationRequired: boolean;
};

export type AuthFieldErrors = Readonly<Record<string, string>>;
