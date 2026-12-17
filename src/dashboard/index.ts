import { createElement, icons } from 'lucide';
import { t } from './utils';


document.documentElement.lang = browser.i18n.getUILanguage();


// --- const ---

const pages = [
  { id: 'overview', label: 'overview', icon: icons.LayoutDashboard },
  { id: 'periods', label: 'periods', icon: icons.ChartPie },
  { id: 'streamers', label: 'streamers', icon: icons.Users },
  { id: 'import-export', label: 'importExport', icon: icons.Database },
  { id: 'settings', label: 'settings', icon: icons.Settings }
];


// --- app ---

const app = document.querySelector( '#app' );
if ( ! app ) throw new Error( 'Dashboard app container not found.' );

app.innerHTML = `
  <div class="flex w-full h-screen overflow-hidden">
    <aside class="shrink-0 flex flex-col gap-8 w-64 px-4 py-6 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800">
      <div class="shrink-0 p-3"><img src="assets/tws.svg" class="h-10" alt="" /></div>

      <nav class="flex-1 flex flex-col gap-1">
        ${ pages.map( ( { id, label, icon } ) => `
          <a href="#${ id }" data-page="${ id }" class="flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors">
            ${ createElement( icon, { size: 20 } ).outerHTML }
            <span>${ t( label ) }</span>
          </a>
        ` ).join( '' ) }
      </nav>

      <footer class="shrink-0 mt-auto px-2 pt-4 border-t border-zinc-200 dark:border-zinc-800">
        <span class="block text-xs text-zinc-500">${ t( 'version' ) }</span>
        <span class="block mt-1 text-xs font-medium">v${ browser.runtime.getManifest().version }</span>
      </footer>
    </aside>
  </div>
`;


// --- event listener ---

const updatePage = () => {
  const page = location.hash.slice( 1 ) || 'overview';

  app.querySelectorAll( '[data-page]' ).forEach( link => {
    const active = ( link as HTMLAnchorElement ).dataset.page === page;

    link.classList.toggle( 'bg-accent', active );
    link.classList.toggle( 'text-white', active );
    link.classList.toggle( 'hover:bg-accent/30', ! active );
  } );
};

updatePage();
window.addEventListener( 'hashchange', updatePage );
