/** How the search field sheds AkInput's own box, which the panel already draws. */
export const FIELD_RESET = `
  [&_[data-slot=input-field]]:h-8.75 [&_[data-slot=input-field]]:rounded-none
  [&_[data-slot=input-field]]:border-0 [&_[data-slot=input-field]]:shadow-none
  [&_[data-slot=input-field]]:focus-within:ring-0
`;
