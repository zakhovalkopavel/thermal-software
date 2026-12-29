/** One minimum-film check. A missing temperature means the model returned no value. */
export type MinimumFilmCheck = {
  temperature_K?: number;
  warnings: string[];
  reason?: string;
};
