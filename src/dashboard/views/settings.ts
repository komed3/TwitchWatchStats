import { DEFAULT_OPTIONS, OPTION_LIMITS } from '../../core/const';
import { setOptions } from '../../core/Options';
import { t } from '../utils';


export const settings = () => {
  const html = `
    <div class="panel">
      <h2>${ t( 'settings' ) }</h2>
    </div>
  `;

  return html;
};
