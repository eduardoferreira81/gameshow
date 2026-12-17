import { consoleCitations } from './console-editorial.mjs';
import { EditorialError } from './editorial.mjs';

const slug = value => typeof value === 'string' && value.length <= 120 &&
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const valid = (flag, reason) => { if (!flag) throw new EditorialError('INVALID_INPUT', reason); };
const kinds = ['home','handheld','hybrid','microconsole','special'];
const from = ` FROM gs_console c
  JOIN gs_console_manufacturer m ON (m.site_id,m.slug)=(c.site_id,c.manufacturer_slug)
  LEFT JOIN gs_console_generation g ON (g.site_id,g.slug)=(c.site_id,c.generation_slug)`;
const visible = " WHERE c.site_id=? AND c.state='published'";
const fields = 'c.slug,c.name,m.name AS manufacturer,g.label AS generation,c.kind,c.first_release_year,c.summary';
const tileImage = ` LEFT JOIN gs_console_image i ON (i.site_id,i.console_slug)=(c.site_id,c.slug)
  AND i.slot='main' AND i.alpha_verified_at IS NOT NULL`;
const orderings = {
  name: 'c.name ASC,c.slug ASC',
  oldest: 'c.first_release_year IS NULL,c.first_release_year ASC,c.slug ASC',
  newest: 'c.first_release_year IS NULL,c.first_release_year DESC,c.slug ASC',
};

