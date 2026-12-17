import { ChartPie, createIcons, Database, LayoutGrid, Settings, Users } from 'lucide';
import { t } from './utils';


createIcons( { icons: { ChartPie, Database, LayoutGrid, Settings, Users } } );

document.documentElement.lang = browser.i18n.getUILanguage();
document.title = t( 'extensionName' );


const pages = [
  { id: 'overview', label: t( 'navOverview' ), icon: 'layout-grid' },
  { id: 'periods', label: t( 'navPeriods' ), icon: 'chart-pie' },
  { id: 'streamers', label: t( 'navStreamers' ), icon: 'users' },
  { id: 'import-export', label: t( 'navImportExport' ), icon: 'database' },
  { id: 'settings', label: t( 'navSettings' ), icon: 'settings' }
];


const app = document.querySelector( '#app' );
if ( ! app ) throw new Error( 'Dashboard app container not found.' );

app.innerHTML = `
  <aside class="fixed inset-y-0 left-0 z-10 flex flex-col w-64 px-4 py-6 bg-[--sidebar-bg] border-r border-[--border]">
    <a class="flex items-center gap-3 px-2" href="#overview" aria-label="${ t( 'extensionName' ) }">
      <img class="shrink-0 w-8 h-8" src="assets/tws.svg" alt="" />
      <span class="flex flex-col text-sm tracking-tight leading-tight">
        <span class="font-bold">Twitch</span>
        <span>Watch Stats</span>
      </span>
    </a>
  </aside>

  <main class="min-h-screen ml-64"></main>
`;
