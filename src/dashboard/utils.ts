import type { PeriodType } from '../types/dashboard';


export const t = ( key: string, sub?: string | string[] ) => browser.i18n.getMessage( key, sub ) || key;

export const escapeHTML = ( value: string ) => value.replace( /[&<>"']/g, char => ( {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
} )[ char ]! );

export const formatNumber = ( value: number, digits = 0 ) => Intl.NumberFormat( undefined, {
  minimumFractionDigits: digits, maximumFractionDigits: digits
} ).format( value );

export const formatDate = ( value: number, options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' } ) =>
  Intl.DateTimeFormat( undefined, options ).format( value );

export const formatDuration = ( value: number, partLength = 2 ) => {
  const seconds = Math.max( 0, Math.floor( value / 1000 ) );
  const units: Array< [ number, string, string ] > = [
    [ Math.floor( seconds / 86400 ), 'durationDay', 'durationDays' ],
    [ Math.floor( seconds % 86400 / 3600 ), 'durationHour', 'durationHours' ],
    [ Math.floor( seconds % 3600 / 60 ), 'durationMinute', 'durationMinutes' ]
  ];

  if ( seconds < 60 ) units.push( [ seconds % 60, 'durationSecond', 'durationSeconds' ] );

  const parts = units.filter( ( [ count ] ) => count > 0 ).slice( 0, partLength ).map(
    ( [ c, singular, plural ] ) => t( c === 1 ? singular : plural, String( c ) )
  );

  return parts.join( ', ' ) || t( 'durationSeconds', '0' );
};

export const formatPeriod = ( value: string, type: PeriodType ) => {
  const [ year, month, day ] = value.split( '-' ).map( Number );
  const date = new Date( year, month - 1, day );

  switch ( type ) {
    default: return formatDate( date.getTime() );
    case 'year': return String( year );
    case 'month': return Intl.DateTimeFormat( undefined, { month: 'short', year: 'numeric' } ).format( date );

    case 'week':
      const thursday = new Date( Date.UTC( year, month - 1, day ) );
      thursday.setUTCDate( thursday.getUTCDate() + 4 - ( thursday.getUTCDay() || 7 ) );

      const weekYear = thursday.getUTCFullYear(), firstThursday = new Date( Date.UTC( weekYear, 0, 4 ) );
      const week = Math.ceil( ( ( thursday.getTime() - firstThursday.getTime() ) / 86400000 +
        ( firstThursday.getUTCDay() || 7 ) ) / 7 );

      return `KW ${ week } / ${ weekYear }`;
  }
};
