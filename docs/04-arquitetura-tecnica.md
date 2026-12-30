# ETAPA 2 — Arquitetura Técnica

## 1. Princípios

1. **100% offline.** Nenhuma API externa, nenhum login, nenhum serviço pago e nenhuma fonte ou biblioteca carregada da internet. Tudo vem dentro da pasta.
2. **Conteúdo separado dos dados da aluna.** Apostilas, questões e mapas são **conteúdo estático, somente leitura**, versionado no projeto. O progresso da aluna fica no **IndexedDB** e aponta para o conteúdo por **IDs estáveis** (`POR-C01`, `Q-POR-0001`). Atualizar o conteúdo nunca apaga o histórico.
3. **Rastreabilidade obrigatória.** Todo capítulo e toda questão declaram os tópicos do edital (`POR-T01`...). Um validador impede que entre conteúdo sem esse vínculo.
4. **Sem dados fictícios.** Painéis e gráficos mostram estados vazios ("Você ainda não resolveu questões") em vez de números de exemplo.
5. **Sem promessas.** Não há nota de corte, previsão de aprovação nem nota oficial de redação. Só aparecem os critérios mínimos que constam no edital.

## 2. Tecnologias

| Camada | Escolha | Por quê |
|---|---|---|
| Interface | HTML5 + CSS3 (variáveis CSS, Grid, Flexbox) | Sem dependências, leitura confortável, fácil de imprimir |
| Lógica | JavaScript puro (ES2020) em **scripts clássicos** (namespace `window.TJSP`) | Módulos ES (`type="module"`) e `fetch()` de JSON **são bloqueados** pelo navegador quando o arquivo é aberto por `file://`. Scripts clássicos funcionam por duplo clique. |
| Conteúdo (fonte) | Arquivos **JSON** em `conteudo/` | Formato pedido, fácil de validar e de editar |
| Conteúdo (execução) | JSON **empacotado em `.js`** (`TJSP.dados.registrar(...)`) em `app/dados/` | Permite carregar o JSON também por `file://` |
| Dados da aluna | **IndexedDB** (camada própria `TJSP.db`) | Grande capacidade e transações |
| Configurações simples | LocalStorage (apenas tema de impressão, último menu aberto, tamanho de fonte) | Conforme o pedido |
| Gráficos | SVG gerado pelo próprio código (barras, linhas, rosca) | Sem bibliotecas externas e nítido na impressão |
| Mapas mentais | SVG gerado a partir de JSON hierárquico | Legível em tela e no papel, fundo claro |
| Impressão/PDF | Página `imprimir.html` + CSS `@media print` + **Paged.js** (MIT, copiado para `app/vendor/`) | Capa, sumário com número de página, numeração e cabeçalhos |
| Ferramentas do autor | Node.js (só no computador de desenvolvimento) | Empacotar, validar e gerar PDFs. **A aluna não precisa de Node.** |

## 3. Estratégia offline e de inicialização

São dois modos, com os mesmos arquivos:

| Modo | Como abrir | Uso recomendado |
|---|---|---|
| **A. Inicializador local (recomendado)** | Duplo clique em `Iniciar TJSP 2027.cmd`. Ele roda `ferramentas/servidor-local.ps1`, um servidor estático em PowerShell que já vem no Windows e não precisa de instalação nem de internet. O navegador abre em `http://localhost:8027`. | Uso diário. A origem é estável, o que torna a persistência mais confiável. Permite pedir armazenamento persistente (`navigator.storage.persist()`), usar o Service Worker e **instalar como aplicativo** pelo Edge ou pelo Chrome. |
| **B. Duplo clique em `app/index.html`** | Abre por `file://` | Alternativa quando o inicializador não puder ser usado. Todas as funções continuam disponíveis. |

> **Atenção sobre os dados:** o navegador guarda o IndexedDB separado por "origem". Por isso, os dados do modo A e do modo B **não se misturam**. A plataforma mostra em Configurações qual modo está em uso, recomenda usar sempre o mesmo e oferece o backup para migrar de um modo para o outro.

