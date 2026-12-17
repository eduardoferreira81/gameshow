import { publicJoins, publicClause, publicRevision, publicTitle, publicSummary } from './article-public-edition.mjs';
// Private service boundary. No runtime fallback and no public mutation route.
import { createHash, timingSafeEqual } from 'node:crypto';

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const hash = value => createHash('sha256').update(value).digest();
const basePublicFields = 'slug, title, summary, body, published_at';
const categoryField = `(SELECT c.label FROM gs_editorial_category c
 WHERE c.site_id=a.site_id AND c.slug=CASE WHEN v.revision IS NOT NULL THEN
 (SELECT r.category_slug FROM gs_article_revision_category r WHERE r.site_id=a.site_id AND r.slug=a.slug AND r.revision=v.revision)
 ELSE (SELECT r.category_slug FROM gs_article_category r WHERE r.site_id=a.site_id AND r.slug=a.slug) END) AS category`;
const tagField = `(SELECT JSON_ARRAYAGG(t.label) FROM gs_article_revision_tag r
 JOIN gs_editorial_tag t ON t.site_id=r.site_id AND t.slug=r.tag_slug
 WHERE r.site_id=a.site_id AND r.slug=a.slug AND r.revision=${publicRevision}) AS tags`;
const readTags=row=>{
  if(!row||!Object.hasOwn(row,'tags'))return row;
  const tags=typeof row.tags==='string'?JSON.parse(row.tags):row.tags;
  return {...row,tags:(tags??[]).sort((a,b)=>a.localeCompare(b,'pt-BR'))};
};
const transitions = {
  review: ['draft', 'contributor'],
  approved: ['review', 'editor'],
  published: ['approved', 'publisher'],
  archived: ['published', 'publisher'],
};

export class EditorialError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function input(condition, message) {
  if (!condition) throw new EditorialError('INVALID_INPUT', message);
}
function slugIsValid(slug) {
  return typeof slug === 'string' && slug.length <= 120 && slugPattern.test(slug);
}
function validText(value, limit, optional = false) {
  return typeof value === 'string' && value.length <= limit && (optional || value.trim().length > 0);
}
function accountId(actor, role) {
  const id = actor?.id === undefined || actor?.id === null ? '' : String(actor.id);
  if (!/^[1-9][0-9]{0,19}$/.test(id) || actor?.role !== role)
    throw new EditorialError('FORBIDDEN', 'Editorial permission required.');
  return id;
}

