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


  const calendars = [ ...years ].sort( ( a, b ) => a[ 0 ] - b[ 0 ] ).map( ( [ year, days ] ) => {} );


  return Panel( { title: 'calendarLabel', content: calendars.length
    ? `<div class="space-y-8">${ calendars.join( '' ) }</div>`
    : Empty( { text: t( 'calendarEmpty' ) } )
  } );
};
