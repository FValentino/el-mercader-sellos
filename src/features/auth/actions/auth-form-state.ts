export interface AuthFormState {
  error: string | null;
  success: string | null;
}

export const INITIAL_AUTH_FORM_STATE: AuthFormState = {
  error: null,
  success: null,
};
