import { t } from '../utils';


export const settings = () => {
  return `
    <div class="flex flex-col gap-6">
      <form class="panel">
        <h2>${ t( 'settingsOptions' ) }</h2>
      </form>
    </div>
  `;
};
