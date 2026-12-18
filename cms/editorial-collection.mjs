// Original editorial briefings based on public primary sources. No unplayed game receives a score.
const commons='https://commons.wikimedia.org/wiki/File:';
const mediaRows=[
 ['stk','STK_track_1.png','SuperTuxKart contributors','CC BY 1.0','https://creativecommons.org/licenses/by/1.0/','Corrida em pista de SuperTuxKart'],
 ['stk2','Supertuxkart-0.9-screenshot-7.jpg','SuperTuxKart contributors','CC BY 3.0','https://creativecommons.org/licenses/by/3.0/','Pista de SuperTuxKart 0.9'],
 ['0ad','0_A.D._game_screenshot_Discovery.jpg','Wildfire Games','CC BY-SA 3.0','https://creativecommons.org/licenses/by-sa/3.0/','Cena de 0 A.D.'],
 ['supertux','Supertux-checkpoint.png','SuperTux developers','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/','Ponto de controle em SuperTux'],
 ['freeciv','Freeciv_3d_french_screenshot.png','Jonas Klasse','CC BY 4.0','https://creativecommons.org/licenses/by/4.0/','Mapa de Freeciv em 3D'],
 ['openttd','OpenTTD-15.3-en.png','theki / OpenTTD','GPL v2','https://www.gnu.org/licenses/old-licenses/gpl-2.0.html','Tela de abertura de OpenTTD']
];
export const editorialMedia=mediaRows.map(([key,file,author,license,licenseUrl,alt])=>({
 slug:'collection-'+key,payload:{assetPath:'/assets/next-level/media/game-'+key+'.webp',
 sourceUrl:commons+file,proof:commons+file,credit:author+' · '+license+' · redimensionada e convertida para WebP',
 license,licenseUrl,alt,verified:true}
}));
editorialMedia.push(...[14,19,21].map(n=>({
 slug:'collection-factorio-'+n,payload:{
 assetPath:'/assets/next-level/media/game-factorio-'+n+'.webp',
 sourceUrl:'https://factorio.com/support/press-kit',proof:'https://factorio.com/support/press-kit',
 credit:'Wube Software · kit de imprensa, captura '+n+' · redimensionada e convertida para WebP',
 license:'Autorização pública de uso editorial do kit de imprensa',alt:'Captura oficial de Factorio '+n,verified:true}
})));
export const isEditorialAsset=p=>editorialMedia.some(x=>x.payload.assetPath===p);
export const critics=[
 ['lia-vetor','Lia Vetor','racing','Corridas','Corridas, física e desenho de pistas.'],
 ['ryuji-sato','Ryuji Sato','fighting','Luta','Sistemas de combate e jogos de luta.'],
 ['kika-alvor','Kika Alvor','rpg','RPG e JRPG','Narrativas, sistemas e progressão em RPGs.'],
 ['pixel','Pixel','retro','Retrogames','História dos consoles e jogos clássicos.'],
 ['nina-vale','Nina Vale','adventure','Aventura e plataforma','Exploração, movimento e desenho de fases.'],
 ['dante-moraes','Dante Moraes','strategy','Estratégia e simulação','Sistemas de gestão, mapas e planejamento.']
].map(([slug,title,portrait,specialty,description])=>({slug,payload:{title,description,specialty,
 portrait:'/assets/next-level/media/critic-'+portrait+'.webp',specialties:[specialty]}}));
