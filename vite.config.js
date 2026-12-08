import {readFileSync} from 'node:fs';
import {defineConfig} from 'vite';

export default defineConfig({
  base:'./',
  plugins:[{
    name:'astrion-texture-credits',
    generateBundle() {
      const source = readFileSync(new URL('./ATTRIBUTIONS.md',import.meta.url));
      this.emitFile({type:'asset',fileName:'ATTRIBUTIONS.md',source});
    }
  }]
});