A persistência será testada na Etapa 6 nos dois modos, no Edge e no Chrome: fechar o navegador, reabrir e conferir os dados.

## 4. Estrutura de pastas

```
C:\Projetos\TJSP2027\
├── README.md                      Como abrir, usar, fazer backup
├── Iniciar TJSP 2027.cmd          Inicializador (modo A)
├── docs\                          Análise, matriz, cronograma, arquitetura
├── fontes\
│   ├── edital-02-2026-escrevente-tjsp.pdf
│   └── legislacao\                Textos oficiais + registro de data de consulta
│       └── registro-de-consultas.json
├── conteudo\                      FONTE do conteúdo (JSON, editável)
│   ├── edital\topicos.json        92 tópicos (IDs POR-T01 ...)
│   ├── cronograma\plano-base.json 95 dias do plano ajustado
│   ├── apostilas\<disciplina>\<capitulo>.json
│   ├── questoes\<disciplina>.json
│   ├── mapas\<disciplina>.json
│   └── redacao\temas.json
├── ferramentas\                   Uso do autor (Node), não da aluna
│   ├── servidor-local.ps1
│   ├── empacotar.mjs              conteudo\*.json → app\dados\*.js
│   ├── validar-conteudo.mjs       Regras de qualidade (ver §6)
│   └── gerar-pdfs.mjs             PDFs prontos via navegador headless
├── pdf\                           PDFs gerados das apostilas
└── app\                           A APLICAÇÃO
    ├── index.html                 Casca única (menu + área de conteúdo)
    ├── imprimir.html              Versão para impressão/PDF de um capítulo
    ├── manifest.webmanifest       Instalação como app (modo A)
    ├── sw.js                      Service Worker (cache offline, modo A)
    ├── css\
    │   ├── tokens.css             Cores, tipografia, espaçamentos
    │   ├── base.css  layout.css  componentes.css
    │   ├── apostila.css           Tipografia de leitura prolongada
    │   └── impressao.css          Regras @page e @media print
    ├── js\
    │   ├── nucleo\                db.js, estado.js, roteador.js, datas.js, eventos.js, util.js
    │   ├── servicos\              cronograma.js, progresso.js, questoes.js, simulados.js,
    │   │                          revisoes.js, redacao.js, desempenho.js, backup.js, rastreabilidade.js
    │   ├── componentes\           cartao.js, grafico-svg.js, mapa-mental.js, questao.js,
    │   │                          cronometro.js, modal.js, aviso.js
    │   └── telas\                 (uma por item do menu; ver §5)
    ├── dados\                     GERADO pelo empacotador (não editar à mão)
    ├── vendor\paged.polyfill.js   Paged.js (licença MIT incluída)
    └── assets\                    Logo próprio, ícones SVG
```

## 5. Componentes da interface e navegação

**Menu lateral** (no celular, vira gaveta com botão ☰), agrupado para levar ao conteúdo em poucos cliques:

| Grupo | Itens |
|---|---|
| Hoje | **Início** (painel) · **Revisar hoje** · **Cronograma** |
| Estudar | **Biblioteca** (apostilas) · **Mapas mentais** · **Edital e Rastreabilidade** |
| Praticar | **Banco de questões** · **Simulados** · **Redação** (laboratório) |
| Acompanhar | **Minha evolução** · **Caderno de erros** · **Favoritos** · **Histórico** |
| Sistema | **Configurações** (perfil, horários, backup e restauração, sobre e avisos legais) |

Roteamento por `#hash` (ex.: `#/biblioteca/POR-C01/secao-7`). Funciona por `file://`, permite voltar e avançar e guardar favoritos no navegador.