export function createConsoleLibrary(pool, { siteId } = {}) {
  valid(pool && typeof pool.execute === 'function' && slug(siteId) && siteId.length <= 63,
    'Invalid console library configuration.');
  return {
    async list({ query, manufacturer, generation, kind, fromYear, toYear, order='name', page=1, size=24 } = {}) {
      valid(query===undefined || (typeof query==='string' && query.length<=100), 'Invalid text filter.');
      valid([manufacturer,generation].every(filter=>filter===undefined || slug(filter)), 'Invalid category filter.');
      valid(kind===undefined || kinds.includes(kind), 'Unknown platform kind.');
      valid([fromYear,toYear].every(year=>year===undefined || Number.isInteger(year)&&year>=1950&&year<=2200) &&
        (fromYear===undefined || toYear===undefined || fromYear<=toYear), 'Invalid year filter.');
      valid(Object.hasOwn(orderings,order) && Number.isSafeInteger(page) && page>=1 && page<=10000 &&
        Number.isSafeInteger(size) && size>=1 && size<=50, 'Invalid ordering or pagination.');
      let where=visible;
      const values=[siteId];
      if (query?.trim()) { where+=' AND LOCATE(?,CONCAT(c.name,\' \',m.name))>0'; values.push(query.trim()); }
      for (const [field,value,operator] of [
        ['manufacturer_slug',manufacturer,'='],['generation_slug',/^[2-9]$/.test(generation??'')?undefined:generation,'='],['kind',kind,'='],
        ['first_release_year',fromYear,'>='],['first_release_year',toYear,'<='],
      ]) {
        if (value===undefined) continue;
        where+=` AND c.${field}${operator}?`;
        values.push(value);
      }
      if (/^[2-9]$/.test(generation??'')) { where+=' AND g.ordinal=?'; values.push(Number(generation)); }
      const [[count]]=await pool.execute('SELECT COUNT(*) AS total'+from+where,values);
      const [items]=await pool.execute(`SELECT ${fields},i.asset_path,i.alt_text,i.intrinsic_width,i.intrinsic_height`+from+tileImage+where+
        ` ORDER BY ${orderings[order]} LIMIT ${size} OFFSET ${(page-1)*size}`,values);
      return { items,total:Number(count.total),page,size };
    },
    async get(consoleSlug) {
      valid(slug(consoleSlug),'Invalid console slug.');
      const [[console]]=await pool.execute('SELECT '+fields+',c.history'+from+visible+' AND c.slug=?',[siteId,consoleSlug]);
      if (!console) return null;
      const inputs=[siteId,consoleSlug];
      const published="JOIN gs_console c ON (c.site_id,c.slug)=(v.site_id,v.console_slug) AND c.state='published'";
      const [[models],[specifications],[images],[revisions],[sales],[accessories],[games],citations]=await Promise.all([
        pool.execute(`SELECT v.slug,v.name,v.model_code,r.label AS region,v.release_on,v.release_precision,s.title AS source_title,s.url AS source_url
          FROM gs_console_model v ${published}
          JOIN gs_console_source s ON (s.site_id,s.slug)=(v.site_id,v.source_slug)
          LEFT JOIN gs_console_region r ON (r.site_id,r.slug)=(v.site_id,v.region_slug)
          WHERE v.site_id=? AND v.console_slug=? ORDER BY v.release_on IS NULL,v.release_on,v.slug`,inputs),
        pool.execute(`SELECT v.model_slug,v.spec_key,v.label,v.value_text,v.value_number,v.unit,DATE_FORMAT(v.reference_on,'%Y-%m-%d') AS reference_on,v.confidence,v.source_locator,s.title AS source_title,s.url AS source_url,s.consulted_on
          FROM gs_console_specification v ${published}
          JOIN gs_console_source s ON (s.site_id,s.slug)=(v.site_id,v.source_slug)
          WHERE v.site_id=? AND v.console_slug=? ORDER BY v.model_slug,v.spec_key,v.source_slug`,inputs),
        pool.execute(`SELECT v.slot,v.asset_path,v.alt_text,v.credit,v.license,v.intrinsic_width,v.intrinsic_height,v.focal_x,v.focal_y,v.optical_scale,s.url AS source_url
          FROM gs_console_image v ${published}
          JOIN gs_console_source s ON (s.site_id,s.slug)=(v.site_id,v.source_slug)
          WHERE v.site_id=? AND v.console_slug=? AND v.alpha_verified_at IS NOT NULL
          ORDER BY v.slot`,inputs),
        pool.execute(`SELECT v.model_slug,v.label,v.revision_type,v.notes,s.title AS source_title,s.url AS source_url
          FROM gs_console_revision v ${published}
          JOIN gs_console_source s ON (s.site_id,s.slug)=(v.site_id,v.source_slug)
          WHERE v.site_id=? AND v.console_slug=? ORDER BY v.model_slug,v.slug`,inputs),
        pool.execute(`SELECT v.market_label,CAST(v.units AS CHAR) AS units,v.metric,v.product_kind,v.qualifier,v.scope,
          v.market_reference_on,v.cutoff_precision,v.source_locator,v.notes,s.title AS source_title,s.url AS source_url
          FROM gs_console_sales v ${published}
          JOIN gs_console_source s ON (s.site_id,s.slug)=(v.site_id,v.source_slug)
          WHERE v.site_id=? AND v.console_slug=? ORDER BY v.market_reference_on IS NULL,v.market_reference_on DESC,v.slug`,inputs),
        pool.execute(`SELECT v.name,v.accessory_type,v.manufacturer,v.official,v.model_scope,v.notes,s.title AS source_title,s.url AS source_url
          FROM gs_console_accessory v ${published}
          JOIN gs_console_source s ON (s.site_id,s.slug)=(v.site_id,v.source_slug)
          WHERE v.site_id=? AND v.console_slug=? ORDER BY v.name,v.slug`,inputs),
        pool.execute(`SELECT g.slug,g.title,g.developer,g.publisher,g.genre,g.summary,r.label AS region,v.release_year,v.selection_reason,
          CASE WHEN g.cover_verified_at IS NOT NULL THEN g.cover_path END AS verified_cover,
          CASE WHEN g.cover_verified_at IS NOT NULL THEN g.cover_credit END AS verified_cover_credit,
          CASE WHEN g.cover_verified_at IS NOT NULL THEN g.cover_license END AS verified_cover_license,
          CASE WHEN g.cover_verified_at IS NOT NULL THEN csrc.url END AS verified_cover_source,
          s.title AS source_title,s.url AS source_url
          FROM gs_game_platform v ${published}
          JOIN gs_game g ON (g.site_id,g.slug)=(v.site_id,v.game_slug) AND g.state='published'
          JOIN gs_console_source s ON (s.site_id,s.slug)=(v.site_id,v.source_slug)
          LEFT JOIN gs_console_source csrc ON (csrc.site_id,csrc.slug)=(g.site_id,g.cover_source_slug)
          LEFT JOIN gs_console_region r ON (r.site_id,r.slug)=(v.site_id,v.region_slug)
          WHERE v.site_id=? AND v.console_slug=? AND v.featured_position IS NOT NULL
          ORDER BY v.featured_position,v.release_year,v.game_slug,v.edition_slug`,inputs),
        consoleCitations(pool,siteId,consoleSlug,{publicOnly:true}),
      ]);
      return {...console,models,specifications,images,revisions,sales,accessories,games,citations};
    },
  };
}
