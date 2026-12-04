import type { Fahrraeder, Reparaturauftraege } from './app';

export type EnrichedFahrraeder = Fahrraeder & {
  besitzerName: string;
};

export type EnrichedReparaturauftraege = Reparaturauftraege & {
  fahrradName: string;
};