**Fluxo principal de uma sessão de estudo (2 cliques a partir do Início):**
```
Início → [Próxima atividade: "Português — Cap. 1"] → Modo Sessão
   Modo Sessão = cronômetro com as 5 etapas (10/55/30/20/5 min)
     1. Revisão do conteúdo anterior   → itens do "Revisar hoje"
     2. Conteúdo novo                  → apostila do capítulo
     3. Exemplos resolvidos e anotações→ seção da apostila + bloco de notas
     4. Questões                       → questões do capítulo
     5. Registro de erros e dúvidas    → caderno de erros + campo de dúvidas
   → [Concluir sessão] → registra o tempo, marca a atividade e agenda as revisões
```

**Telas** (`js/telas/`): `inicio`, `revisar-hoje`, `cronograma`, `biblioteca`, `capitulo`, `mapas`, `edital`, `questoes`, `questao-avulsa`, `simulados`, `simulado-execucao`, `simulado-resultado`, `redacao-lista`, `redacao-editor`, `evolucao`, `caderno-erros`, `favoritos`, `historico`, `configuracoes`, `sessao`.

**Identidade visual** (`tokens.css`): fundo `#F7F8FA`, cartões brancos, azul-marinho `#1B2A4A` como cor principal, laranja escuro `#C2410C` como destaque (com contraste AA sobre branco), texto `#1F2937`. Fonte de sistema (Segoe UI / system-ui), sem download. Texto da apostila com 17–18px, linhas de 70 caracteres e entrelinha de 1,6. Animações mínimas e respeito a `prefers-reduced-motion`. Tema claro por padrão. Logotipo próprio, sem brasões, logotipos ou cores institucionais do TJSP ou da VUNESP. O aviso de independência aparece no rodapé, em Configurações → Sobre e na capa dos PDFs.

## 6. Modelo de dados

### 6.1 Conteúdo (estático, JSON)

**Tópico do edital** (`conteudo/edital/topicos.json`)
```json
{ "id": "POR-T01", "bloco": "I", "disciplina": "portugues",
  "texto": "Análise, compreensão e interpretação de diversos tipos de textos verbais, não verbais, literários e não literários.",
  "referencia": "Anexo VIII, Bloco I, item 1", "questoesNaProva": 16 }
```

**Capítulo** (`conteudo/apostilas/portugues/POR-C01.json`). As 20 seções obrigatórias são validadas.
```json
{ "id": "POR-C01", "disciplina": "portugues", "numero": 1,
  "titulo": "Compreensão e interpretação de textos",
  "topicosEdital": ["POR-T01", "POR-T02", "POR-T03"],
  "versao": "1.0.0", "atualizadoEm": "2026-10-30",
  "referenciasNormativas": [],
  "secoes": {
    "objetivo": "...", "oQueVaiAprender": ["..."], "explicacaoInicial": [/* blocos */],
    "conceitosFundamentais": [], "explicacaoAprofundada": [], "exemplosPraticos": [],
    "exemplosResolvidos": [], "comoVunespCobra": [], "errosComuns": [],
    "quadroMemorizacao": {}, "mapaMental": "MAPA-POR-C01",
    "exerciciosFixacao": ["EX-POR-C01-01"], "questoesEstiloVunesp": ["Q-POR-0001"],
    "gabaritoComentado": "auto", "resumo": [], "revisaoRapida": [],
    "tarefaPratica": {}, "criterioDominio": { "acertoMinimo": 0.8, "descricao": "..." }
  } }
```
Os "blocos" de texto são tipados: `paragrafo`, `definicao` (termo + explicação simples), `atencao`, `exemplo`, `texto-de-treino`, `tabela`, `fluxograma`, `frase-marcada` (frase com marcações gramaticais), `passo-a-passo`, `artigo-de-lei` (texto oficial + fonte + data de consulta) e `complementar` (selo "não está no edital").

