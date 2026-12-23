interface FrontMatter {
  title?: string;
  date?: string;
  description?: string;
  author?: string;
  tags?: string[];
  slug?: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  description: string;
  content: string;
  author?: string;
  tags?: string[];
}

// Import all markdown files from the content/blog directory
const blogFiles = import.meta.glob("../../content/blog/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

// Front matter is flat `key: value` lines (optionally double-quoted) plus `- item` lists.
function parseFrontMatter(raw: string): { attributes: FrontMatter; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { attributes: {}, body: raw };
  const unquote = (v: string) => (v.startsWith('"') ? JSON.parse(v) : v);
  const attributes: Record<string, string | string[]> = {};
  let key = "";
  for (const line of match[1].split(/\r?\n/)) {
    const item = line.match(/^\s*-\s+(.+?)\s*$/);
    const pair = line.match(/^(\w+):\s*(.*?)\s*$/);
    if (item) (attributes[key] as string[]).push(unquote(item[1]));
    else if (pair) attributes[(key = pair[1])] = pair[2] ? unquote(pair[2]) : [];
  }
  return { attributes, body: match[2] };
}

function parsePost(filename: string, raw: string): BlogPost {
  const { attributes, body } = parseFrontMatter(raw);

  // Extract slug from filename (e.g., ../../content/blog/my-post.md -> my-post)
  const slug = attributes.slug || filename.replace(/^.*\/content\/blog\//, "").replace(/\.md$/, "");

  return {
    slug,
    title: attributes.title || "Untitled",
    date: attributes.date || new Date().toISOString(),
    description: attributes.description || "",
    content: body,
    author: attributes.author,
    tags: attributes.tags,
  };
}

export function getAllPosts(): BlogPost[] {
  const posts = Object.entries(blogFiles).map(([filename, content]) =>
    parsePost(filename, content)
  );

  // Sort by date, newest first
  return posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  const posts = getAllPosts();
  return posts.find((post) => post.slug === slug);
}
