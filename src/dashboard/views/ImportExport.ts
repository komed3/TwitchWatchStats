import { Download, Upload } from 'lucide';

import { exportDb, importDb } from '../../core/Database';
import type { ViewContext } from '../../types/dashboard';
import { Button } from '../components/Button';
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
        button.disabled = true;

        try {
          const blob = new Blob( [ JSON.stringify( await exportDb() ) ], { type: 'application/json' } );
          const url = URL.createObjectURL( blob ), link = document.createElement( 'a' );

          link.href = url;
          link.download = `twitch-watch-stats-${ new Date().toISOString().slice( 0, 10 ) }.json`;
          link.click();

          URL.revokeObjectURL( url );
        } finally { button.disabled = false }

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

    const button = content.querySelector< HTMLButtonElement >( '[data-action="import"]' )!;
    button.disabled = true;

    try {
      await importDb( JSON.parse( await file.text() ) );
      await dashboard.refresh();
      alert( t( 'importSuccess' ) );
    } catch ( err ) {
      console.error( 'Twitch Watch Stats: Could not import database.', err );
      alert( t( 'importError' ) );
    } finally {
      button.disabled = false;
    }
  };


  return `
    ${ Heading( page ) }

    ${ Panel( { title: 'exportTitle', content: `
      <p class="-mt-2 mb-8 text-sm">${ t( 'exportDescription' ) }</p>
      ${ Button( { action: 'export', text: t( 'exportButton' ), icon: Download } ) }
    ` } ) }

    ${ Panel( { title: 'importTitle', content: `
      <p class="-mt-2 mb-8 text-sm">${ t( 'importDescription' ) }</p>
      <input id="import-file" type="file" accept=".json,application/json" class="hidden" />
      ${ Button( { action: 'import', text: t( 'importButton' ), icon: Upload } ) }
    ` } ) }
  `;
};