**Questão** (`conteudo/questoes/portugues.json`)
```json
{ "id": "Q-POR-0001", "categoria": "autoral",
  "origem": { "tipo": "autoral", "autoria": "TJSP Aprovação 2027", "aviso": "Questão autoral no estilo da banca. Não é questão oficial." },
  "disciplina": "portugues", "assunto": "Interpretação", "subassunto": "Inferência",
  "topicosEdital": ["POR-T02"], "capitulo": "POR-C01", "dificuldade": 2,
  "textoBase": "TXT-POR-C01-02", "enunciado": "...",
  "alternativas": { "A": "...", "B": "...", "C": "...", "D": "...", "E": "..." },
  "correta": "C", "justificativa": "...",
  "porQueErradas": { "A": "...", "B": "...", "D": "...", "E": "..." } }
```
`categoria` ∈ `autoral` | `oficial` | `revisao`. Uma questão **oficial** só é aceita pelo validador se tiver `origem.banca`, `origem.prova`, `origem.ano`, `origem.fonteUrl` e `origem.permissaoReproducao` preenchidos. Nenhuma questão oficial será criada sem fonte verificável.

### 6.2 Dados da aluna (IndexedDB `tjsp2027`, versão de esquema 1)

| Store | Chave | Conteúdo principal |
|---|---|---|
| `perfil` | `"aluna"` | nome, nível, data da prova, dias e minutos por dia, experiência em redação |
| `config` | chave | preferências (minutos por etapa, caracteres por linha da redação, modo de abertura) |
| `planoSessoes` | `id` | dia planejado: `data`, `capituloId`, `tipo` (conteúdo/revisão/simulado/redação/descanso), `status` (pendente/concluída/atrasada/reprogramada/pulada), `dataOriginal`, `opcional` |
| `registrosEstudo` | auto | início, fim, minutos efetivos, etapa, `planoSessaoId`, `capituloId` |
| `progressoCapitulo` | `capituloId` | seções lidas, exercícios feitos, `% acerto`, `dominado` (critério do capítulo), datas |
| `tentativas` | auto | `questaoId`, resposta, acertou, tempo gasto, data, contexto (avulsa/capítulo/simulado:id) |
| `marcasQuestao` | `questaoId` | favorita, difícil, anotação |
| `cadernoErros` | `questaoId` | primeira e última data de erro, nº de erros, tópicos, status (aberto/revisado/superado), nota da aluna |
| `revisoes` | `id` | origem (capítulo/questão), `dataPrevista`, número (1–4), `status`, `concluidaEm`, resultado |
| `simulados` | `id` | tipo (10/20/35/70/personalizado), questões sorteadas, respostas, marcas de revisão, tempo, resultado por disciplina e bloco |
| `redacoes` | `id` | tema, **versões** (texto, data, nº de palavras, linhas estimadas, parágrafos), autoavaliação por critério, checklist, observações |
| `atualidades` | `id` | data, área (política/economia/social/cultura), fato, fonte informada pela aluna, notas |
| `historico` | auto | registro de eventos (concluiu, reprogramou, importou backup...) para auditoria |
| `meta` | `"meta"` | versão do esquema, data de criação, versão do conteúdo |

Migrações de esquema: `db.js` tem uma lista ordenada de migrações (`onupgradeneeded`), de modo que uma atualização futura do app **converte os dados sem perdê-los**.

## 7. Sistemas

### 7.1 Progresso
- Um capítulo é **concluído** quando a aluna termina a sessão. Ele é **dominado** quando atinge o critério de domínio declarado no capítulo (padrão: 80% de acerto nas questões do capítulo e nas revisões 1 e 2).
- O progresso de um **tópico do edital** é calculado a partir dos capítulos que o cobrem. Isso alimenta a área "Edital e Rastreabilidade", com os estados não iniciado, estudado e dominado e o % de acerto do tópico.
- Matérias atrasadas são as que têm sessões planejadas com data passada e status pendente.

