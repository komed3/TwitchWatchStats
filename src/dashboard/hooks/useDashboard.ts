import { aggregate } from '../../core/Aggregator';
import { tx } from '../../core/Database';
import type { DailyStats, Streamer, WatchInterval } from '../../types/database';


export const useDashboard = ( site: HTMLElement ) => {
  const button = site.querySelector< HTMLButtonElement >( '[data-action="refresh"]' )!;
  const listeners = new Set< () => void >();

  let streamers: Streamer[] = [], intervals: WatchInterval[] = [], dailyStats: DailyStats[] = [];
  let refreshing: Promise< void > | undefined;
};
