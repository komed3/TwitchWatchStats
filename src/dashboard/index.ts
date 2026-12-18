import { ChartPie, createElement, Database, LayoutDashboard, LoaderCircle, Settings as SettingsIcon, TvMinimalPlay, Users } from 'lucide';

import type { DashboardPage } from '../types/dashboard';
import { useDashboard } from './hooks/useDashboard';
import { t } from './utils';
import { ImportExport } from './views/ImportExport';
import { Live } from './views/Live';
import { Overview } from './views/Overview';
import { Periods } from './views/Periods';
import { Settings } from './views/Settings';
import { Streamers } from './views/Streamers';


document.documentElement.lang = browser.i18n.getUILanguage();


// --- const ---

const manifest = browser.runtime.getManifest();

const pages = [
  { id: 'overview', label: 'overview', icon: LayoutDashboard, view: Overview },
  { id: 'live', label: 'live', icon: TvMinimalPlay, view: Live },
  { id: 'periods', label: 'periods', icon: ChartPie, view: Periods },
  { id: 'streamers', label: 'streamers', icon: Users, view: Streamers },
  { id: 'importExport', label: 'importExport', icon: Database, view: ImportExport },
  { id: 'settings', label: 'settings', icon: SettingsIcon, view: Settings }
] as const satisfies DashboardPage[];


// --- app ---

const app = document.querySelector( '#app' );
if ( ! app ) throw new Error( 'Dashboard app container not found.' );

app.innerHTML = `
  <div id="site" class="flex w-full h-screen overflow-hidden bg-zinc-100 dark:bg-zinc-900">
    <aside class="shrink-0 flex flex-col gap-6 w-64 px-4 py-6 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800">
      <div class="shrink-0 p-3"><img src="assets/tws.svg" class="h-10" alt="" /></div>

      <nav class="flex-1 flex flex-col gap-1">
        ${ pages.map( ( { id, label, icon } ) => `
          <a href="#${ id }" data-page="${ id }" class="flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors">
            ${ createElement( icon, { size: 20 } ).outerHTML }
            <span>${ t( label ) }</span>
          </a>
        ` ).join( '' ) }
      </nav>

      <button data-action="refresh" class="
        group flex justify-center items-center gap-3 px-3 py-2.5 text-sm font-medium text-white
        bg-accent rounded-lg disabled:pointer-events-none disabled:opacity-60
      ">
        ${ createElement( LoaderCircle, { size: 20, class: 'hidden group-disabled:block animate-spin' } ).outerHTML }
        <span class="group-disabled:hidden leading-6">${ t( 'refresh' ) }</span>
      </button>

      <footer class="shrink-0 px-2 text-xs">
        <span class="block mb-0.5 text-zinc-500">Twitch Watch Stats</span>
        <span class="block font-medium">v${ manifest.version }</span>
      </footer>
    </aside>

    <main id="content" class="flex-1 flex flex-col gap-6 p-8 overflow-y-auto"></main>
  </div>
`;

const site = app.querySelector< HTMLElement >( '#site' )!;
const content = app.querySelector< HTMLElement >( '#content' )!;
const aside = app.querySelector< HTMLElement >( 'aside' )!;
const dashboard = useDashboard( site );


// --- event listener ---

const updatePage = () => {
  const hash = location.hash.slice( 1 ) || 'overview';
  const target = pages.find( ( { id } ) => id === hash );
  if ( ! target ) return;

  const { view, ...page } = target;
  content.innerHTML = view( { hash, manifest, dashboard, page, site, content, aside } );

  app.querySelectorAll( '[data-page]' ).forEach( link => {
    const active = ( link as HTMLAnchorElement ).dataset.page === hash;

    link.classList.toggle( 'bg-accent', active );
    link.classList.toggle( 'text-white', active );
    link.classList.toggle( 'hover:bg-accent/30', ! active );
  } );
};

dashboard.onUpdate( updatePage );
window.addEventListener( 'hashchange', updatePage );
updatePage();

void dashboard.refresh().catch( err => console.error( 'Twitch Watch Stats: Could not refresh dashboard.', err ) );
