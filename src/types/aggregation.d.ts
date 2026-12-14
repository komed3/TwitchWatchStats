import type { PeriodStats } from './database';


export type Totals = Omit< PeriodStats, 'id' | 'period' | 'periodKey' | 'streamerId' >;

export interface Range {
  key: string;
  start: number;
  end: number;
}
