import type { DashboardData, OverviewStats, PeriodStats, PeriodType, StreamerStats } from '../../types/dashboard';
import type { DailyStats, Streamer } from '../../types/database';


export const useStats = () => {
  let streamers: Streamer[] = [], streamerStats: StreamerStats[] = [];
  let dailyStats: DailyStats[] = [];

  const update = ( data: DashboardData ) => {
    const unique = new Map< string, DailyStats >(), stats = new Map< number, StreamerStats >();
    streamers = data.streamers;

    data.dailyStats.forEach( stat => {
      const key = `${ stat.date }:${ stat.streamerId }`;
      if ( ! unique.has( key ) ) unique.set( key, stat );
    } );

    streamers.forEach( streamer => stats.set( streamer.id, {
      streamer, watchTime: 0, days: 0, averagePerDay: 0, maxDay: 0, percentage: 0
    } ) );

    ( dailyStats = [ ...unique.values() ] ).forEach( ( { streamerId, watchTime } ) => {
      const stat = stats.get( streamerId );
      if ( ! stat || watchTime <= 0 ) return;

      stat.watchTime += watchTime, stat.days++;
      stat.maxDay = Math.max( stat.maxDay, watchTime );
    } );

    const total = [ ...stats.values() ].reduce( ( sum, stat ) => sum + stat.watchTime, 0 );

    streamerStats = [ ...stats.values() ].map( stat => ( { ...stat,
      averagePerDay: stat.watchTime / stat.days || 0, percentage: total ? stat.watchTime / total * 100 : 0
    } ) );
  };

  const periods = ( type: PeriodType, from = '', to = '' ) : PeriodStats[] => {
    const result = new Map< string, { watchTime: number, days: Set< string >, streamers: Set< number >, maxDay: number } >();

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

      const stat = result.get( key ) ?? { watchTime: 0, days: new Set< string >(), streamers: new Set< number >(), maxDay: 0 };
      stat.watchTime += watchTime, stat.days.add( date ), stat.streamers.add( streamerId );
      stat.maxDay = Math.max( stat.maxDay, watchTime ), result.set( key, stat );
    } );

    return [ ...result ].map( ( [ period, stat ] ) => ( {
      period, watchTime: stat.watchTime, days: stat.days.size, averagePerDay: stat.watchTime / stat.days.size || 0,
      maxDay: stat.maxDay, streamers: stat.streamers.size, averagePerStreamer: stat.watchTime / stat.streamers.size || 0
    } ) );
  };

  const overview = ( year: number ) : OverviewStats => {
    const daily = new Map< string, { watchTime: number, streamers: Set< number > } >();
    const stats = new Map< number, StreamerStats >();

    streamers.forEach( streamer => stats.set( streamer.id, {
      streamer, watchTime: 0, days: 0, averagePerDay: 0, maxDay: 0, percentage: 0
    } ) );

    dailyStats.forEach( ( { date, streamerId, watchTime } ) => {
      if ( ! date.startsWith( `${ year }-` ) || watchTime <= 0 ) return;

      const day = daily.get( date ) ?? { watchTime: 0, streamers: new Set< number >() };
      day.watchTime += watchTime, day.streamers.add( streamerId );
      daily.set( date, day );

      const stat = stats.get( streamerId );
      if ( ! stat ) return;

      stat.watchTime += watchTime, stat.days++;
      stat.maxDay = Math.max( stat.maxDay, watchTime );
    } );

    const total = [ ...daily.values() ].reduce( ( sum, day ) => sum + day.watchTime, 0 );
    const rows = [ ...stats.values() ].filter( stat => stat.watchTime ).map( stat => ( { ...stat,
      averagePerDay: stat.watchTime / stat.days, percentage: total ? stat.watchTime / total * 100 : 0
    } ) );

    const dailyRows = [ ...daily ].sort( ( a, b ) => a[ 0 ].localeCompare( b[ 0 ] ) ).map(
      ( [ date, day ] ) => ( {
        date, watchTime: day.watchTime, streamers: day.streamers.size,
        averagePerStreamer: day.watchTime / day.streamers.size
      } )
    );

    return {
      watchTime: total, days: daily.size, averagePerDay: total / daily.size || 0, daily: dailyRows,
      maxDay: Math.max( 0, ...dailyRows.map( day => day.watchTime ) ),
      streamers: rows.sort( ( a, b ) => b.watchTime - a.watchTime )
    };
  };

  return { update, streamers: () => streamerStats, periods, overview };
};
