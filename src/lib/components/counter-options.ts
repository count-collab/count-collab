export const counterModeOptions = [
  ["increment_only", "Increment only", "Count up, one at a time.", "add-outline"],
  ["decrement_only", "Decrement only", "Count down, one at a time.", "remove-outline"],
  ["both", "Both", "Count up and down.", "swap-vertical-outline"],
] as const;

export const visibilityOptions = [
  ["public", "Public", "Anyone can view and count.", "globe-outline"],
  ["public_readonly", "Read-only", "Anyone can view. Only members can count.", "eye-outline"],
  ["private", "Private", "Only people you invite or share a link with.", "lock-closed-outline"],
] as const;
