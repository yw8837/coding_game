// Build-only. Install before loading the packagers, including lazy platform imports.
// Remove this bridge when all three packages support plist's named exports.
import * as nodeModule from 'node:module';
import {resolve} from './electron-plist.mjs';

if (nodeModule.registerHooks) nodeModule.registerHooks({resolve});
else nodeModule.register('./electron-plist.mjs', import.meta.url); // Node 22.13–22.14

export const {packager} = await import('@electron/packager');
export const {makeUniversalApp} = await import('@electron/universal');
export const {sign} = await import('@electron/osx-sign');
