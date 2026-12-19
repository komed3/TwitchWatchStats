import type { ViewContext } from '../../types/dashboard';
import { Heading } from '../components/Heading';


export const Overview = ( { page }: ViewContext ) => {
  return `
    <div class="flex flex-wrap justify-between items-center gap-4">
      ${ Heading( page ) }
    </div>
  `;
};
