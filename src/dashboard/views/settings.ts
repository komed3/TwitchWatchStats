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

      <section class="panel">
        <h2>${ t( 'addonInfo' ) }</h2>

        <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-sm">
          <dt class="text-zinc-500">${ t( 'addonAuthor' ) }</dt>
          <dd>${ manifest.author }</dd>

          <dt class="text-zinc-500">${ t( 'addonDeveloper' ) }</dt>
          <dd><a href="${ manifest.developer?.url }" target="_blank" rel="noreferrer" class="text-accent hover:underline">
            ${ manifest.developer?.url }
          </a></dd>

          <dt class="text-zinc-500">${ t( 'addonRepository' ) }</dt>
          <dd><a href="${ manifest.homepage_url }" target="_blank" rel="noreferrer" class="text-accent hover:underline">
            ${ manifest.homepage_url }
          </a></dd>

          <dt class="text-zinc-500">${ t( 'addonVersion' ) }</dt>
          <dd>${ manifest.version }</dd>
        </dl>
      </section>
    </div>
  `;
};
