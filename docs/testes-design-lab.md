# Evidências do laboratório visual · 15/12/2026
Validação local em Chrome Headless Shell for Testing 143.0.7499.192, Linux, com fontes do ambiente. O Lab não usou banco, rede externa nem dados reais. As capturas mostram HTML/CSS efetivamente renderizados, não desenhos gerados.

| Verificação | Resultado |
| --- | --- |
| Matriz de navegação | 48 cenários: quatro propostas × dois temas × capa/matéria × 1440, 768 e 390 px. Todos passaram as asserções de título, direção, isolamento de indexação e largura. |
| Regressão de imagem | 32 capturas de capa/matéria em desktop e celular têm SHA-256 no [baseline](evidencias/design-lab-baseline.json). Uma segunda execução no mesmo ambiente comparou a matriz e os hashes sem divergências. Duas capturas adicionais do catálogo ilustram ambos os temas. Não comparar hashes entre navegadores, fontes ou sistemas distintos. |
| Catálogo interativo | Claro/escuro persistiu após recarregar. Atalho ao conteúdo, tabs por setas, diálogo e Escape, carrossel, reserva publicitária ativa/inativa e preferência por movimento reduzido foram verificados. Acessibilidade automatizada (axe, perfil A/AA até WCAG 2.2 conforme tags da ferramenta) passou nos 48 cenários e nas duas amostras do catálogo. Isso não certifica conformidade. |
| Regressão no portal WordPress | A pele provisória passou no smoke com MariaDB: capa, matéria, busca, filtros, foco, visual carregado e persistência do seletor. Rascunho e publicação HTML/RSS continuaram operacionais. O cenário independente de [fluxo editorial](fluxo-editorial.md) validou revisão, restauração de revisão e agenda com vencimento simulado, sem mudar a API para publicação. |
| Lint | Sem CSS paralelo no tema/galeria, sem inline nos templates, paleta e dimensões nas camadas previstas; a CI repete o gate estático junto com lint PHP, JS e shell. |

O primeiro ensaio do seletor expôs um rótulo associado por aninhamento que não tinha o nome exato esperado; foi corrigido com associação explícita. O diálogo tinha dupla restauração de foco, causando salto ao trocar de aba; a galeria passou a usar a restauração nativa.

**Repetição:** `npm ci --ignore-scripts`; `CHROME_EXECUTABLE=/caminho/chrome GAMESHOW_CAPTURE_DIR=/caminho/capturas node tests/design-lab.cjs`. Para comparar no mesmo ambiente, acrescente `GAMESHOW_GOLDEN=docs/evidencias/design-lab-baseline.json`. Para a suíte WordPress, use instância e banco descartáveis conforme [homologação](testes-e-homologacao.md).

Pendências: leitores de tela reais, outros navegadores, hardware móvel real, medições longas de CLS/CWV com mídia e publicidade reais, homologação de cache/cron na Hostinger, migração integral dos templates WordPress para o novo vocabulário e painel neutro administrativo. Não confundir os exemplos de componentes com integração comercial.
