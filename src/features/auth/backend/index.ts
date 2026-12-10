
export {
  getCurrentUser,
  getCurrentProfile,
} from "./dal/current-user";

export type {
  AuthenticatedUser,
} from "./dal/current-user";

export {
  login,
  logout,
} from "./services/auth.service";

export type {
  LoginInput,
  LoginResult,
} from "./services/auth.service";

export * from "./guards/require-auth";
export * from "./guards/require-role";
export * from "./guards/require-page-role";

export * from "./security";
