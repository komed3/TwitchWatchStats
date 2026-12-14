import { db } from './database';
import type { Range, Totals } from './types/aggregation';
import type { PeriodStats, Session, StatsPeriod, StreamerStats, WatchInterval } from './types/database';


const periods: StatsPeriod[] = [ 'day', 'week', 'month', 'year' ];


const dateKey = ( date: Date ) : string => [
  date.getFullYear(), String( date.getMonth() + 1 ).padStart( 2, '0' ), String( date.getDate() ).padStart( 2, '0' )
].join( '-' );


function getRange ( date: Date, period: StatsPeriod ) : Range {
  const year = date.getFullYear(), month = date.getMonth(), day = date.getDate();
  let start: Date, end: Date, key: string;

  if ( period === 'day' ) {
    start = new Date( year, month, day );
    end = new Date( year, month, day + 1 );
    key = dateKey( start );
  } else if ( period === 'week' ) {
    const monday = day - ( date.getDay() + 6 ) % 7;
    start = new Date( year, month, monday );
    end = new Date( year, month, monday + 7 );
    key = dateKey( start );
  } else if ( period === 'month' ) {
    start = new Date( year, month, 1 );
    end = new Date( year, month + 1, 1 );
    key = `${ year }-${ String( month + 1 ).padStart( 2, '0' ) }`;
  } else {
    start = new Date( year, 0, 1 );
    end = new Date( year + 1, 0, 1 );
    key = String( year );
  }

  return { key, start: start.getTime(), end: end.getTime() };
}


function getRanges ( intervals: WatchInterval[] ) : Map< StatsPeriod, Map< string, Range > > {
  const result = new Map< StatsPeriod, Map< string, Range > >();
  for ( const period of periods ) result.set( period, new Map() );

  for ( const interval of intervals ) {
    if ( interval.endedAt <= interval.startedAt ) continue;

    let date = new Date( interval.startedAt );
    date = new Date( date.getFullYear(), date.getMonth(), date.getDate() );

    while ( date.getTime() < interval.endedAt ) {
      for ( const period of periods ) {
        const range = getRange( date, period );
        result.get( period )!.set( range.key, range );
      }

      date.setDate( date.getDate() + 1 );
    }
  }

  return result;
}


function getTotals ( intervals: WatchInterval[], sessions: Map< string, Session >, range?: Range ) : Totals {
  const watched = new Map< string, number >(), sessionEnds = new Map< string, number >(), days = new Set< string >();
  let firstWatchedAt = Infinity, lastWatchedAt = -Infinity;

  for ( const { sessionId, startedAt, endedAt } of intervals ) {
    const start = Math.max( startedAt, range?.start ?? -Infinity ), end = Math.min( endedAt, range?.end ?? Infinity );
    if ( ! Number.isFinite( start ) || ! Number.isFinite( end ) || end <= start ) continue;

    watched.set( sessionId, ( watched.get( sessionId ) ?? 0 ) + end - start );
    sessionEnds.set( sessionId, Math.max( sessionEnds.get( sessionId ) ?? 0, end ) );
    firstWatchedAt = Math.min( firstWatchedAt, start );
    lastWatchedAt = Math.max( lastWatchedAt, end );

    let date = new Date( start );
    date = new Date( date.getFullYear(), date.getMonth(), date.getDate() );

    while ( date.getTime() < end ) {
      days.add( dateKey( date ) );
      date.setDate( date.getDate() + 1 );
    }
  }

  const durations = [ ...watched.values() ];
  let totalSessionDuration = 0;

  for ( const [ id ] of watched ) {
    const session = sessions.get( id );
    const start = Math.max( session?.startedAt ?? -Infinity, range?.start ?? -Infinity );
    const end = Math.min( session?.endedAt ?? sessionEnds.get( id )!, range?.end ?? Infinity );

    totalSessionDuration += Math.max( 0, end - start );
  }

  const watchTime = durations.reduce( ( sum, value ) => sum + value, 0 );
  const sessionCount = durations.length;

  return {
    watchTime, sessionCount, sessionWatchTimeSum: watchTime,
    averageWatchTime: sessionCount ? watchTime / sessionCount : 0,
    minWatchTime: sessionCount ? Math.min( ...durations ) : 0,
    maxWatchTime: sessionCount ? Math.max( ...durations ) : 0,
    totalSessionDuration, activeDays: days.size,
    averageSessionDuration: sessionCount ? totalSessionDuration / sessionCount : 0,
    firstWatchedAt: Number.isFinite( firstWatchedAt ) ? firstWatchedAt : null,
    lastWatchedAt: Number.isFinite( lastWatchedAt ) ? lastWatchedAt : null
  };
}


function groupIntervals ( intervals: WatchInterval[] ) : Map< string | null, WatchInterval[] > {
  const groups = new Map< string | null, WatchInterval[] >();
  groups.set( null, intervals );

  for ( const interval of intervals ) {
    const group = groups.get( interval.streamerId ) ?? [];
    group.push( interval );
    groups.set( interval.streamerId, group );
  }

  return groups;
}


function buildPeriodStats ( intervals: WatchInterval[], sessions: Map< string, Session > ) : PeriodStats[] {
  const result: PeriodStats[] = [];

  for ( const [ period, ranges ] of getRanges( intervals ) ) for ( const range of ranges.values() ) {
    const matching = intervals.filter( ( { startedAt, endedAt } ) => startedAt < range.end && endedAt > range.start );

      for ( const [ streamerId, group ] of groupIntervals( matching ) ) result.push( {
        id: `${ period }:${ range.key }:${ streamerId ?? '*' }`, period,
        periodKey: range.key, streamerId, ...getTotals( group, sessions, range )
      } );
    }

  return result;
}


function buildStreamerStats ( intervals: WatchInterval[], sessions: Map< string, Session > ) : StreamerStats[] {
  return [ ...groupIntervals( intervals ) ].map( ( [ streamerId, group ] ) => ( {
    id: streamerId ?? '*', streamerId, ...getTotals( group, sessions )
  } ) );
}


async function syncStats < T extends { readonly id: string } > (
  storeName: 'periodStats' | 'streamerStats', existing: T[], desired: T[]
) : Promise< void > {
  const current = new Map( existing.map( row => [ row.id, row ] ) );
  const next = new Map( desired.map( row => [ row.id, row ] ) );
  const deleted = existing.filter( row => ! next.has( row.id ) );

  const changed = desired.filter( row => {
    const prev = current.get( row.id );
    return ! prev || JSON.stringify( prev ) !== JSON.stringify( row );
  } );

  if ( ! deleted.length && ! changed.length ) return;

  await db.transaction( [ storeName ], 'readwrite', tx => {
    const store = tx.objectStore( storeName );
    let request: IDBRequest = store.count();

    for ( const { id } of deleted ) request = store.delete( id );
    for ( const row of changed ) request = store.put( row );

    return request;
  } );
}


export async function aggregateStats () : Promise< void > {
  const [ intervals, sessionRows, existingPeriods, existingStreamers ] = await Promise.all( [
    db.getWatchIntervals(), db.getSessions(), db.getPeriodStats(), db.getStreamerStats()
  ] );

  const sessions = new Map( sessionRows.map( session => [ session.id, session ] ));
  const periodStats = buildPeriodStats( intervals, sessions );
  const streamerStats = buildStreamerStats( intervals, sessions );

  await Promise.all( [
    syncStats( 'periodStats', existingPeriods, periodStats ),
    syncStats( 'streamerStats', existingStreamers, streamerStats )
  ] );
}
