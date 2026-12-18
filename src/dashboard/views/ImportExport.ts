import { Download, Upload, createElement } from 'lucide';

import { exportDb, importDb } from '../../core/Database';
import type { ViewContext } from '../../types/dashboard';
import { Heading } from '../components/Heading';
import { Panel } from '../components/Panel';
import { t } from '../utils';


export const ImportExport = ( { dashboard, page, content }: ViewContext ) => {
  content.onclick = async e => {
    if ( ! ( e.target instanceof Element ) ) return;

    const button = e.target.closest< HTMLButtonElement >( '[data-action]' );
    if ( ! button ) return;

    switch ( button.dataset.action ) {
      case 'export':
        const blob = new Blob( [ JSON.stringify( await exportDb(), null, 2 ) ], { type: 'application/json' } );
        const url = URL.createObjectURL( blob ), link = document.createElement( 'a' );

        link.href = url;
        link.download = `twitch-watch-stats-${ new Date().toISOString().slice( 0, 10 ) }.json`;
        link.click();

        URL.revokeObjectURL( url );
        break;

      case 'import':
        content.querySelector< HTMLInputElement >( '#import-file' )?.click();
        break;
    }
  };

  content.onchange = async e => {
    if ( ! ( e.target instanceof HTMLInputElement ) || e.target.id !== 'import-file' ) return;

    const file = e.target.files?.[ 0 ]; e.target.value = '';
    if ( ! file || ! confirm( t( 'importConfirm' ) ) ) return;

    try {
      await importDb( JSON.parse( await file.text() ) );
      await dashboard.refresh();
      alert( t( 'importSuccess' ) );
    } catch ( err ) {
      console.error( 'Twitch Watch Stats: Could not import database.', err );
      alert( t( 'importError' ) );
    }
  };

  return `
    ${ Heading( page ) }

    ${ Panel( { title: 'exportTitle', content: `
      <p class="mt-2 mb-8">${ t( 'exportDescription' ) }</p>
      <button data-action="export" class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-accent rounded-md">
        ${ createElement( Download, { size: 18 } ).outerHTML }
        ${ t( 'exportButton' ) }
      </button>
    ` } ) }

    ${ Panel( { title: 'importTitle', content: `
      <p class="mt-2 mb-8">${ t( 'importDescription' ) }</p>
      <input id="import-file" type="file" accept=".json,application/json" class="hidden" />
      <button data-action="import" class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-accent rounded-md">
        ${ createElement( Upload, { size: 18 } ).outerHTML }
        ${ t( 'importButton' ) }
      </button>
    ` } ) }
  `;
};
