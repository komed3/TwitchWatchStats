export const t = ( key: string, sub?: string | string[] ) => browser.i18n.getMessage( key, sub ) || key;

export const formatNumber = ( value: number, digits = 0 ) => Intl.NumberFormat( undefined, {
  minimumFractionDigits: digits, maximumFractionDigits: digits
} ).format( value );

export const formatDate = ( value: number, options?: Intl.DateTimeFormatOptions ) =>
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
