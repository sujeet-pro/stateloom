/**
 * Options for `toAngularSignal`.
 *
 * @typeParam T - The type of the signal value.
 */
export type ToAngularSignalOptions<T> = {
  /**
   * Custom equality function for the Angular signal.
   *
   * When provided, the Angular signal only updates when this function
   * returns `false` for the previous and next values.
   * Defaults to `Object.is`.
   *
   * @param a - The current value.
   * @param b - The candidate new value.
   * @returns `true` if the values should be considered equal.
   */
  readonly equal?: (a: T, b: T) => boolean;
};

/**
 * Options for `injectStore`.
 *
 * @typeParam U - The type of the selected value.
 */
export type InjectStoreOptions<U> = {
  /**
   * Custom equality function for the Angular signal.
   *
   * When provided, the Angular signal only updates when this function
   * returns `false` for the previous and next selected values.
   * Defaults to `Object.is`.
   *
   * @param a - The current selected value.
   * @param b - The candidate new selected value.
   * @returns `true` if the values should be considered equal.
   */
  readonly equal?: (a: U, b: U) => boolean;
};
