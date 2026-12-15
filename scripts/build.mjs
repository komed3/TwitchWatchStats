// scripts/build.mjs

import { build } from 'esbuild';
import { copyFile, mkdir, rm } from 'node:fs/promises';


const root = process.cwd();
const dist = `${ root }/dist`;


await rm( dist, { recursive: true, force: true } );
await mkdir( `${ dist }/assets`, { recursive: true } );

await build( {
  entryPoints: {
    background: 'src/background/index.ts',
    content: 'src/content/index.ts',
    dashboard: 'src/dashboard/index.ts'
  },
  outdir: dist,
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'firefox140',
  sourcemap: true,
  minify: true
} );


for ( const file of [ 'manifest.json', 'dashboard.html', 'dashboard.css', 'assets/tws.svg', 'assets/tws.png' ] )
  await copyFile( `${ root }/${ file }`, `${ dist }/${ file }` );

console.log( 'Build completed.' );