### 7.2 Cronograma (marcar, atrasar, reprogramar, recalcular)
- O plano base (`plano-base.json`) é copiado para `planoSessoes` na primeira abertura.
- Ao abrir o app, sessões pendentes com data passada passam a **atrasada**.
- **Reprogramar** uma sessão: escolhe a nova data. A `dataOriginal` é preservada e o evento vai para o histórico.
- **Recalcular** (por exemplo, depois de mudar os dias da semana ou os minutos): as sessões **concluídas ficam como estão**. As pendentes e atrasadas são redistribuídas, em ordem, nos próximos dias disponíveis até a véspera da prova. A prioridade é Português e Direito (eliminatórios), depois os capítulos ainda não estudados, depois revisões e simulados. Se não houver dias suficientes, a plataforma **avisa** quais sessões não cabem, em vez de passar de 2h por dia.
- O tempo estudado vem de `registrosEstudo` (cronômetro da sessão ou registro manual).

### 7.3 Banco de questões
Filtros por disciplina, assunto, subassunto, dificuldade, categoria, status (nunca feita, errada, acertada), favorita e difícil. Modos: uma questão por vez, lista do capítulo, "refazer erradas". Depois de responder, aparecem a justificativa, por que cada alternativa está errada e o tópico do edital. Cada resposta grava uma `tentativa`. **Erro → entra ou é atualizada no `cadernoErros` e gera revisão no dia seguinte.**

### 7.4 Simulados
- Distribuição pelo edital (70 = 16 Português + 30 Direito + 4 Atualidades + 4 Matemática + 9 Informática + 7 RL). Os menores são proporcionais (método do maior resto):

| Tamanho | Port. | Direito | Atual. | Mat. | Info. | RL |
|---|---|---|---|---|---|---|
| 10 | 2 | 4 | 1 | 1 | 1 | 1 |
| 20 | 5 | 9 | 1 | 1 | 2 | 2 |
| 35 | 8 | 15 | 2 | 2 | 5 | 3 |
| 70 | 16 | 30 | 4 | 4 | 9 | 7 |

- Tempo configurável, navegação por número, marcação "revisar depois", salvamento automático (fechar o navegador não perde o simulado), finalização com confirmação.
- Resultado: acertos, erros, em branco, % por disciplina e bloco, assuntos com mais erros, comparação com simulados anteriores e recomendações de revisão. Também mostra a **verificação dos mínimos do edital** (Blocos I e II ≥ 50% e total ≥ 5,0), com o aviso de que isso **não é nota de corte**.
- Se o banco não tiver questões suficientes de alguma disciplina, o sistema **informa** e oferece um simulado menor. Ele **nunca** repete questões nem inventa questões para completar.

### 7.5 Redação (laboratório)
- Editor com contagem ao vivo de palavras, parágrafos e **linhas estimadas**. A estimativa usa a média de caracteres por linha manuscrita, configurável, com padrão de 70. Por ser estimativa, a tela sempre mostra o aviso correspondente.
- **Alertas automáticos baseados no edital:** ≤ 7 linhas (nota zero), < 8 linhas autorais, ≤ 15 linhas (perde 1 ponto em "c" e "d"), ≤ 20 linhas (não alcança a nota máxima em "c" e "d"), texto sem parágrafos (monobloco), parágrafo com um só período, 1ª pessoa do singular, 2ª pessoa, referências à coletânea ("texto I", "coletânea", "proposta", "como solicitado") e frase temática copiada como título.
- **Autoavaliação** pelos 4 critérios oficiais (Tema; Estrutura/coerência; Língua; Coesão), com checklist detalhado de cada critério. A aluna marca "atende / atende parcialmente / não atende". **Não existe nota automática.** Onde a análise automática não é confiável (coerência, repertório, adequação ao tema), a tela diz isso e recomenda **revisão humana**.
- Histórico, **versões** de cada redação com comparação lado a lado (diferenças destacadas), modo cronometrado e gráfico de evolução (linhas, alertas e autoavaliação ao longo do tempo).
- Temas de treinamento autorais, com coletânea autoral ou com textos de domínio público identificados. Não há redações-modelo para decorar.

