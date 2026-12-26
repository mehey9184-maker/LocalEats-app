import {build} from "vite";import react from "@vitejs/plugin-react";import tailwind from "@tailwindcss/vite";import path from "node:path";import {copyFile} from "node:fs/promises";
const root=path.resolve("tests"),outDir="/tmp/le-customer-privacy-preview";
await build({root,configFile:false,plugins:[react(),tailwind()],base:"./",publicDir:false,esbuild:{drop:["console"]},build:{outDir,sourcemap:false,emptyOutDir:true,rollupOptions:{input:path.join(root,"customer-privacy-preview-fixture.html")}}});
await copyFile(path.join(outDir,"customer-privacy-preview-fixture.html"),path.join(outDir,"index.html"));
