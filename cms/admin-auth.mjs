import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const scryptOptions = { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 };
const fakeHash = 's1:' + '0'.repeat(32) + ':' + '0'.repeat(64);
const encodedHash = /^s1:([a-f0-9]{32}):([a-f0-9]{64})$/;
const sessionShape = /^[a-f0-9]{64}$/;
const loginShape = /^[a-z0-9][a-z0-9._-]{2,63}$/;
const siteShape = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const digest = token => createHash('sha256').update(token).digest();
const passwordInput = password => typeof password === 'string' && password.length >= 12 && Buffer.byteLength(password) <= 256;

export async function hashAdminPassword(password) {
  if (!passwordInput(password)) throw new TypeError('Password must be at least 12 characters and at most 256 UTF-8 bytes.');
  const salt = randomBytes(16);
  const bytes = await derive(password, salt, 32, scryptOptions);
  return `s1:${salt.toString('hex')}:${bytes.toString('hex')}`;
}

async function matchesPassword(password, stored) {
  const known = typeof stored === 'string' && encodedHash.exec(stored);
  const [, salt, expected] = known || encodedHash.exec(fakeHash);
  const candidate = await derive(password, Buffer.from(salt, 'hex'), 32, scryptOptions);
  return timingSafeEqual(candidate, Buffer.from(expected, 'hex')) && Boolean(known);
}

export function createAdminAuth(pool, { siteId, ttlSeconds = 1800 } = {}) {
  if (!pool || typeof pool.execute !== 'function' ||
      typeof siteId !== 'string' || siteId.length > 63 || !siteShape.test(siteId) ||
      !Number.isSafeInteger(ttlSeconds) || ttlSeconds < 60 || ttlSeconds > 28800) {
    throw new TypeError('Invalid admin auth configuration.');
  }

  const audit = (db, id, event) => db.execute(
    'INSERT INTO gs_admin_auth_event (site_id, account_id, event) VALUES (?, ?, ?)', [siteId, id, event],
  );
  async function transaction(fn) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const result = await fn(conn);
      await conn.commit();
      return result;
    } catch (error) {
      await conn.rollback().catch(() => {});
      throw error;
    } finally {
      conn.release();
    }
  }

  return {
    siteId,
    ttlSeconds,
    async recover(username, password) {
      if (typeof username !== 'string' || !loginShape.test(username)) return false;
      const replacement = await hashAdminPassword(password);
      // Privileged operator interface only. Never mount as a public reset route.
      return transaction(async conn => {
        const [accounts] = await conn.execute(
          'SELECT id FROM gs_admin_account WHERE site_id = ? AND login_name = ? AND disabled_at IS NULL FOR UPDATE',
          [siteId, username],
        );
        const account = accounts[0];
        if (!account) return false;
        await conn.execute('UPDATE gs_admin_account SET password_hash = ? WHERE id = ?', [replacement, account.id]);
        await conn.execute('DELETE FROM gs_admin_session WHERE account_id = ?', [account.id]);
        await audit(conn, account.id, 'recovery');
        return true;
      });
    },
    async login(username, password) {
      if (typeof username !== 'string' || !loginShape.test(username) || !passwordInput(password)) return null;
      const [rows] = await pool.execute(
        'SELECT id, login_name, password_hash, role FROM gs_admin_account WHERE site_id = ? AND login_name = ? AND disabled_at IS NULL',
        [siteId, username],
      );
      const account = rows[0];
      if (!(await matchesPassword(password, account?.password_hash)) || !account) {
        await audit(pool, null, 'login_denied');
        return null;
      }
      const token = randomBytes(32).toString('hex');
      return transaction(async conn => {
      const [insert] = await conn.execute(
        'INSERT INTO gs_admin_session (token_hash, account_id, expires_at) SELECT ?, id, TIMESTAMPADD(SECOND, ?, UTC_TIMESTAMP(6)) FROM gs_admin_account WHERE site_id = ? AND id = ? AND disabled_at IS NULL AND password_hash = ?',
        [digest(token), ttlSeconds, siteId, account.id, account.password_hash],
      );
      if (insert.affectedRows !== 1) return null;
      await audit(conn, account.id, 'login_ok');
      return { token, ttlSeconds };
      });
    },
    async authenticate(token) {
      if (typeof token !== 'string' || !sessionShape.test(token)) return null;
      await pool.execute(
        `UPDATE gs_admin_session AS s
         INNER JOIN gs_admin_account AS a ON a.id = s.account_id
         SET s.expires_at = TIMESTAMPADD(SECOND, ?, UTC_TIMESTAMP(6))
         WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP(6)
           AND a.site_id = ? AND a.disabled_at IS NULL`,
        [ttlSeconds, digest(token), siteId],
      );
      const [rows] = await pool.execute(
        'SELECT a.id, a.login_name, a.role FROM gs_admin_session AS s INNER JOIN gs_admin_account AS a ON a.id = s.account_id WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP(6) AND a.site_id = ? AND a.disabled_at IS NULL',
        [digest(token), siteId],
      );
      return rows[0] ?? null;
    },
    async changePassword(token,currentPassword,newPassword) {
      if(typeof token!=='string'||!sessionShape.test(token)||!passwordInput(currentPassword)||!passwordInput(newPassword)||currentPassword===newPassword)return false;
      return transaction(async conn=>{
        const [rows]=await conn.execute(
          'SELECT a.id,a.password_hash FROM gs_admin_account a JOIN gs_admin_session s ON s.account_id=a.id WHERE a.site_id=? AND a.disabled_at IS NULL AND s.token_hash=? AND s.expires_at>UTC_TIMESTAMP(6) FOR UPDATE',
          [siteId,digest(token)]);
        const account=rows[0];
        if(!account||!(await matchesPassword(currentPassword,account.password_hash)))return false;
        const replacement=await hashAdminPassword(newPassword);
        await conn.execute('UPDATE gs_admin_account SET password_hash=? WHERE site_id=? AND id=?',[replacement,siteId,account.id]);
        await conn.execute('DELETE FROM gs_admin_session WHERE account_id=?',[account.id]);
        await audit(conn,account.id,'recovery');
        return true;
      });
    },
    async logout(token) {
      if (typeof token !== 'string' || !sessionShape.test(token)) return;
      await transaction(async conn => {
        const [rows] = await conn.execute(
          'SELECT a.id FROM gs_admin_session AS s INNER JOIN gs_admin_account AS a ON a.id = s.account_id WHERE s.token_hash = ? AND a.site_id = ?',
          [digest(token), siteId],
        );
        if (!rows[0]) return;
        const [removed] = await conn.execute('DELETE FROM gs_admin_session WHERE token_hash = ? AND account_id = ?', [digest(token), rows[0].id]);
        if (removed.affectedRows === 1) await audit(conn, rows[0].id, 'logout');
      });
    },
  };
}
