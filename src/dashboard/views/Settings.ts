import { Save } from 'lucide';

import { OPTION_LIMITS } from '../../core/const';
import type { ViewContext } from '../../types/dashboard';
import type { TrackerOptions } from '../../types/options';
import { Button } from '../components/Button';
import { Heading } from '../components/Heading';
import { Panel } from '../components/Panel';
import { t } from '../utils';


export const Settings = ( { manifest, dashboard, page, content }: ViewContext ) => {
  const fields = Object.entries( OPTION_LIMITS ) as Array< [ keyof typeof OPTION_LIMITS, [ number, number ] ] >;

  content.onsubmit = async e => {
    if ( ! ( e.target instanceof HTMLFormElement ) ) return;
    e.preventDefault();

    const form = e.target;
    const button = form.querySelector< HTMLButtonElement >( '[type="submit"]' )!;
    const update = Object.fromEntries( fields.map( ( [ key ] ) => [
      key, Number( ( form.elements.namedItem( key ) as HTMLInputElement ).value ) * 1000
    ] ) ) as Partial< TrackerOptions >;

    button.disabled = true;

    try {
      await dashboard.updateOptions( update );
      content.querySelector< HTMLOutputElement >( '#settings-status' )!.textContent = t( 'settingsSaved' );
    } catch ( err ) {
      console.error( 'Twitch Watch Stats: Could not save settings.', err );
      content.querySelector< HTMLOutputElement >( '#settings-status' )!.textContent = t( 'settingsSaveError' );
    } finally {
      button.disabled = false;
    }
  };


  return `
    ${ Heading( page ) }

    ${ Panel( { tag: 'form', title: 'settingsOptions', content: `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
        ${ fields.map( ( [ key, [ min, max ] ] ) => `
          <label class="block space-y-2">
            <span class="block text-sm font-medium">${ t( key ) }</span>
            <span class="block text-xs text-zinc-500">${ t( `${ key }Info` ) }</span>

            <input
              name="${ key }" type="number" step="1" required value="${ dashboard.options[ key ] / 1000 }"
              min="${ min / 1000 }" max="${ max / 1000 }"
              class="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-md"
            />

            <span class="block text-xs text-zinc-500">
              ${ min / 1000 }…${ max / 1000 } ${ t( 'seconds' ) }
            </span>
          </label>
        ` ).join( '' ) }
      </div>

      <div class="flex justify-between items-center mt-6">
        <output id="settings-status" class="text-sm text-zinc-500"></output>
        ${ Button( { action: 'save-settings', text: t( 'settingsSave' ), type: 'submit', icon: Save } ) }
      </div>
    ` } ) }

    ${ Panel( { title: 'addonInfo', content: `
      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-sm">
        <dt class="text-zinc-500">${ t( 'addonAuthor' ) }</dt>
        <dd>${ manifest.author }</dd>

        <dt class="text-zinc-500">${ t( 'addonDeveloper' ) }</dt>
        <dd><a href="${ manifest.developer?.url }" target="_blank" rel="noreferrer" class="text-purple-700 dark:text-purple-400 hover:underline">
          ${ manifest.developer?.url }
        </a></dd>

        <dt class="text-zinc-500">${ t( 'addonRepository' ) }</dt>
        <dd><a href="${ manifest.homepage_url }" target="_blank" rel="noreferrer" class="text-purple-700 dark:text-purple-400 hover:underline">
          ${ manifest.homepage_url }
        </a></dd>

        <dt class="text-zinc-500">${ t( 'addonVersion' ) }</dt>
        <dd>${ manifest.version }</dd>
      </dl>
    ` } ) }
  `;
};
