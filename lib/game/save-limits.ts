// A workspace change leaves room for notices and small progress updates.
// The hard ceiling also applies when loading and after save normalization.
export const MAX_SAVE_CHARS=4_100_000;
export const WORKSPACE_SAVE_BUDGET_CHARS=MAX_SAVE_CHARS-10_000;