export const companies=[
 ['capcom','Capcom','https://www.capcom.com/'],['nintendo','Nintendo','https://www.nintendo.com/'],
 ['sony','Sony Interactive Entertainment','https://www.playstation.com/'],['sega','Sega','https://www.sega.com/'],
 ['microsoft','Microsoft / Xbox','https://www.xbox.com/'],['square-enix','Square Enix','https://www.square-enix.com/'],
 ['rockstar','Rockstar Games','https://www.rockstargames.com/'],['supergiant','Supergiant Games','https://www.supergiantgames.com/'],
 ['wildfire','Wildfire Games','https://play0ad.com/'],['supertuxkart','SuperTuxKart','https://www.supertuxkart.net/']
].map(([slug,name,url])=>({slug:'company-'+slug,payload:{name,url,kind:'primary',category:'company',enabled:false}}));
const rows=[
 ['supertuxkart-pistas','SuperTuxKart além do kart: pistas e modos de corrida','guide','supertuxkart','Lia Vetor','lia-vetor','','stk',
 'SuperTuxKart é um jogo de corrida de código aberto com pistas e personagens próprios. A documentação apresenta modos de história, corrida e disputas entre jogadores.',
 'Para começar, experimente uma pista no modo de corrida e observe os pontos em que pode usar os itens. Uma volta sem buscar a vitória ajuda a reconhecer curvas e atalhos.',
 'O multiplayer local e o online exigem configurações diferentes. Confira a documentação do projeto antes de organizar uma partida com amigos.'],
 ['supertux-fases','SuperTux: como ler as fases de um jogo de plataforma','guide','supertux','Nina Vale','nina-vale','','supertux',
 'SuperTux recupera convenções dos jogos de plataforma em duas dimensões. A progressão depende de saltos, obstáculos e exploração do cenário.',
 'Ao encontrar um ponto de controle, observe o caminho antes de avançar. Identificar plataformas e inimigos ajuda a escolher o momento do próximo salto.',
 'A imagem mostra um ponto de controle. A versão instalada pode ter fases e recursos diferentes dos mostrados nessa captura histórica.'],
 ['openttd-transporte','OpenTTD: um guia para montar sua primeira rede','guide','openttd','Dante Moraes','dante-moraes','','openttd',
 'OpenTTD é uma reimplementação aberta de Transport Tycoon Deluxe. A proposta coloca o jogador à frente de uma empresa que transporta passageiros e cargas.',
 'Escolha duas cidades próximas e examine a demanda por passageiros. Uma linha simples permite observar custos e receitas antes de ampliar a rede.',
 'Quando houver mais veículos, verifique congestionamentos e tempo de espera. O manual do projeto explica as diferenças entre transportes rodoviários, ferroviários, aéreos e marítimos.'],
 ['0ad-economia','0 A.D.: entendendo a economia de uma partida','guide','0 A.D.','Dante Moraes','dante-moraes','','0ad',
 '0 A.D. é um jogo aberto de estratégia em tempo real ambientado na Antiguidade. A economia e as unidades militares compartilham a atenção do jogador.',
 'Uma abertura simples começa por identificar recursos próximos à base. Distribuir trabalhadores entre tarefas ajuda a manter a produção enquanto você observa o mapa.',
 'Antes de avançar, procure rotas seguras e pontos de interesse. As regras e unidades podem mudar entre versões; consulte a documentação do projeto para detalhes atuais.'],
 ['freeciv-cidades','Freeciv: um olhar sobre cidades e expansão','analysis','Freeciv','Dante Moraes','dante-moraes','','freeciv',
 'Freeciv organiza a estratégia em turnos em torno do desenvolvimento de uma civilização. O mapa conecta decisões sobre cidades, exploração e pesquisa.',
 'A posição de uma cidade muda seu acesso a recursos e suas possibilidades de crescimento. Expandir rapidamente também exige atenção à defesa e às rotas.',
 'A captura apresenta a interface gráfica do projeto. As opções variam conforme servidor, regras escolhidas e versão instalada.'],
 ['street-fighter-6-modos','Street Fighter 6 e seus três espaços de combate','analysis','Street Fighter 6','Ryuji Sato','ryuji-sato','','',
 'Street Fighter 6 organiza sua experiência em World Tour, Fighting Ground e Battle Hub, segundo a página do jogo. Cada espaço atende a uma forma diferente de entrar na série.',
 'World Tour apresenta um percurso para criar e desenvolver um lutador. Fighting Ground concentra partidas e treinamento, enquanto Battle Hub oferece um ambiente social online.',
 'Para quem está começando, vale comparar as opções de controle disponíveis na edição escolhida e reservar tempo para praticar. Recursos online dependem da plataforma e da conexão.'],
 ['final-fantasy-vii-rebirth-rpg','Final Fantasy VII Rebirth: como o combate combina ação e comandos','analysis','Final Fantasy VII Rebirth','Kika Alvor','kika-alvor','','',
 'Final Fantasy VII Rebirth é a segunda parte do projeto que recria a história do RPG original em três jogos. A aventura amplia a exploração depois dos eventos de Midgar.',
 'O combate mistura movimentação em tempo real com comandos que consomem a barra ATB. Trocar de integrante permite explorar funções diferentes durante um confronto.',
 'As habilidades de sinergia criam oportunidades de combinar personagens. Esta análise é documental e não atribui uma nota de experiência prática.'],
 ['hades-estrutura','Hades: por que cada tentativa conta uma parte da história','analysis','Hades','Kika Alvor','kika-alvor','','',
 'Hades combina combate de ação e estrutura de roguelite. A apresentação oficial descreve uma fuga do submundo em que as tentativas se relacionam com a narrativa.',
 'Os encontros e as escolhas de melhorias mudam o caminho de cada tentativa. O retorno à casa de Hades abre novas conversas e opções de progressão.',
 'A repetição é parte central da proposta. Quem prefere uma campanha linear deve considerar esse ritmo antes de escolher o jogo. A análise usa a descrição pública do estúdio.'],
 ['factorio-automacao','Factorio: o papel da logística na construção de fábricas','analysis','Factorio','Dante Moraes','dante-moraes','','',
 'Factorio coloca a construção e a manutenção de uma fábrica no centro da experiência. O jogador combina recursos e máquinas para criar cadeias de produção.',
 'Uma linha que funciona em pequena escala pode apresentar gargalos quando a demanda cresce. Observar entradas, saídas e transporte ajuda a identificar onde a produção para.',
 'O jogo também oferece multiplayer e suporte a modificações. O material de apresentação do estúdio descreve essas opções; esta análise não inclui teste de desempenho.'],
 ['astro-bot-plataforma','Astro Bot e a linguagem dos controles do PS5','analysis','Astro Bot','Nina Vale','nina-vale','','',
 'Astro Bot é uma aventura de ação da Team Asobi para PS5. A apresentação oficial destaca o uso do controle DualSense e a variedade de mundos.',
 'Os gatilhos adaptáveis e a resposta tátil podem comunicar diferenças entre ações. Ao comparar modos de jogo, vale observar como esses sinais acompanham as mudanças de cenário.',
 'A ficha oficial traz informações sobre idiomas e recursos. Consulte também as opções de acessibilidade disponíveis na plataforma antes de jogar.'],
 ['sega-saturn-historia','Sega Saturn: discos, arcade e uma geração de transição','retro','Sega Saturn','Pixel','pixel','sega-saturn','',
 'O Sega Saturn estreou no Japão em 1994. A plataforma usava CDs e recebeu jogos de ação, luta e conversões de arcade.',
 'A combinação de componentes de processamento exigia atenção à distribuição do trabalho. O catálogo japonês oferece exemplos de como diferentes estúdios exploraram o hardware.',
 'O arquivo da Sega registra jogos e acessórios por edição. Datas e disponibilidade variam por região, então confira a ficha do modelo antes de comparar lançamentos.'],
 ['ps5-ssd-guia','PS5: o que conferir antes de instalar um SSD M.2','guide','PlayStation 5','Pixel','pixel','playstation-5','',
 'O PS5 aceita SSDs M.2 compatíveis para expandir o armazenamento de jogos. A Sony publica requisitos de dimensões, interface e dissipação de calor.',
 'Antes de comprar, compare as especificações do SSD e do dissipador com o suporte oficial. Desligue o console e siga as instruções da Sony para abrir a tampa e instalar a unidade.',
 'Um dispositivo USB pode armazenar jogos de PS5, mas para executá-los é necessário movê-los para o armazenamento interno ou para um M.2 compatível. Faça backup antes de alterar o armazenamento.']
];
const refs={
 supertuxkart:['SuperTuxKart: descoberta','https://www.supertuxkart.net/pt_BR/Discover'],
 supertux:['SuperTux: projeto','https://www.supertux.org/'],
 openttd:['OpenTTD: manual','https://wiki.openttd.org/pt/Manual/Main%20Page'],
 '0ad':['0 A.D.: sobre o jogo','https://play0ad.com/about/'],
 freeciv:['Freeciv: projeto','https://www.freeciv.org/'],
 'street-fighter-6':['Capcom: Street Fighter 6','https://www.streetfighter.com/6/'],
 'final-fantasy-vii-rebirth':['PlayStation: Final Fantasy VII Rebirth','https://www.playstation.com/pt-br/games/final-fantasy-vii-rebirth/'],
 hades:['Supergiant Games: Hades','https://www.supergiantgames.com/games/hades/'],
 factorio:['Factorio: conteúdo oficial','https://www.factorio.com/game/content'],
 'astro-bot':['PlayStation: Astro Bot','https://www.playstation.com/pt-br/games/astro-bot/'],
 'sega-saturn':['Sega: histórico do Saturn','https://www.sega.jp/history/hard/segasaturn/index.html'],
 'playstation-5':['PlayStation: instalação de SSD','https://www.playstation.com/pt-br/support/hardware/ps5-install-m2-ssd/']
};
const keys=['supertuxkart','supertux','openttd','0ad','freeciv','street-fighter-6','final-fantasy-vii-rebirth','hades','factorio','astro-bot','sega-saturn','playstation-5'];
export const collectionArticles=rows.map(([slug,title,type,game,byline,profile,consoleId,media,...paragraphs],i)=>{
 const [name,url]=refs[keys[i]];
 return {slug,title,type,factState:'confirmed',summary:paragraphs[0],body:paragraphs.join('\n'),
  metadata:{profile,game,console:consoleId,media:media?'collection-'+media:slug==='factorio-automacao'?'collection-factorio-14':null,
   ...(slug==='factorio-automacao'?{mediaLayout:'inline',mediaItems:[{media:'collection-factorio-14',after:0},{media:'collection-factorio-19',after:1},{media:'collection-factorio-21',after:2}]}:{}),
   sources:[{name,url,kind:'primary',evidence:'Documentação pública do projeto ou fabricante consultada para a descrição editorial.'}],
   tags:[game],platforms:[]}};
});
export const games=keys.map((slug,i)=>({slug,payload:{title:rows[i][3],description:rows[i][1],
 profile:rows[i][5],sources:[refs[slug]],genre:critics.find(c=>c.slug===rows[i][5])?.payload.specialty??''}}));

