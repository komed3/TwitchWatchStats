import type { ViewContext } from '../../types/dashboard';
import { Heading } from '../components/Heading';


export const Overview = ( ctx: ViewContext, selectedYear?: number ) => {
  const { dashboard, page, content } = ctx, years = [ ...new Set( dashboard.dailyStats.map(
    ( { date } ) => Number( date.slice( 0, 4 ) ) ) ) ].sort( ( a, b ) => b - a );

  const year = selectedYear ?? years[ 0 ] ?? new Date().getFullYear();
  const stats = dashboard.stats.overview( year );


  return `
    <div class="flex flex-wrap justify-between items-center gap-4">
      ${ Heading( page ) }
    </div>
  `;
};
