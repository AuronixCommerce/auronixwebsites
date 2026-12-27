import { copyFile, mkdir } from "node:fs/promises";
await mkdir("public/pdf-viewer", { recursive: true });
for (const file of ["pdf.min.mjs", "pdf.worker.min.mjs"]) {
  await copyFile(
    "node_modules/pdfjs-dist/legacy/build/" + file,
    "public/pdf-viewer/" + file,
  );
}
await copyFile("node_modules/pdfjs-dist/LICENSE", "public/pdf-viewer/LICENSE");
