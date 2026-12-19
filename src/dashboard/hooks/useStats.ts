import type { OverviewStats, PeriodStats, PeriodType, StreamerStats } from '../../types/dashboard';
import type { Streamer } from '../../types/database';


export const useStats = () => {
  let streamers: Streamer[] = [], streamerStats: StreamerStats[] = [], totalWatchTime = 0;
  let dailyStats: { date: string; streamerId: number; watchTime: number }[] = [];
};
