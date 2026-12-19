import type { DailyStats } from '../../types/database';
import { Empty } from './Empty';
import { Panel } from './Panel';
import { formatDate, formatDuration, t } from '../utils';


interface CalendarProps {
  dailyStats: DailyStats[];
}


export const Calendar = ( { dailyStats }: CalendarProps ) => {
  const years = new Map< number, Map< string, number > >();

  dailyStats.forEach( ( { date, watchTime } ) => {
    const year = Number( date.slice( 0, 4 ) );
    const days = years.get( year ) ?? new Map< string, number >();

    days.set( date, ( days.get( date ) ?? 0 ) + watchTime );
    years.set( year, days );
  } );


  const calendars = [ ...years ].sort( ( a, b ) => a[ 0 ] - b[ 0 ] ).map( ( [ year, days ] ) => {
    const today = new Date(), lastDay = year === today.getFullYear() ? today : new Date( year, 11, 31 );

    const start = new Date( year, 0, 1 );
    start.setDate( start.getDate() - ( start.getDay() + 6 ) % 7 );

    const end = new Date( lastDay );
    end.setDate( end.getDate() + 6 - ( end.getDay() + 6 ) % 7 );

    const utc = ( date: Date ) => Date.UTC( date.getFullYear(), date.getMonth(), date.getDate() );
    const weeks = Math.round( ( utc( end ) - utc( start ) ) / 604800000 ) + 1;
    const max = Math.max( 0, ...days.values() );

    const months = Array.from( { length: weeks }, () => '' );

    for ( let month = 0; month < 12; month++ ) {
      const date = new Date( year, month, 1 );
      if ( date > lastDay ) break;

      const week = Math.floor( ( utc( date ) - utc( start ) ) / 604800000 );
      months[ week ] = formatDate( date.getTime(), { month: 'short' } );
    }
  } );


  return Panel( { title: 'calendarLabel', content: calendars.length
    ? `<div class="space-y-8">${ calendars.join( '' ) }</div>`
    : Empty( { text: t( 'calendarEmpty' ) } )
  } );
};
