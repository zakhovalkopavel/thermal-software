import { LeidenfrostModel } from '../enums/leidenfrost-model.enum';

/** Gate outcome. A missing temperature means the row returned no value. */
export type LeidenfrostResult = {
  temperature_K?: number;
  model?: LeidenfrostModel;
  warnings: string[];
  reason?: string;
  noFilmStage?: boolean;
};
