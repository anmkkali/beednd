import fs from 'node:fs';
import path from 'node:path';

const QUEUE_PATH = path.join(process.cwd(), 'scripts', 'blog_cluster_queue.json');
const BLOG_DIR = path.join(process.cwd(), 'src', 'content', 'blog');
const OUT_SLUG_FILE = path.join(process.cwd(), '.last_published_blog_url');

const queue = JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8'));
const today = new Date().toISOString().slice(0, 10);

const next = queue.find((item) => !item.published && !fs.existsSync(path.join(BLOG_DIR, `${item.slug}.md`)));
if (!next) {
  console.log('All queued cluster blogs are already published.');
  if (fs.existsSync(OUT_SLUG_FILE)) fs.unlinkSync(OUT_SLUG_FILE);
  process.exit(0);
}

const mdContent = `---
title: ${JSON.stringify(next.title)}
description: ${JSON.stringify(next.description)}
published_date: ${JSON.stringify(today)}
author: "BeeDND Editorial Desk"
hero_image: ${JSON.stringify(next.hero_image)}
target_country: ${JSON.stringify(next.target_country)}
featured_deal_ids: ${JSON.stringify(next.featured_deal_ids || [])}
tags: ${JSON.stringify(next.tags || [])}
is_published: true
---

${next.body.trim()}
`;

fs.writeFileSync(path.join(BLOG_DIR, `${next.slug}.md`), mdContent, 'utf8');
next.published = true;
next.published_date = today;
fs.writeFileSync(QUEUE_PATH, JSON.stringify(queue, null, 2) + '\n', 'utf8');

const liveUrl = `https://beednd.com/blog/${next.slug}/`;
fs.writeFileSync(OUT_SLUG_FILE, liveUrl + '\n', 'utf8');
console.log(`Published daily cluster blog: ${next.slug} -> ${liveUrl}`);
