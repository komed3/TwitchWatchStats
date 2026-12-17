// scripts/build.mjs

import { build } from 'esbuild';
import { copyFile, mkdir, rm } from 'node:fs/promises';


const root = process.cwd();
const dist = `${ root }/dist`;


await rm( dist, { recursive: true, force: true } );
await mkdir( `${ dist }/assets`, { recursive: true } );
await mkdir( `${ dist }/_locales/en`, { recursive: true } );
await mkdir( `${ dist }/_locales/de`, { recursive: true } );


await build( {
  entryPoints: {
    background: 'src/scripts/background.ts',
    content: 'src/scripts/content.ts',
    dashboard: 'src/dashboard/index.ts'
  },
  outdir: dist,
  bundle: true,
  treeShaking: true,
  format: 'iife',
  platform: 'browser',
  target: 'firefox140',
  minify: true
} );


await copyFile( `${ root }/manifest.json`, `${ dist }/manifest.json` );
await copyFile( `${ root }/src/dashboard/index.html`, `${ dist }/dashboard.html` );
await copyFile( `${ root }/src/dashboard/index.css`, `${ dist }/dashboard.css` );

await copyFile( `${ root }/assets/tws.svg`, `${ dist }/assets/tws.svg` );
await copyFile( `${ root }/assets/tws.png`, `${ dist }/assets/tws.png` );

await copyFile( `${ root }/locales/en.json`, `${ dist }/_locales/en/messages.json` );
await copyFile( `${ root }/locales/de.json`, `${ dist }/_locales/de/messages.json` );

console.log( 'Build completed.' );
