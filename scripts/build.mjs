// scripts/build.mjs

import { build } from 'esbuild';
import { copyFile, mkdir, rm } from 'node:fs/promises';


const root = process.cwd();
const dist = `${ root }/dist`;

await rm( dist, { recursive: true, force: true } );
await mkdir( dist, { recursive: true } );

await build( {
  entryPoints: {
    background: 'src/background/index.ts',
    content: 'src/content/index.ts'
  },
  outdir: dist,
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'firefox140',
  sourcemap: true,
  minify: true
} );

await copyFile( `${ root }/manifest.json`, `${ dist }/manifest.json` );
console.log( 'Build completed.' );
