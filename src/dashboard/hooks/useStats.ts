import type { DashboardData, OverviewStats, PeriodStats, PeriodType, StreamerStats } from '../../types/dashboard';
import type { DailyStats, Streamer } from '../../types/database';


interface Period {
  watchTime: number;
  days: Set< string >;
  streamers: Set< number >;
  daily: Map< string, number >;
}


export const useStats = () => {
  let streamers: Streamer[] = [], streamerStats: StreamerStats[] = [], totalWatchTime = 0;
  let dailyStats: DailyStats[] = [];

  const update = ( data: DashboardData ) => {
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

  const periods = ( type: PeriodType, from = '', to = '' ) : PeriodStats[] => {
    const result = new Map< string, Period >();

    dailyStats.forEach( ( { date, streamerId, watchTime } ) => {
      if ( watchTime <= 0 || from && date < from || to && date > to ) return;

      const [ year, month, day ] = date.split( '-' ).map( Number );
      const value = new Date( year, month - 1, day );

      if ( type === 'week' ) value.setDate( value.getDate() - ( value.getDay() + 6 ) % 7 );
      if ( type === 'month' ) value.setDate( 1 );
      if ( type === 'year' ) value.setMonth( 0, 1 );

      const key = [
        value.getFullYear(), String( value.getMonth() + 1 ).padStart( 2, '0' ),
        String( value.getDate() ).padStart( 2, '0' )
      ].join( '-' );

      const stat = result.get( key ) ?? {
        watchTime: 0, days: new Set< string >(), streamers: new Set< number >(),
        daily: new Map< string, number >()
      };

      stat.watchTime += watchTime;
      stat.days.add( date );
      stat.streamers.add( streamerId );
      stat.daily.set( date, ( stat.daily.get( date ) ?? 0 ) + watchTime );
      result.set( key, stat );
    } );

    return [ ...result ].map( ( [ period, stat ] ) => ( {
      period, watchTime: stat.watchTime, days: stat.days.size,
      averagePerDay: stat.watchTime / stat.days.size || 0,
      maxDay: Math.max( 0, ...stat.daily.values() ), streamers: stat.streamers.size,
      percentage: totalWatchTime ? stat.watchTime / totalWatchTime * 100 : 0
    } ) );
  };

  const overview = ( year: number ) : OverviewStats => {
    const daily = new Map< string, number >(), stats = new Map< number, StreamerStats >();

    streamerStats.forEach( stat => stats.set( stat.streamer.id, {
      ...stat, watchTime: 0, days: 0, averagePerDay: 0, maxDay: 0, percentage: 0
    } ) );

    dailyStats.forEach( ( { date, streamerId, watchTime } ) => {
      if ( ! date.startsWith( `${ year }-` ) || watchTime <= 0 ) return;

      daily.set( date, ( daily.get( date ) ?? 0 ) + watchTime );
      const stat = stats.get( streamerId );

      if ( stat ) {
        stat.watchTime += watchTime, stat.days++;
        stat.maxDay = Math.max( stat.maxDay, watchTime );
      }
    } );

    const total = [ ...daily.values() ].reduce( ( sum, value ) => sum + value, 0 );
    const rows = [ ...stats.values() ].filter( stat => stat.watchTime ).map( stat => ( { ...stat,
      averagePerDay: stat.watchTime / stat.days, percentage: total ? stat.watchTime / total * 100 : 0
    } ) );

    return {
      watchTime: total, days: daily.size, averagePerDay: total / daily.size || 0,
      maxDay: Math.max( 0, ...daily.values() ), streamers: rows,
      daily: [ ...daily ].sort( ( a, b ) => a[ 0 ].localeCompare( b[ 0 ] ) ).map(
        ( [ date, watchTime ] ) => ( { date, watchTime } )
      )
    };
  };

  return { update, streamers: () => streamerStats, periods, overview };
};
