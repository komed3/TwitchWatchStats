// scripts/build.mjs

import { build } from 'esbuild';
import { copyFile, mkdir, rm } from 'node:fs/promises';


const root = process.cwd();
const dist = `${ root }/dist`;
