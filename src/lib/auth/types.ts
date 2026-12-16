export type AuthActionState = {
  readonly status: "idle" | "error" | "success";
  readonly message?: string;
  readonly fieldErrors?: Record<string, string>;
  readonly values?: Readonly<Record<string, string>>;
};

export const INITIAL_AUTH_STATE: AuthActionState = { status: "idle" };
