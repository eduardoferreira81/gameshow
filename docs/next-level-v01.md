# Next Level DS v0.1

Status: direção preliminar escolhida, WordPress em homologação. A referência do proprietário foi inspecionada visualmente: header índigo, imagem imersiva sob a tipografia de capa, destaques laterais, piso neutro, reviews em trilhos com notas redondas, faixa Retro Lab. Nenhuma imagem da referência nem logotipo de franquia foi extraído. As ilustrações de demonstração são desenhos vetoriais originais e não fingem representar jogos reais. Perfis e reviews de amostra são explicitamente fictícios.

## Sistema e implementação
- Quatro camadas existentes: tokens/font-face, temas, componentes, layouts; controllers e renderizadores PHP no mesmo DS. Capa e layout responsivo usam padrões no DS, sem CSS de página. Acabamento de pré-lançamento sem banco usa os mesmos arquivos.
- Header provisório; desktop 12 colunas com capa 8+4, notícias/reviews 7+5. Tablet 8 e mobile 4; alto contraste, foco, toggle sistema/claro/escuro e leitura sem JS quando o tema manual não estiver disponível.
- As artes de capa, trilho, Retro Lab e cards usam dimensões intrínsecas. Lead com fetchpriority; demais artes lazy. Não há anúncios em rede, rastreamento, form que colete dados ou carrossel automático.
- Tema respeita o menu editorial cadastrado e o núcleo CMS atual. Sem dados publicados não imprime notas, notícias de demonstração ou publicidade. Reservas são apenas demonstração, não integração CMS.
- Catálogo em `tools/design-lab`: abra `?direcao=next-level&pagina=catalog`. Componentes e variantes já presentes não equivalem ao inventário completo solicitado; controles administrativos, calendário, newsletter, mídia e score verdadeiro continuam pendentes.
- A verificação estática impede cores/dimensões literais fora de tokens/semântica e CSS fora do DS nos caminhos do tema; regras Next Level aceitam 768/1024/1440. Não é detector completo de duplicação semântica. Os breakpoints legados do laboratório foram preservados para a comparação anterior.

## Recursos
- Barlow Condensed Latin 700/800, Google Fonts, [código e licença](https://github.com/google/fonts/tree/main/ofl/barlowcondensed); Inter Latin variável 400–800 v21, Google Fonts, [autor e licença](https://github.com/rsms/inter). Ambos SIL OFL 1.1, avisos originais mantidos junto aos arquivos. Sem tráfego para Google durante a leitura. Confira o SHA-256 no inventário local.
- SVGs originais: Summit, Orbit, Console, Lab. São arte de apoio e têm alt vazio quando a informação equivalente já aparece no texto. Não são captura de interface nem arte oficial de jogo.
- Acessibilidade de referência: [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Aceitação
- Execute `python3 scripts/verify-design-system.py` e o smoke do projeto em WordPress local não indexável e MariaDB/MySQL descartável. Seed com `GAMESHOW_DISPOSABLE_DB=yes wp eval-file scripts/seed-demo.php` apenas após configurar o ambiente local. Nunca em produção.
- Rode `GAMESHOW_TEST_URL=http://127.0.0.1:43318 CHROME_EXECUTABLE=/caminho/chromium node tests/next-level.cjs` para sete rotas × seis larguras × dois temas. Para capturas, defina GAMESHOW_NEXT_CAPTURE_DIR. Com a mesma variável, `node tests/design-lab.cjs` gera as do catálogo.
- Não testar o fluxo local em produção. Não considerar validação gráfica em Chromium como validação em hardware, iOS, Firefox, Safari, leitores de tela ou métricas de usuários. O efeito de ausência de flash não foi filmado ou medido em rede lenta.
- Retomada: implementar conteúdo complementar e metadados de avaliações pelo CMS, verificar MySQL/WordPress da Hostinger, compor integração com o branch independente de histórico do Retro Lab. Não integrar a galeria nem o seed no deploy.

### Evidência de 15/12/2026
- Chromium 143 headless, PHP 8.4 e MariaDB 11.8.9 local: 84 cenários WordPress (home, matéria, review, Retro Lab, personagem, categoria e busca) e 12 do catálogo Next Level sem violações detectadas pelo axe no escopo das tags WCAG A/AA selecionadas. Não é declaração abrangente de conformidade.
- Smoke editorial confirmou revisão, restauração, agenda, publicar e retirar de HTML/RSS sem deploy. Verificação anterior de vínculos Retro Lab passou. 48 cenários históricos do laboratório também foram repetidos.
- [Página pública de preparação](https://enchanted-white-hippopotamus-04.hostingersite.com/): em 15/12 às 00h42 BRT devolveu HTTP 200 e bytes iguais a index.html de [PR #3](https://github.com/eduardoferreira81/gameshow/pull/3). Passou localmente em 12 combinações de viewport/tema com axe, foco e persistência. Isso não valida MySQL nem o CMS de produção.
