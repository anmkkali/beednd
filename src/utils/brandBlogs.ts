import type { CollectionEntry } from 'astro:content';

export interface BrandBlogSummary {
  slug: string;
  title: string;
  description: string;
  hero_image: string;
  published_date: string;
}

export function getBrandBlogs(
  allBlogs: CollectionEntry<'blog'>[],
  brandId: string,
  brandName: string,
  limit = 2
): BrandBlogSummary[] {
  const idLower = brandId.toLowerCase();
  const nameLower = brandName.toLowerCase();
  const escapedName = nameLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const nameRegex = nameLower.length >= 3 ? new RegExp(`\\b${escapedName}\\b`, 'i') : null;

  return allBlogs
    .filter((post) => {
      if (!post.data.is_published) return false;
      const slugLower = post.slug.toLowerCase();
      if (slugLower.includes(idLower)) return true;
      if ((post.data.tags || []).some((t) => t.toLowerCase() === nameLower || t.toLowerCase() === idLower)) {
        return true;
      }
      if (nameRegex && (nameRegex.test(post.data.title) || nameRegex.test(post.data.description))) {
        return true;
      }
      return false;
    })
    .sort((a, b) => b.data.published_date.localeCompare(a.data.published_date))
    .slice(0, limit)
    .map((post) => ({
      slug: post.slug,
      title: post.data.title,
      description: post.data.description,
      hero_image: post.data.hero_image,
      published_date: post.data.published_date,
    }));
}
