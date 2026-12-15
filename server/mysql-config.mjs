// No environment values are included in diagnostic text.
const settings = {
  host: ['GAMESHOW_DB_HOST', 'MYSQL_HOST'],
  port: ['GAMESHOW_DB_PORT', 'MYSQL_PORT'],
  database: ['GAMESHOW_DB_NAME', 'MYSQL_DATABASE'],
  user: ['GAMESHOW_DB_USER', 'MYSQL_USER'],
  password: ['GAMESHOW_DB_PASSWORD', 'MYSQL_PASSWORD'],
};

export function resolveMysqlConfig(env = process.env) {
  const config = {};
  for (const [field, [canonical, alias]] of Object.entries(settings)) {
    const left = env[canonical], right = env[alias];
    if (left !== undefined && right !== undefined && left !== right) {
      throw Error(`Configuração MySQL conflitante: ${canonical} / ${alias}`);
    }
    const value = left ?? right;
    if (field === 'port') {
      if (value === undefined) config.port = 3306;
      else if (typeof value !== 'string' || !/^\d{1,5}$/.test(value) ||
        Number(value) < 1 || Number(value) > 65535) throw Error('Porta MySQL inválida');
      else config.port = Number(value);
    } else {
      if (typeof value !== 'string' || !value.trim()) throw Error(`Configuração MySQL incompleta: ${canonical} / ${alias}`);
      config[field] = value;
    }
  }
  return config;
}
