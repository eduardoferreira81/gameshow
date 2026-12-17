# Next Level: validação da homepage

O layout é entregue separadamente do CMS. Esta etapa não altera o WordPress de contingência, o MySQL, o painel administrativo ou a política de indexação.

## Referência e método

Compare o PNG aprovado pelo proprietário (1199 × 1312, 16/12/2026) com uma captura real da home SSR na mesma escala. O PNG privado não é dependência de runtime nem foi recortado para produzir a interface. Ilustrações e texto de demonstração podem diferir; o CTA secundário tem o rótulo intencional **Mais análises**. Confirme também ambas as paletas, foco, destinos das ações, carregamento de mídia e ausência de overflow nos viewports da suíte.

1. Execute `npm ci`, `npm test`, `npm run build` e `python scripts/verify-next-level.py`.
2. Inicie o servidor de prévia e execute `npm run test:preview` apontando `GS_TEST_URL` e `CHROME_EXECUTABLE` para sua instância e navegador de teste. A injeção de axe pode usar `GS_TEST_CSP_BYPASS=1` somente no contexto de teste, sem mudar a configuração do servidor.
3. Compare original e render atual, incluindo primeira dobra, botões, faixas, destaques e ritmo vertical. Mantenha o catálogo e o portal usando os mesmos tokens.

## Comparação interna, ainda não homologada

Em 1199 px, a capa mede aproximadamente 834 × 312 px. O CTA primário começa em x48 (cerca de x49 na referência) e as três matérias secundárias têm imagens à direita. O rótulo demo continua explícito e as imagens são as do catálogo existente, não o conteúdo ilustrativo do print. O contraste do secundário é independente do tema.

Ainda falta aproximar a composição do cabeçalho, os deslocamentos verticais, a área de anúncios, os blocos inferiores e a geometria fina das faixas. Testes funcionais não substituem a conferência visual. Não há homologação ou publicação desta etapa.

### Rodada de ritmo vertical

Em React SSR (1199 × 1312, tema escuro), a altura do cabeçalho da home passou de 72 px para 64 px, o topo da capa de y80 para y72, o CTA primário de y316 para y308, e a linha de calendário/Retro Lab de y815 para cerca de y758. No PNG, os alvos correspondentes são aproximadamente y69, y302 e y709. Não houve mudança de altura do cabeçalho nas páginas internas.

A captura original mostra o ícone de reprodução e a seta no CTA primário e nenhum ícone no secundário. A suíte agora exige as duas ações, seus destinos e a variante oficial React; o cenário estático preserva a apresentação equivalente. Os 44 px de área interativa não devem ser confundidos com a altura visível da arte do botão.

### Painéis do segundo bloco

Na home, o painel Retro Lab agora usa cabeçalho, arte, texto e CTA num único cartão com área de links independente. A medição SSR em 1199 × 1312 no tema escuro caiu de cerca de 404 px para 302 px de altura; o topo permanece em y758. A rota Retro Lab conserva a apresentação e o conteúdo próprios. Os painéis de redação e mais conteúdos ganharam o mesmo contorno e superfície, sem alterar os links ou o tamanho dos ícones já calibrados. A suíte garante heading/nome da região, quatro destinos, acesso ao catálogo e área interativa do CTA. Estas verificações não equivalem à aprovação visual ou publicação.
