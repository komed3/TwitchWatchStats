// scripts/build.mjs

import { build } from 'esbuild';
import { copyFile, mkdir, rm } from 'node:fs/promises';


const root = process.cwd();
const dist = `${ root }/dist`;


await rm( dist, { recursive: true, force: true } );
await mkdir( `${ dist }/assets`, { recursive: true } );


await build( {
  entryPoints: {
    background: 'src/scripts/background.ts',
    content: 'src/scripts/content.ts',
    dashboard: 'src/dashboard/dashboard.ts'
  },
  outdir: dist,
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'firefox140',
  minify: true
} );


const files = [ 'manifest.json', 'src/dashboard/index.html', 'src/dashboard/dashboard.css', 'assets/tws.svg', 'assets/tws.png' ];
for ( const file of files ) await copyFile( `${ root }/${ file }`, `${ dist }/${ file }` );

console.log( 'Build completed.' );
