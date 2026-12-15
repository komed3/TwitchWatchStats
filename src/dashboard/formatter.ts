export const numberFormat = new Intl.NumberFormat( 'en-US' );
export const number = ( value: number ) : string => numberFormat.format( Math.round( value ) );

export const duration = ( value: number ) : string => {
  const m = Math.round( value / 60000 ), h = Math.floor( m / 60 ), rest = m % 60;

  if ( h >= 48 ) return `${ number( Math.floor( h / 24 ) ) } d ${ h % 24 } h`;
  if ( h ) return `${ number( h ) } h ${ rest } min`;
  return `${ number( m ) } min`;
}

export const escape = ( value: unknown ) : string => String( value ?? '' ).replace( /[&<>"']/g, c => ( {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ c ]! ) );
