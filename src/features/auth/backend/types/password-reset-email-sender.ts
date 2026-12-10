
export interface PasswordResetEmailSender {
  sendPasswordResetEmail(params: {
    email: string;
    token: string;
  }): Promise<void>;
}
