import { createElement, icons } from 'lucide';
import { t } from './utils';


document.documentElement.lang = browser.i18n.getUILanguage();


const pages = [
  { id: 'overview', label: 'navOverview', icon: icons.LayoutDashboard },
  { id: 'periods', label: 'navPeriods', icon: icons.CalendarDays },
  { id: 'streamers', label: 'navStreamers', icon: icons.Users },
  { id: 'import-export', label: 'navImportExport', icon: icons.ArrowDownUp },
  { id: 'settings', label: 'navSettings', icon: icons.Settings }
];


const app = document.querySelector( '#app' );
if ( ! app ) throw new Error( 'Dashboard app container not found.' );

app.innerHTML = `
  <aside class="fixed inset-y-0 left-0 z-10 flex w-64 flex-col px-4 py-6 text-zinc-900 dark:text-zinc-100 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800">
    <a href="#overview" class="flex items-center gap-3 px-2">
      <img src="assets/tws.svg" alt="" class="size-10 shrink-0" />
      <span class="text-sm font-semibold leading-tight">Twitch Watch Stats</span>
    </a>

    <nav class="mt-10 flex flex-col gap-1" aria-label="${ t( 'sidebarNavigation' ) }">
      ${ pages.map( ( { id, label, icon } ) => `
        <a
          href="#${ id }"
          data-page="${ id }"
          class="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950 rounded-lg transition-colors"
        >
          ${ createElement( icon, { size: 20, strokeWidth: 1.8 } ).outerHTML }
          <span>${ t( label ) }</span>
        </a>
      ` ).join( '' ) }
    </nav>

    <footer class="mt-auto px-2 pt-4 border-t border-zinc-200 dark:border-zinc-800">
      <span class="block text-xs text-zinc-500 dark:text-zinc-500">${ t( 'version' ) }</span>
      <span class="block mt-1 text-xs font-medium">v${ browser.runtime.getManifest().version }</span>
    </footer>
  </aside>
`;
