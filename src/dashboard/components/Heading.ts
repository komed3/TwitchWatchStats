import type { PageContext } from '../../types/dashboard';
import { t } from '../utils';


export const Heading = ( { label }: PageContext ) => `
  <div class="heading">
    <h1 class="text-2xl font-semibold">${ t( label ) }</h1>
    <p class="text-sm text-zinc-500">${ t( `${ label }Description` ) }</p>
  </div>
`;
