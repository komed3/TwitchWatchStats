import { ChartPie, Database, LayoutGrid, Settings, Users } from 'lucide';
import { t } from './utils';


const pages = [
  { id: 'overview', label: t( 'navOverview' ), icon: LayoutGrid },
  { id: 'periods', label: t( 'navPeriods' ), icon: ChartPie },
  { id: 'streamers', label: t( 'navStreamers' ), icon: Users },
  { id: 'import-export', label: t( 'navImportExport' ), icon: Database },
  { id: 'settings', label: t( 'navSettings' ), icon: Settings }
];

const app = document.querySelector( '#app' );
if ( ! app ) throw new Error( 'Dashboard app container not found.' );


document.documentElement.lang = browser.i18n.getUILanguage();
document.title = t( 'extensionName' );
