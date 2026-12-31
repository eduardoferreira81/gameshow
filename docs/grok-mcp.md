# Integração editorial MCP do Grok

## Endpoint e transporte

O endpoint é `https://<origem pública do Gameshow>/mcp/grok` e usa MCP Streamable HTTP. O servidor só é montado junto do CMS editorial já autenticado e habilitado. Em produção, a conexão precisa chegar ao Node como HTTPS, diretamente ou com `X-Forwarded-Proto: https` definido pelo proxy TLS confiável.

O endpoint exige `Authorization: Bearer <token>` com token exclusivo do Grok. O CMS guarda somente o SHA-256 do token. Não há autenticação por conta humana, pelo token do conector DOT nem por chave da API xAI.

## Ferramentas expostas

- `get_editorial_policy`: lê a política ativa e sua revisão.
- `search_catalog`: consulta registros publicados de fontes, mídias com direitos ativos, jogos, plataformas e integrantes da equipe. O slug do perfil editorial vai em `article.metadata.profile`.
- `find_articles`: consulta títulos, estados, fontes e datas para identificar cobertura duplicada.
- `create_draft` e `edit_draft`: criam/editam exclusivamente rascunhos `agent:grok`. Exigem que o artigo informe `metadata.profile` com um perfil ativo; a resposta retorna `editorialAssignment` para confirmar. Com `imageTestMode=true`, importam `metadata.mediaCandidates` e associam as imagens ao rascunho; a resposta informa `mediaImport`, os slugs e falhas. `submit_for_review` bloqueia a ausência de um perfil ativo.
- `submit_for_review`: encaminha um rascunho próprio ao fluxo de revisão humana.
- `publish_eligible`: pede publicação. Em cada chamada, o CMS verifica a permissão global, a autoria, a versão da política, fontes, conteúdo, mídia e todas as validações existentes. Modo de teste ou direitos de imagem pendentes sempre bloqueiam.

Nenhuma ferramenta de administração, consulta SQL ou publicação genérica é exposta.

## Imagens candidatas em modo de teste

Quando `get_editorial_policy` retornar `imageTestMode: true`, inclua no artigo `metadata.mediaCandidates` como uma lista de objetos com `url` HTTPS direta, `pageUrl` HTTPS da origem e `alt` descritivo. Após criar ou editar, o MCP baixa e valida cada imagem, grava o arquivo na biblioteca privada e cria um registro de mídia em rascunho com licença e estado pendentes. Ele associa a primeira imagem válida à capa se a capa estiver vazia e adiciona as demais a `metadata.mediaItems` e ao documento editorial quando disponível. Confira `mediaImport.status`, `mediaImport.imported`, `mediaImport.associated`, `mediaImport.slugs` e `mediaImport.failed`. `status: no_candidates` significa que o Grok não enviou candidatas ao CMS; `disabled` indica que o modo de teste está desligado. Só informe cadastro/associação confirmados pelos campos retornados. Mídia pendente pode aparecer no rascunho/revisão privada, mas nunca é autorizada por esse fluxo e bloqueia qualquer publicação. Com `imageTestMode: false`, use somente mídia autorizada já cadastrada.

## Vínculo de editor

Antes de criar ou enviar uma matéria à revisão, consulte `search_catalog` com `kind: profile`, escolha um perfil ativo cuja especialidade combine com o assunto principal e grave seu `slug` em `article.metadata.profile`. Para pauta de vários gêneros, escolha o perfil ativo mais próximo do foco principal da matéria, priorizando serviço/plataforma quando esse for o assunto central. Não deixe o campo vazio: `submit_for_review` recusará o envio e devolverá a lista de perfis ativos se o vínculo estiver ausente ou inválido.

## Token e permissão no CMS

Na área autenticada do CMS, abra **Configurações → Integração MCP do Grok**.

1. **Gerar token** cria uma credencial. O valor aparece uma vez na tela para copiar; o servidor não consegue recuperá-lo depois.
2. **Rotacionar token** invalida a credencial anterior imediatamente e mostra o novo valor uma vez.
3. **Revogar token** encerra o acesso.
4. **Ligar publicação autônoma** altera uma configuração persistente, global e auditada. O valor padrão é desligado. Com a opção desligada, o CMS recusa `publish_eligible` e preserva o rascunho ou a revisão.

Somente administradores autenticados podem usar esses controles. A tabela `gs_grok_mcp`, criada pela migração aditiva `011-grok-mcp.sql`, tem `autonomous_publish DEFAULT 0` e armazena o hash do token, nunca o token em claro.

## Configurar o Grok

No Grok web, adicione um conector MCP personalizado em **Connectors** com a URL acima e autenticação por cabeçalho estático:

```text
Authorization: Bearer <token copiado do CMS>
```

No Grok CLI, pode-se configurar o mesmo endpoint em `~/.grok/config.toml`:

```toml
[mcp_servers.gameshow]
url = "https://<origem pública do Gameshow>/mcp/grok"
headers = { Authorization = "Bearer ${GAMESHOW_GROK_MCP_TOKEN}" }
enabled = true
```

Defina `GAMESHOW_GROK_MCP_TOKEN` no ambiente seguro usado pelo Grok CLI, não no repositório. Para a xAI Responses API, use `type: "mcp"`, `server_url`, `server_label`, `authorization` e `allowed_tools` com os nomes acima. A documentação do Grok confirma Streamable HTTP/SSE e suporte a bearer estático; consulte [Remote MCP tools](https://docs.grok.com/developers/tools/remote-mcp) e [MCP support](https://docs.grok.com/grok-bot/mcp).

A assinatura do Grok não fornece a credencial de acesso do servidor Gameshow. A API xAI, quando usada, também pode exigir uma chave própria da xAI; ela é distinta do token MCP do Gameshow.

## Configuração operacional pendente

O projeto mantém as condições atuais de montagem do CMS: `GAMESHOW_MODE=editorial`, `GAMESHOW_CMS_ENABLED=yes` e `GAMESHOW_CMS_ORIGIN` HTTPS. A migração de schema `011-grok-mcp.sql` é aditiva e aplicada pelo inicializador editorial quando as migrações pendentes forem compatíveis. A política editorial ativa precisa receber a atualização versionada v1 por `node --env-file-if-exists=.env scripts/migrate-grok-editorial-policy-v1.mjs --apply` depois de confirmar a política existente; sem `--apply`, o comando só exibe o plano.

Na Hostinger, configure a origem HTTPS pública, o encaminhamento confiável de `X-Forwarded-Proto: https` e as condições de execução do CMS já aprovadas pelo operador. Depois, um administrador autorizado gera e copia o token no CMS e cadastra o conector no Grok. Não ative o CMS administrativo quando ele estiver intencionalmente desativado; nesse estado, a integração e seus controles permanecem indisponíveis até que a operação autorizada do CMS esteja habilitada.

Publicação autônoma permanece desligada até um administrador mudar essa opção no CMS.
