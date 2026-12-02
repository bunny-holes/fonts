import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, lazyPlugins, type Plugin } from "vite-plus";

function fontImageManifest(): Plugin {
  return {
    name: "font-image-manifest",
    generateBundle(_options, bundle) {
      const images: Record<string, { thumbnail?: string; specimen?: string }> = {};
      for (const item of Object.values(bundle)) {
        if (item.type !== "asset") continue;
        for (const source of item.originalFileNames) {
          const fontsource = /^src\/assets\/(?:fontsource|community)\/([^/]+)\.png$/.exec(source);
          if (fontsource) {
            const url = "./" + item.fileName;
            images[fontsource[1]] = { thumbnail: url, specimen: url };
            continue;
          }
          const aritaSample = /^src\/assets\/(arita-[^/]+)-sample\.png$/.exec(source);
          if (aritaSample) {
            const entry = (images[aritaSample[1]] ??= {});
            entry.thumbnail = "./" + item.fileName;
            continue;
          }
          const aritaSpecimen = /^src\/assets\/(arita-[^/]+)\.png$/.exec(source);
          if (aritaSpecimen) {
            const entry = (images[aritaSpecimen[1]] ??= {});
            entry.specimen = "./" + item.fileName;
          }
        }
      }
      this.emitFile({
        type: "asset",
        fileName: "_font-images.json",
        source: JSON.stringify(images),
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  base: "./",
  fmt: {
    sortTailwindcss: { stylesheet: "./src/style.css" },
    svelte: {},
  },
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
  plugins: lazyPlugins(() => [tailwindcss(), svelte(), fontImageManifest()]),
});
