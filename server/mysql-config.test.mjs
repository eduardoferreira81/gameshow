import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveMysqlConfig } from './mysql-config.mjs';

const canonical = {
  GAMESHOW_DB_HOST: 'db.internal', GAMESHOW_DB_PORT: '3307', GAMESHOW_DB_USER: 'editor',
  GAMESHOW_DB_NAME: 'gameshow', GAMESHOW_DB_PASSWORD: ' a fictional passphrase ',
};
const alias = {
  MYSQL_HOST: 'db.internal', MYSQL_PORT: '3307', MYSQL_USER: 'editor',
  MYSQL_DATABASE: 'gameshow', MYSQL_PASSWORD: ' a fictional passphrase ',
};
const expected = { host: 'db.internal', port: 3307, user: 'editor', database: 'gameshow', password: ' a fictional passphrase ' };

test('resolves both settings families and preserves password bytes', () => {
  assert.deepEqual(resolveMysqlConfig(canonical), expected);
  assert.deepEqual(resolveMysqlConfig(alias), expected);
  assert.deepEqual(resolveMysqlConfig({ ...canonical, ...alias }), expected);
  assert.deepEqual(resolveMysqlConfig({ ...alias, MYSQL_PORT: undefined }), { ...expected, port: 3306 });
});

test('rejects ambiguity and incomplete or invalid configuration without disclosing values', () => {
  const conflict = 'fictional-conflicting-secret';
  assert.throws(() => resolveMysqlConfig({ ...canonical, ...alias, MYSQL_PASSWORD: conflict }),
    error => /conflitante/.test(error.message) && !error.message.includes(conflict) && !error.message.includes(expected.password));
  assert.throws(() => resolveMysqlConfig({ ...alias, MYSQL_USER: '' }), /incompleta/);
  assert.throws(() => resolveMysqlConfig({ ...alias, MYSQL_PORT: '0x30' }), /inválida/);
  assert.throws(() => resolveMysqlConfig({ ...alias, MYSQL_PORT: '65536' }), /inválida/);
  assert.throws(() => resolveMysqlConfig({ ...alias, MYSQL_PORT: '' }), /inválida/);
});
