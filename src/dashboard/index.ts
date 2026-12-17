import { ChartPie, createIcons, Database, LayoutGrid, Settings, Users } from 'lucide';
import { t } from './utils';


createIcons( { icons: { ChartPie, Database, LayoutGrid, Settings, Users } } );

const pages = [ {
  id: 'overview',
  label: t( 'navOverview' ),
  icon: LayoutGrid
}, {
  id: 'periods',
  label: t( 'navPeriods' ),
  icon: ChartPie
}, {
  id: 'streamers',
  label: t( 'navStreamers' ),
  icon: Users
}, {
  id: 'import-export',
  label: t( 'navImportExport' ),
  icon: Database
}, {
  id: 'settings',
  label: t( 'navSettings' ),
  icon: Settings
} ];