const newsRows=[
 ['xbox-anuncios-game-awards-2026','Xbox reúne anúncios do The Game Awards 2026','news','The Game Awards 2026','Nina Vale','nina-vale',
 'A Xbox Wire publicou em 10 de dezembro um resumo dos anúncios apresentados no The Game Awards. Entre os destaques citados estão o retorno de The Simpsons: Hit & Run e novidades de Spyro: A Realm Beyond.',
 'O texto também menciona Forza Horizon 6: Racers Paradise. A apresentação descreve opções de personalização visual e informa que uma atualização gratuita acompanha a expansão.',
 'A publicação reúne projetos em etapas diferentes. Para datas e plataformas, consulte os anúncios individuais e confira a região da sua loja antes de planejar uma compra.',
 'https://news.xbox.com/en-us/2026/12/10/new-xbox-announcements-from-the-game-awards-2026/'],
 ['game-pass-dezembro-2026','Xbox detalha entradas de dezembro no Game Pass','news','Xbox Game Pass','Dante Moraes','dante-moraes',
 'Em 1º de dezembro, a Xbox Wire divulgou uma lista de entradas do Game Pass para o mês. A seleção separa títulos disponíveis no momento da publicação de entradas previstas.',
 'O anúncio inclui Hela: of Mice & Magic e apresenta opções distintas de acesso conforme o plano. A lista também informa plataformas para cada título.',
 'O catálogo de assinatura muda ao longo do tempo. Antes de baixar, confira o plano, a região e a disponibilidade na página oficial do serviço.',
 'https://news.xbox.com/en-us/2026/12/01/xbox-game-pass-december-2026-wave-1/'],
 ['nintendo-switch-dezembro-2026','Nintendo lista lançamentos de dezembro para Switch','news','Nintendo Switch','Pixel','pixel',
 'A Nintendo britânica publicou em 30 de novembro uma seleção de jogos previstos para dezembro. A lista inclui versões para Nintendo Switch e Nintendo Switch 2.',
 'Entre os exemplos estão Xenoblade Chronicles 3 – Nintendo Switch 2 Edition e Professor Layton and the New World of Steam. A publicação identifica a plataforma de cada item.',
 'As datas citadas são as da publicação britânica e podem mudar. Confira a loja da sua região para confirmar preço, idioma e disponibilidade local.',
 'https://www.nintendo.com/en-gb/News/2026/December/Upcoming-Games-December-2026-3255475.html'],
 ['xbox-jogos-14-18-dezembro','Xbox destaca jogos da semana de 14 a 18 de dezembro','news','Xbox','Lia Vetor','lia-vetor',
 'A seleção semanal da Xbox Wire, publicada em 11 de dezembro, reuniu jogos previstos para a semana de 14 a 18 de dezembro. As datas são as divulgadas pela Microsoft para o mercado da publicação.',
 'Sanitarium Enhanced aparece na lista com suporte a controle e mudanças de qualidade de vida. A edição retoma a aventura de horror psicológico originalmente lançada para PC em 1998.',
 'A seleção também apresenta títulos com Xbox Play Anywhere. O selo indica compatibilidade entre plataformas específicas; consulte a página de cada produto antes de comprar.',
 'https://news.xbox.com/en-us/2026/12/11/next-week-on-xbox-new-games-for-december-14-to-18/']
];
collectionArticles.push(...newsRows.map(([slug,title,_,game,byline,profile,...tail])=>{
 const url=tail.pop(),body=tail.join('\n');
 return {slug,title,type:'news',factState:'official',summary:tail[0],body,
  metadata:{profile,game,tags:[game],sources:[{name:'Comunicado oficial do fabricante',url,kind:'primary',evidence:'Data e informações atribuídas à publicação original.'}]}};
}));
