import { DEFAULT_OPTIONS, OPTION_LIMITS } from '../../core/const';
import { getOptions, setOptions } from '../../core/Options';
import type { DashboardViewProps } from '../../types/dashboard';
import { t } from '../utils';


export const settings = ( { manifest, content }: DashboardViewProps ) => {
  const fields = Object.keys( DEFAULT_OPTIONS ) as ( keyof typeof DEFAULT_OPTIONS )[];
  const status = content.querySelector< HTMLOutputElement >( '#settings-status' )!;

  content.onsubmit = async e => {
    if ( ! ( e.target instanceof HTMLFormElement ) ) return;
    e.preventDefault();

    const form = e.target;
    const update = Object.fromEntries( fields.map( key => [
      key, Number( ( form.elements.namedItem( key ) as HTMLInputElement ).value ) * 1000
    ] ) );

    try {
      await setOptions( update );
      status.textContent = t( 'settingsSaved' );
    } catch ( err ) {
      console.error( 'Twitch Watch Stats: Could not save settings.', err );
      status.textContent = t( 'settingsSaveError' );
    }
  };

  void getOptions().then( options => fields.forEach( key => {
    const input = content.querySelector< HTMLInputElement >( `[name="${ key }"]` );
    if ( input ) input.value = String( options[ key ] / 1000 );
  } ) ).catch( err => console.error( 'Twitch Watch Stats: Could not load settings.', err ) );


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
