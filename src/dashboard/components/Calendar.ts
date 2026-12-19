import type { DailyStats } from '../../types/database';
import { formatDate, formatDuration, t } from '../utils';
import { Empty } from './Empty';
import { Panel } from './Panel';


interface CalendarProps {
  dailyStats: DailyStats[];
}


const COLORS = [ 'bg-zinc-100 dark:bg-zinc-800', 'bg-accent/25', 'bg-accent/45', 'bg-accent/70', 'bg-accent' ];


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

    const cells = Array.from( { length: weeks * 7 }, ( _, index ) => {
      const date = new Date( start );
      date.setDate( start.getDate() + Math.floor( index / 7 ) * 7 + index % 7 );

      if ( date.getFullYear() !== year || date > lastDay ) return '<span></span>';

      const key = [ year, String( date.getMonth() + 1 ).padStart( 2, '0' ), String( date.getDate() ).padStart( 2, '0' ) ].join( '-' );
      const watchTime = days.get( key ) ?? 0, level = watchTime && max ? Math.ceil( watchTime / max * 4 ) : 0;
      const label = `${ formatDate( date.getTime(), { dateStyle: 'medium' } ) }: ${ formatDuration( watchTime ) }`;

      return `<span title="${ label }" aria-label="${ label }" class="size-3 rounded-xs ${ COLORS[ level ] }"></span>`;
    } ).join( '' );

    const weekdays = [ 1, 3, 5, 0 ].map( day => {
      const date = new Date( 2024, 0, day );
      return formatDate( date.getTime(), { weekday: 'short' } );
    } );


    return `
      <div>
        <h3 class="mb-3 text-sm font-semibold">${ year }</h3>

        <div class="flex gap-3 overflow-x-auto pb-2">
          <div class="shrink-0 grid grid-rows-7 gap-1 mt-5.5 text-[10px] leading-3 text-zinc-500">
            ${ Array.from( { length: 7 }, ( _, i ) => `
              <span class="h-3">${ i % 2 ? '' : weekdays[ i / 2 ] ?? '' }</span>
            ` ).join( '' ) }
          </div>

          <div>
            <div class="grid grid-flow-col gap-1 mb-2 text-[10px] text-zinc-500" style="grid-template-columns: repeat(${ weeks }, 12px)">
              ${ months.map( month => `<span>${ month }</span>` ).join( '' ) }
            </div>

            <div class="grid grid-flow-col grid-rows-7 gap-1" style="grid-template-columns: repeat(${ weeks }, 12px)">
              ${ cells }
            </div>
          </div>
        </div>
      </div>
    `;
  } );


  return Panel( { title: 'calendarLabel', content: calendars.length
    ? `<div class="space-y-8">${ calendars.join( '' ) }</div>`
    : Empty( { text: t( 'calendarEmpty' ) } )
  } );
};
