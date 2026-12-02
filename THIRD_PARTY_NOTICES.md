# Web app dependencies

The web interface uses Next.js, React, TypeScript, Tailwind CSS, Lucide React and self-hosted Inter. PDF operations use pdf-lib, Mozilla PDF.js, fflate and Zod. Installed package versions are pinned by package-lock.json.

PDF.js publishes its worker, standard fonts, character maps, color profiles and optional WebAssembly decoders with their own license notices. The build copies these resources and their included license files from the installed distribution into the offline bundle. Lucide uses ISC terms. Inter uses the SIL Open Font License. Consult the individual package licenses and included notices for redistribution requirements.
