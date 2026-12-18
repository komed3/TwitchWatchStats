import { Download, Upload, createElement } from 'lucide';

import { exportDb, importDb } from '../../core/Database';
import type { ViewContext } from '../../types/dashboard';
import { Heading } from '../components/Heading';
import { Panel } from '../components/Panel';
import { t } from '../utils';


export const ImportExport = ( { content }: ViewContext ) => {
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

  return ``;
};
