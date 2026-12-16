// Reads the last published snapshot while a correction is private.
export const publicJoins = `LEFT JOIN gs_article_correction p ON p.site_id=a.site_id AND p.slug=a.slug
  LEFT JOIN gs_article_revision v ON v.site_id=p.site_id AND v.slug=p.slug AND v.revision=p.public_revision AND v.state='published'`;
export const publicClause = "(a.state='published' OR v.revision IS NOT NULL)";
export const publicRevision = 'COALESCE(v.revision,a.revision)';
export const publicTitle = 'COALESCE(v.title,a.title)';
export const publicSummary = 'COALESCE(v.summary,a.summary)';
