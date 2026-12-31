require("esbuild").buildSync({
  entryPoints: ["app.tsx"],
  bundle: true,
  outfile: "public/app.js",
  minify: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
});
require("node:child_process").execSync(
  "node node_modules/@tailwindcss/cli/dist/index.mjs -i style.css -o public/app.css --minify",
);
