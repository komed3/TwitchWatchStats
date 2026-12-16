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
