import { defineConfig } from "astro/config";
import svelte from "@astrojs/svelte";

// BASE_PATH and SITE_ORIGIN come from the shared deploy-pages workflow
// (actions/configure-pages); locally the site is served from "/".
export default defineConfig({
    site: process.env.SITE_ORIGIN || "https://bumuellp.github.io",
    base: process.env.BASE_PATH || "/",
    integrations: [svelte()],
});
