import { publicJoins, publicClause, publicTitle, publicSummary } from './article-public-edition.mjs';
import { EditorialError } from './editorial.mjs';

const slug = value => typeof value === 'string' && value.length <= 120 &&
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const requireInput = (flag, reason) => { if (!flag) throw new EditorialError('INVALID_INPUT', reason); };

export function createConsoleArticles(pool, { siteId, consoleIds, authFactory, includePublicEditions=false } = {}) {
  requireInput(pool && typeof pool.execute === 'function' && slug(siteId) && siteId.length <= 63 &&
    Array.isArray(consoleIds) && consoleIds.every(slug), 'Console catalog configuration is invalid.');
  // The caller provides a site-scoped authentication factory, not a request-supplied role.
  const auth = authFactory ? authFactory(pool, { siteId }) : null;
  const known = new Set(consoleIds);
  function requireConsole(id) {
    requireInput(known.has(id), 'Unknown console.');
  }
  async function requireEditor(token) {
    const principal = await auth?.authenticate(token);
    if (!principal || !['editor', 'admin'].includes(principal.role)) {
      throw new EditorialError('FORBIDDEN', 'Editorial catalog permission required.');
    }
  }
  return {
    async listPublished(consoleId, { page = 1, size = 20, lookahead = false } = {}) {
      requireConsole(consoleId);
      requireInput(Number.isSafeInteger(page) && page >= 1 && page <= 10000 &&
        Number.isSafeInteger(size) && size >= 1 && size <= 50 && typeof lookahead === 'boolean', 'Invalid pagination.');
      // Bounded safe integers are interpolated to avoid MySQL prepared LIMIT
      // floating-point edge cases; all string values remain bound.
      const [rows] = await pool.execute(
        `SELECT a.slug, ${includePublicEditions?publicTitle:'a.title'} AS title, ${includePublicEditions?publicSummary:'a.summary'} AS summary, a.published_at FROM gs_console_article AS c
         INNER JOIN gs_article AS a ON a.site_id=c.site_id AND a.slug=c.article_slug
         ${includePublicEditions?publicJoins:''}
         WHERE c.site_id=? AND c.console_slug=? AND ${includePublicEditions?publicClause:"a.state='published'"}
         ORDER BY a.published_at DESC, a.slug ASC LIMIT ${size + Number(lookahead)} OFFSET ${(page - 1) * size}`,
        [siteId, consoleId],
      );
      return rows;
    },
    async link(token, consoleId, articleSlug) {
      await requireEditor(token);
      requireConsole(consoleId);
      requireInput(slug(articleSlug), 'Invalid article slug.');
      try {
        await pool.execute(
          'INSERT INTO gs_console_article (site_id, console_slug, article_slug) VALUES (?, ?, ?)',
          [siteId, consoleId, articleSlug],
        );
        return { linked: true };
      } catch (error) {
        if (error?.code === 'ER_DUP_ENTRY') return { linked: false };
        if (error?.code === 'ER_NO_REFERENCED_ROW_2') {
          throw new EditorialError('CONFLICT', 'No matching article in this catalog.');
        }
        throw error;
      }
    },
    async unlink(token, consoleId, articleSlug) {
      await requireEditor(token);
      requireConsole(consoleId);
      requireInput(slug(articleSlug), 'Invalid article slug.');
      const [result] = await pool.execute(
        'DELETE FROM gs_console_article WHERE site_id=? AND console_slug=? AND article_slug=?',
        [siteId, consoleId, articleSlug],
      );
      return { removed: result.affectedRows === 1 };
    },
  };
}
