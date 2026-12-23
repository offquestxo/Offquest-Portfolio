/** Every demo module exports `mount`: it fills the slot and returns what to do when the slot closes. */
export type Mount = (body: HTMLElement) => () => void;