### 7.6 Revisão inteligente
- Ao concluir um capítulo: revisões em **D+1, D+7, D+15 e D+30**.
- Ao errar uma questão: revisão daquela questão em D+1. Quem acerta avança no ciclo; quem erra volta para D+1.
- **"Revisar hoje"** ordena por pontuação de prioridade:
  `prioridade = 40·(1 − %acerto do tópico) + 25·(erros abertos) + 20·(não dominado) + 15·(dias de atraso, limitado)`
  Isso cobre os 4 critérios pedidos, na ordem pedida. A tela mostra o motivo de cada item ("errou 2 vezes", "revisão 3 atrasada há 2 dias").
- Revisões atrasadas aparecem no painel.

### 7.7 Painel e "Minha evolução"
O painel mostra saudação, data, dias até a prova, próxima atividade, sessões do dia, progresso geral, horas estudadas, questões resolvidas, % de acerto, matérias concluídas e pendentes, redações produzidas, revisões atrasadas e as próximas datas oficiais do concurso.
"Minha evolução" mostra % de acerto por semana (linha), por disciplina (barras), horas por semana, evolução dos simulados e das redações, e o indicador "melhorando / estável / piorando" (comparação entre as últimas 4 semanas e as 4 anteriores, só quando houver dados suficientes).

### 7.8 Backup e restauração
- **Exportar:** gera `tjsp2027-backup-AAAA-MM-DD.json` com `{ app, versaoEsquema, versaoConteudo, exportadoEm, stores: {...}, soma }`. A soma de verificação detecta arquivos corrompidos.
- **Importar:** valida o formato e a versão, mostra um resumo (quantas sessões, tentativas, redações) e pede confirmação. Há duas opções: **substituir tudo** (com backup automático do estado atual antes) ou **mesclar** (une os registros e, em conflito, mantém o mais recente).
- Lembrete de backup semanal no painel, desativável.

## 8. Geração de PDFs e impressão

- `imprimir.html?cap=POR-C01` usa o **mesmo JSON** da tela, com layout próprio para papel: capa (identidade própria, disciplina, capítulo, tópicos do edital e aviso de independência), sumário com número de página (Paged.js, `target-counter`), cabeçalho com disciplina e capítulo, rodapé com "página X de Y", quadros com borda em vez de fundo colorido (para economizar tinta), mapas e diagramas em SVG vetorial, exercícios, **gabarito no fim do capítulo** e referências normativas com data de consulta.
- Na plataforma: botão **"Imprimir capítulo"** → caixa de impressão do navegador → "Salvar como PDF".
- Para distribuição: `ferramentas/gerar-pdfs.mjs` abre cada capítulo no Edge ou no Chrome em modo headless e salva os PDFs em `pdf/`.

## 9. Validador de conteúdo (`validar-conteudo.mjs`)
Antes de empacotar, o validador falha se encontrar:
- capítulo sem alguma das 20 seções;
- capítulo ou questão sem `topicosEdital`, ou com ID de tópico inexistente;
- questão sem exatamente 5 alternativas, sem `correta`, sem justificativa ou sem explicação das 4 alternativas erradas;
- questão oficial sem origem completa;
- bloco `artigo-de-lei` sem fonte e data de consulta;
- tópico do edital sem nenhum capítulo (garante a matriz completa);
- IDs duplicados.

## 10. Plano de execução

A ordem definida pela usuária e o escopo de cada passo estão em `05-validacao-da-arquitetura.md`, §1: **1. Arquitetura → 2. Plataforma → 3. Conteúdo → 4. Redação e simulados → 5. Testes.**

## 11. Ajustes da validação (Passo 1)

- `perfil.horarioEstudo` (horário preferido, alterável).
- Conteúdo: coleções `textos` (textos de treinamento) e `exercicios` (múltipla escolha, certo/errado, lacuna, associação, resposta curta), e seção `avaliacaoFinal` no capítulo.
- Store `favoritos` genérica: `{ id, tipo: "capitulo"|"secao"|"mapa"|"questao", ref, criadoEm }`.
- "Revisar hoje" também lista o que vence nos próximos 2 dias.
- Revisão com autoavaliação. "Não lembrei" gera uma revisão extra em D+1.
