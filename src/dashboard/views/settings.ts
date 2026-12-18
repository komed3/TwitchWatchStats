import { DEFAULT_OPTIONS, OPTION_LIMITS } from '../../core/const';
import { getOptions, setOptions } from '../../core/Options';
import type { DashboardViewProps } from '../../types/dashboard';
import { t } from '../utils';


export const settings = ( { manifest, content }: DashboardViewProps ) => {

  return `
    <div class="flex flex-col gap-6">
      <form class="panel">
        <h2>${ t( 'settingsOptions' ) }</h2>
      </form>
    </div>
  `;
};
