import type { PageContext } from '../../types/dashboard';
import { t } from '../utils';


export const Heading = ( { label }: PageContext ) => `
  <div class="heading">
    <h1>${ t( label ) }</h1>
    <p>${ t( `${ label }Description` ) }</p>
  </div>
`;
