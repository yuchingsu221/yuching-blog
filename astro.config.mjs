// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	// TODO: 換成你的正式網域（會影響 sitemap / canonical / RSS）
	// 例：site: 'https://yuching.blog',
	site: 'https://example.com',
	integrations: [mdx(), sitemap()],
});