export function createEditorialService(pool, { siteId, contributorToken, editorToken, publisherToken, includeCategories=false }) {
  input(pool && typeof pool.execute === 'function', 'A MySQL pool is required.');
  input(slugIsValid(siteId) && siteId.length <= 63, 'Invalid site ID.');
  const publicFields = includeCategories
    ? `a.slug,${publicTitle} AS title,${publicSummary} AS summary,COALESCE(v.body,a.body) AS body,a.published_at,${publicRevision} AS publicRevision,${categoryField},${tagField}`
    : basePublicFields;
  const publicFrom = 'gs_article a '+(includeCategories?publicJoins:'');
  const publiclyVisible = includeCategories?publicClause:"a.state='published'";
  const tokens = [contributorToken, editorToken, publisherToken];
  const privateEnabled = tokens.some(token => token !== undefined);
  input(!privateEnabled || (tokens.every(token => validText(token, 256) && token.length >= 32) &&
        new Set(tokens).size === 3), 'Configure distinct editorial tokens of at least 32 characters.');
  const roles = ['contributor', 'editor', 'publisher'];
  const digests = privateEnabled ? tokens.map(hash) : [];
  function requireRole(token, role) {
    const supplied = typeof token === 'string' && token.length <= 256 ? hash(token) : hash('');
    const granted = digests.map(digest => timingSafeEqual(supplied, digest)).indexOf(true);
    if (granted !== roles.indexOf(role)) throw new EditorialError('FORBIDDEN', 'Editorial permission required.');
  }
  async function transaction(work) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await work(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback().catch(() => {});
      throw error;
    } finally {
      connection.release();
    }
  }
  return {
    siteId,
    async listPublished({ page = 1, size = 20 } = {}) {
      input(Number.isSafeInteger(page) && page >= 1 && page <= 10000 &&
        Number.isSafeInteger(size) && size >= 1 && size <= 50, 'Invalid pagination.');
      const [rows] = await pool.execute(
        `SELECT ${publicFields} FROM ${publicFrom} WHERE a.site_id = ? AND ${publiclyVisible} ORDER BY a.published_at DESC, a.slug ASC LIMIT ? OFFSET ?`,
        [siteId, size, (page - 1) * size],
      );
      return rows.map(readTags);
    },
    async getPublished(slug) {
      input(slugIsValid(slug), 'Invalid slug.');
      const [rows] = await pool.execute(
        `SELECT ${publicFields} FROM ${publicFrom} WHERE a.site_id = ? AND a.slug = ? AND ${publiclyVisible}`,
        [siteId, slug],
      );
      return readTags(rows[0] ?? null);
    },
    async createDraft(token, article) {
      requireRole(token, 'contributor');
      const { slug, title, summary = '', body } = article ?? {};
      input(slugIsValid(slug) && validText(title, 200) && validText(summary, 600, true) &&
        validText(body, 50000), 'Invalid article.');
      try {
        await pool.execute('INSERT INTO gs_article (site_id, slug, title, summary, body) VALUES (?, ?, ?, ?, ?)',
          [siteId, slug, title.trim(), summary.trim(), body]);
      } catch (error) {
        if (error?.code === 'ER_DUP_ENTRY') throw new EditorialError('CONFLICT', 'Slug already exists.');
        throw error;
      }
      return { slug, state: 'draft', revision: 1 };
    },
    async createDraftForAccount(actor, article) {
      accountId(actor, 'contributor');
      const { slug, title, summary = '', body } = article ?? {};
      input(slugIsValid(slug) && validText(title, 200) && validText(summary, 600, true) &&
        validText(body, 50000), 'Invalid article.');
      try {
        await pool.execute('INSERT INTO gs_article (site_id, slug, title, summary, body) VALUES (?, ?, ?, ?, ?)',
          [siteId, slug, title.trim(), summary.trim(), body]);
      } catch (error) {
        if (error?.code === 'ER_DUP_ENTRY') throw new EditorialError('CONFLICT', 'Slug already exists.');
        throw error;
      }
      return { slug, state: 'draft', revision: 1 };
    },
    async editDraft(token, slug, { title, summary = '', body } = {}, revision) {
      requireRole(token, 'contributor');
      input(slugIsValid(slug) && Number.isInteger(revision) && revision >= 1 &&
        revision < 4294967295 && validText(title, 200) && validText(summary, 600, true) &&
        validText(body, 50000), 'Invalid draft update.');
      const [result] = await pool.execute(
        "UPDATE gs_article SET title = ?, summary = ?, body = ?, revision = revision + 1 WHERE site_id = ? AND slug = ? AND state = 'draft' AND revision = ?",
        [title.trim(), summary.trim(), body, siteId, slug, revision],
      );
      if (result.affectedRows !== 1) throw new EditorialError('CONFLICT', 'Draft state or revision changed.');
      return { slug, state: 'draft', revision: revision + 1 };
    },
    async editDraftForAccount(actor, slug, { title, summary = '', body } = {}, revision) {
      accountId(actor, 'contributor');
      input(slugIsValid(slug) && Number.isInteger(revision) && revision >= 1 &&
        revision < 4294967295 && validText(title, 200) && validText(summary, 600, true) &&
        validText(body, 50000), 'Invalid draft update.');
      const [result] = await pool.execute(
        "UPDATE gs_article SET title = ?, summary = ?, body = ?, revision = revision + 1 WHERE site_id = ? AND slug = ? AND state = 'draft' AND revision = ?",
        [title.trim(), summary.trim(), body, siteId, slug, revision],
      );
      if (result.affectedRows !== 1) throw new EditorialError('CONFLICT', 'Draft state or revision changed.');
      return { slug, state: 'draft', revision: revision + 1 };
    },
    async transition(token, slug, to, revision) {
      input(typeof to === 'string' && Object.hasOwn(transitions, to), 'Unknown editorial state.');
      const [from, role] = transitions[to];
      requireRole(token, role);
      input(slugIsValid(slug) && Number.isInteger(revision) && revision >= 1 &&
        revision < 4294967295, 'Invalid slug or revision.');
      const [result] = await pool.execute(
        "UPDATE gs_article SET state = ?, revision = revision + 1, published_at = IF(? = 'published', UTC_TIMESTAMP(6), published_at) WHERE site_id = ? AND slug = ? AND state = ? AND revision = ?",
        [to, to, siteId, slug, from, revision],
      );
      if (result.affectedRows !== 1) throw new EditorialError('CONFLICT', 'Article state or revision changed.');
      return { slug, state: to, revision: revision + 1 };
    },
    async transitionForAccount(actor, slug, to, revision) {
      input(typeof to === 'string' && Object.hasOwn(transitions, to), 'Unknown editorial state.');
      const [from, role] = transitions[to];
      const submittedBy = accountId(actor, role);
      input(slugIsValid(slug) && Number.isInteger(revision) && revision >= 1 &&
        revision < 4294967295, 'Invalid slug or revision.');
      return transaction(async connection => {
        const [rows] = await connection.execute(
          'SELECT state, revision FROM gs_article WHERE site_id = ? AND slug = ? FOR UPDATE',
          [siteId, slug],
        );
        const current = rows[0];
        if (!current || current.state !== from || Number(current.revision) !== revision)
          throw new EditorialError('CONFLICT', 'Article state or revision changed.');
        if (to === 'approved') {
          const [submissions] = await connection.execute(
            'SELECT submitted_by_account_id FROM gs_article_submission WHERE site_id = ? AND slug = ? AND revision = ? FOR UPDATE',
            [siteId, slug, revision],
          );
          if (!submissions[0]) throw new EditorialError('CONFLICT', 'Submission record is missing.');
          if (String(submissions[0].submitted_by_account_id) === submittedBy)
            throw new EditorialError('FORBIDDEN', 'The submitter cannot approve their own submission.');
        }
        const nextRevision = revision + 1;
        const [result] = await connection.execute(
          'UPDATE gs_article SET state = ?, revision = ?, published_at = IF(? = \'published\', UTC_TIMESTAMP(6), published_at) WHERE site_id = ? AND slug = ? AND state = ? AND revision = ?',
          [to, nextRevision, to, siteId, slug, from, revision],
        );
        if (result.affectedRows !== 1) throw new EditorialError('CONFLICT', 'Article state or revision changed.');
        if (to === 'review') {
          await connection.execute(
            'INSERT INTO gs_article_submission (site_id, slug, revision, submitted_by_account_id) VALUES (?, ?, ?, ?)',
            [siteId, slug, nextRevision, submittedBy],
          );
        }
        await connection.execute(
          'INSERT INTO gs_article_transition_event (site_id, slug, revision, from_state, to_state, actor_account_id) VALUES (?, ?, ?, ?, ?, ?)',
          [siteId, slug, nextRevision, from, to, submittedBy],
        );
        return { slug, state: to, revision: nextRevision };
      });
    },
  };
}
