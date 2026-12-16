import {createElement as h} from 'react';
import {Alert,Badge,Breadcrumbs,Button,Checkbox,DataTable,Dialog,Disclosure,Divider,Drawer,EmptyState,ErrorState,Grid,Heading,IconButton,Inline,Input,Link,Pagination,Radio,Select,Skeleton,Stack,Switch,Tabs,Text,Textarea,Tooltip} from './primitives.mjs';

const section = (id,title,...children) => h('section',{className:'ds-library-section','aria-labelledby':id},h(Stack,{gap:'lg'},h(Heading,{id},title),...children));
const tokenList = [
  ['background','Fundo','--bg'],['panel','Superfície','--panel'],['ink','Texto','--ink'],
  ['muted','Texto secundário','--muted'],['border','Borda','--line'],['action','Ação primária','--action'],
  ['link','Link em superfície','--alt'],['focus','Foco visível','--focus']
];
export function PrimitiveCatalog() {
  return h('section',{'aria-labelledby':'ds-library-title'},
    h(Stack,{gap:'lg'},
      h(Heading,{id:'ds-library-title'},'Biblioteca compartilhada'),
      h(Text,null,'Os exemplos são reais e não gravam dados. Use o controle de tema do portal para comparar claro e escuro.'),
      h(Divider),
      section('ds-tokens','Tokens semânticos',
        h('dl',{className:'ds-grid ds-semantics'},tokenList.map(([id,label,token])=>h('div',{key:id},
          h('dt',null,h('span',{className:'ds-swatch ds-swatch--'+id,'aria-hidden':'true'}),label),
          h('dd',null,h('code',null,token))))),
        h(Text,{muted:true},'Inter para interface e leitura; Barlow para títulos. Escala centralizada de espaçamento, raios e foco.')),
      section('ds-actions','Ações',
        h(Inline,null,
          h(Button,null,'Primário'),h(Button,{variant:'secondary'},'Secundário'),h(Button,{variant:'tertiary'},'Terciário'),
          h(Button,{variant:'danger'},'Ação destrutiva'),h(Button,{disabled:true},'Indisponível'),
          h(Button,{busy:true},'Salvando…'),h(IconButton,{name:'plus',label:'Exemplo de botão com ícone'}),
          h(Link,{href:'#ds-fields'},'Link para os campos'))),
      section('ds-fields','Campos e preferências',
        h(Grid,null,
          h(Input,{id:'ds-example-title',label:'Título editorial',hint:'Use um título curto e descritivo.',defaultValue:'Laboratório de consoles'}),
          h(Input,{id:'ds-example-slug',label:'Identificador',defaultValue:'laboratório?',error:'Use apenas letras minúsculas sem acento e hífens.'}),
          h(Input,{id:'ds-example-frozen',label:'Estado bloqueado',defaultValue:'Em revisão',disabled:true}),
          h(Select,{id:'ds-example-section',label:'Seção editorial',options:[{value:'news',label:'Notícias'},{value:'retro',label:'Retro Lab'}],defaultValue:'retro'})),
        h(Textarea,{id:'ds-example-summary',label:'Resumo',hint:'Um parágrafo para destacar a matéria.'}),
        h(Inline,null,h(Checkbox,{id:'ds-example-flag',label:'Fixar no topo',defaultChecked:true}),
          h(Switch,{id:'ds-example-feature',label:'Destaque ativo'})),
        h('fieldset',null,h('legend',null,'Visibilidade'),
          h(Inline,null,h(Radio,{id:'ds-example-private',name:'ds-example-visibility',value:'private',label:'Privada',defaultChecked:true}),
            h(Radio,{id:'ds-example-public',name:'ds-example-visibility',value:'public',label:'Pública'})))),
      section('ds-feedback','Estados e avisos',
        h(Inline,null,...[['neutral','Rascunho'],['info','Em revisão'],['success','Aprovado'],['warning','Pendente'],['error','Bloqueado']]
          .map(([tone,label])=>h(Badge,{key:tone,tone},label))),
        h(Grid,null,h(Alert,{tone:'success',title:'Alteração pronta'},'A revisão pode começar.'),
          h(Alert,{tone:'warning',title:'Falta uma fonte'},'Inclua a referência antes de publicar.'),
          h(EmptyState,{title:'Nenhuma matéria encontrada',actions:h(Link,{href:'#ds-fields'},'Rever filtros')},'Altere os filtros e tente de novo.'),
          h(ErrorState,{title:'Não foi possível salvar',actions:h(Button,{variant:'secondary'},'Tentar novamente')},'O rascunho permanece aberto.')),
        h(Skeleton,{label:'Carregando matérias…'}),
        h(DataTable,{caption:'Estados de matérias demonstrativas',
          columns:[{key:'article',label:'Matéria',heading:true},{key:'state',label:'Estado editorial'}],
          rows:[{id:'ds-table-1',cells:{article:'Circuitos clássicos',state:'Rascunho'}},
                {id:'ds-table-2',cells:{article:'Biblioteca retrô',state:'Em revisão'}}]})),
      section('ds-navigation','Navegação e sobreposições',
        h(Breadcrumbs,{label:'Exemplo de localização',items:[{label:'Biblioteca',href:'#ds-library-title'},{label:'Navegação',current:true}]}),
        h(Tabs,{id:'ds-example-tabs',label:'Visões da mesa de matérias',items:[
          {slug:'queue',label:'Fila',children:h(Text,null,'Matérias aguardando edição ou revisão.')},
          {slug:'history',label:'Histórico',children:h(Text,null,'Versões anteriores da matéria.')}
        ]}),
        h(Pagination,{label:'Exemplo de paginação',links:[
          {href:'#ds-actions',label:'1'}, {href:'#ds-navigation',label:'2',current:true}, {href:'#ds-fields',label:'3'}
        ]}),
        h(Disclosure,{label:'Quando usar uma caixa de aviso?'},h(Text,null,'Use para informar algo que precisa de atenção. Não use só como decoração.')),
        h(Inline,null,
          h(Dialog,{id:'ds-example-dialog',title:'Confirmar ação',label:'Abrir diálogo'},h(Text,null,'O foco fica no diálogo até fechá-lo.')),
          h(Drawer,{id:'ds-example-drawer',title:'Opções de revisão',label:'Abrir painel lateral'},h(Text,null,'O painel lateral usa o mesmo comportamento acessível.')),
          h(Tooltip,{id:'ds-example-tooltip',label:'Ajuda sobre revisões'},'Revisões não alteram a publicação existente.')))));
}
