// Electron's packager, universal and osx-sign still use plist 3's default export.
// Forward their XML operations to the patched plist 5 implementation, unchanged.
import {parse, build} from 'plist';

const plist = {parse, build};
export default plist;

export function resolve(specifier, context, nextResolve) {
  if (specifier === 'plist' &&
      /\/node_modules\/@electron\/(?:packager|osx-sign|universal)\//.test(context.parentURL ?? '')) {
    return {url: import.meta.url, shortCircuit: true};
  }
  return nextResolve(specifier, context);
}
