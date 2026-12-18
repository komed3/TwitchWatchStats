export const t = ( key: string, sub?: string | string[] ) => browser.i18n.getMessage( key, sub ) || key;

export const formatDuration = ( value: number ) => {
  const seconds = Math.max( 0, Math.floor( value / 1000 ) );
  const units: Array< [ number, string, string ] > = [
    [ Math.floor( seconds / 86400 ), 'durationDay', 'durationDays' ],
    [ Math.floor( seconds % 86400 / 3600 ), 'durationHour', 'durationHours' ],
    [ Math.floor( seconds % 3600 / 60 ), 'durationMinute', 'durationMinutes' ],
    [ seconds % 60, 'durationSecond', 'durationSeconds' ]
  ];
};
