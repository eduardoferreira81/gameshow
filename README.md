# Gameshow

Portal brasileiro de videogames em homologação técnica. A [prévia estática
publicada](https://enchanted-white-hippopotamus-04.hostingersite.com/) não é
lançamento editorial. A identidade Next Level e os dados de demonstração foram
preservados na migração.

**Arquitetura:** React SSR em Node.js 24, CMS próprio com MySQL e ativos
Next Level. WordPress e PHP não são dependências. Os experimentos antigos
permanecem no histórico; nenhum arquivo PHP é servido pelo Node.

```bash
npm ci --ignore-scripts
npm test
npm start
```

Por padrão, a prévia é local em `http://127.0.0.1:3000` e não exige banco.
O modo `editorial` exige MySQL válido e nunca recorre a memória. O endpoint
administrativo fica desligado no entry point de implantação. O estado do CMS
e os requisitos para implantação estão na [Arquitetura](docs/react-node-mysql.md),
no [Roadmap](ROADMAP.md) e no [roteiro Hostinger](docs/hostinger-mysql.md).
