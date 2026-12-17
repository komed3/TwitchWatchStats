// scripts/build.mjs

import tailwindcss from '@tailwindcss/postcss';
import { build } from 'esbuild';
import { transform } from 'lightningcss';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import postcss from 'postcss';


const root = process.cwd();
const dist = `${ root }/dist`;


console.log( '[TWS::Build] clean' );

await rm( dist, { recursive: true, force: true } );
await mkdir( `${ dist }/assets`, { recursive: true } );


console.log( '[TWS::Build] run esbuild' );

await build( {
  entryPoints: {
    background: 'src/scripts/background.ts',
    content: 'src/scripts/content.ts',
    dashboard: 'src/dashboard/index.ts'
  },
  outdir: dist,
  bundle: true,
  treeShaking: true,
  minify: true,
  platform: 'browser',
  target: 'firefox140',
  format: 'iife'
} );


console.log( '[TWS::Build] run postcss' );

const cssPath = `${ root }/src/dashboard/index.css`;
const css = await readFile( cssPath, 'utf8' );
const result = await postcss( [ tailwindcss() ] ).process( css, { from: cssPath, to: `${ dist }/dashboard.css` } );

const minified = transform( {
  filename: 'dashboard.css',
  code: Buffer.from( result.css ),
  minify: true,
  targets: { firefox: 140 << 16 }
} );

await writeFile( `${ dist }/dashboard.css`, minified.code );


console.log( '[TWS::Build] copy static files' );

await copyFile( `${ root }/manifest.json`, `${ dist }/manifest.json` );
await copyFile( `${ root }/src/dashboard/index.html`, `${ dist }/dashboard.html` );
await copyFile( `${ root }/assets/tws.svg`, `${ dist }/assets/tws.svg` );
await copyFile( `${ root }/assets/logo.svg`, `${ dist }/assets/logo.svg` );
await copyFile( `${ root }/assets/logo.png`, `${ dist }/assets/logo.png` );


console.log( '[TWS::Build] copy locales' );

for ( const locale of [ 'en', 'de' ] ) {
  await mkdir( `${ dist }/_locales/${ locale }`, { recursive: true } );
  await copyFile( `${ root }/locales/${ locale }.json`, `${ dist }/_locales/${ locale }/messages.json` );
}


console.log( '[TWS::Build] done' );
