import type { OverviewStats, PeriodStats, PeriodType, StreamerStats } from '../../types/dashboard';
import type { DailyStats, Streamer } from '../../types/database';


export const useStats = () => {
  let streamers: Streamer[] = [], streamerStats: StreamerStats[] = [], totalWatchTime = 0;
  let dailyStats: DailyStats[] = [];

  const update = ( data: { streamers: Streamer[]; dailyStats: DailyStats[] } ) => {
    const unique = new Map< string, DailyStats >(), stats = new Map< number, StreamerStats >();
    streamers = data.streamers;

    data.dailyStats.forEach( stat => {
      const key = `${ stat.date }:${ stat.streamerId }`;
      if ( ! unique.has( key ) ) unique.set( key, stat );
    } );

    dailyStats = [ ...unique.values() ];

    streamers.forEach( streamer => stats.set( streamer.id, {
      streamer, watchTime: 0, days: 0, averagePerDay: 0, maxDay: 0, percentage: 0
    } ) );

    totalWatchTime = 0;

    dailyStats.forEach( ( { streamerId, watchTime } ) => {
      const stat = stats.get( streamerId );
      if ( ! stat || watchTime <= 0 ) return;

      stat.watchTime += watchTime, totalWatchTime += watchTime, stat.days++;
      stat.maxDay = Math.max( stat.maxDay, watchTime );
    } );

    streamerStats = [ ...stats.values() ].map( stat => ( { ...stat,
      averagePerDay: stat.watchTime / stat.days || 0,
      percentage: totalWatchTime ? stat.watchTime / totalWatchTime * 100 : 0
    } ) );
  };
};
