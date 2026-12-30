# Relatório — Passo 3 (Conteúdo), parte 1

**Data:** 30/10/2026 · **Versão:** 0.3.0

O Passo 3 é progressivo: ele cobre os 80 capítulos, na ordem do cronograma. Esta primeira parte entrega a **estrutura de conteúdo completa** e a **primeira apostila**.

## O que foi entregue

### Português — Capítulo 1: Compreensão e interpretação de textos
Arquivos: `conteudo/apostilas/portugues/POR-C01.json` e `conteudo/questoes/portugues.json`.

- **As 20 seções obrigatórias** do prompt mestre (§5), mais a avaliação final.
- **7 textos de treino autorais:**
  - crônica, notícia fictícia, dois artigos de opinião e um poema;
  - um **infográfico** (texto misto) e uma **placa** (texto não verbal), desenhados em SVG.
- **Conteúdo pedido no §6:**
  - os conceitos: o que é texto; verbal, não verbal e misto; literário e não literário; compreensão e interpretação; informação explícita e implícita (pressuposto e subentendido); inferência; assunto e ideia central; ponto de vista; fato e opinião; intenção comunicativa;
  - as estratégias de leitura e o método de resolução de questões.
- **4 exemplos resolvidos passo a passo, 7 erros comuns, quadro de memorização e mapa mental.**
- **10 exercícios de fixação interativos**, de 5 tipos: certo/errado, múltipla escolha, lacuna, associação e resposta escrita com autoavaliação.
- **24 questões autorais** com 5 alternativas, justificativa e explicação de cada alternativa errada:
  - 16 questões de aula no estilo da banca;
  - 8 questões da avaliação final (o mínimo pedido era 15).
- **Gabarito equilibrado:** a letra correta foi distribuída entre A e E (5/5/5/5/4) para não dar para "chutar" a letra.

### Funcionalidades do Passo 3
| Recurso | Onde |
|---|---|
| Leitor de apostila: sumário lateral (seletor no celular) e as 20 seções numeradas | Biblioteca → capítulo |
| Questões com correção imediata, gabarito comentado, favorita e "difícil" | Capítulo (seção 15) e Banco de questões |
| Avaliação final em modo prova: corrige só no fim e marca o capítulo como **dominado** com 80% ou mais | Capítulo (seção 20) |
| Banco de questões: filtros (disciplina, assunto, dificuldade, situação, origem, favoritas, difíceis), uma por vez, refazer erradas | Banco de questões |
| Caderno de erros automático: assunto do edital, anotação e "superado" após 2 acertos seguidos | Caderno de erros |
| Favoritos de capítulos, mapas e questões | Favoritos |
| Mapas mentais em SVG, com tela cheia e impressão | Mapas mentais |
| Modo sessão: cronômetro das 5 etapas, barra visível em todas as telas e tempo sugerido na conclusão | Cronograma / Início → "Iniciar sessão" |
| Versão para impressão: capa, sumário, cabeçalho, "Página X de Y", gabarito completo e referências | Capítulo → "Imprimir / PDF" |
| PDF pronto | `pdf/POR-C01.pdf` (41 páginas) |
| "Revisar hoje" e "Minha evolução" passaram a usar os acertos reais | — |

### Ferramentas
- `ferramentas/validar-conteudo.mjs` passou a exigir:
  - as 20 seções;
  - pelo menos 15 questões por capítulo;
  - 5 alternativas distintas por questão, justificativa e explicação de cada alternativa errada;
  - origem completa para questões oficiais;
  - fonte e data de consulta para trechos de lei;
  - tópicos iguais aos do catálogo.
- `ferramentas/empacotar.mjs` gera um pacote por disciplina, carregado sob demanda.
- `ferramentas/gerar-pdfs.mjs` gera os PDFs de todos os capítulos publicados com o Edge ou o Chrome instalado.
- `ferramentas/verificar-codigo.mjs` verifica a sintaxe dos 46 arquivos JavaScript.

## Testes realizados

| # | Teste | Resultado |
|---|---|---|
| 1 | Validador com conteúdo real | ✅ Aprovado |
| 2 | Validador com questão defeituosa | ✅ 8 problemas detectados |
| 3 | Capítulo completo (desktop) | ✅ 20 seções, 16 questões, 10 exercícios, mapa |
| 4 | Responder questões (certa e errada) | ✅ Tentativas registradas; erro foi para o caderno |
| 5 | Exercícios (certo/errado, associação, lacuna) | ✅ Corrigidos e registrados no progresso |
| 6 | Avaliação final 7/8 | ✅ Sem correção antecipada; 88%; capítulo e tópico POR-T01 "dominados"; histórico |
| 7 | Refazer erradas + regra de "superado" | ✅ Fila estável; "revisando" → "superado" após 2 acertos |
| 8 | Modo sessão | ✅ Cronômetro, troca de etapa, barra em outras telas, 47 min sugeridos e sessão concluída |
| 9 | Impressão / PDF | ✅ 41 páginas, capa sem cabeçalho, 40 páginas com "Página X de 41", impressão sem fundos coloridos |
| 10 | Modo `file://` (Edge real) | ✅ Capítulo e banco carregam sob demanda |
| 11 | Celular (375px) em 9 telas | ✅ Sem rolagem horizontal |
| 12 | Sintaxe de todo o código | ✅ 46 arquivos |

**Defeitos encontrados e corrigidos durante os testes**
1. A alternativa errada marcada não ficava vermelha (conflito de CSS).
2. O botão "Responder" continuava visível depois da resposta (o atributo `hidden` era anulado pelo CSS). Corrigido de forma global.
3. A avaliação final não exibia as questões (lista inserida como texto).
4. A palavra "null" aparecia no painel e podia aparecer na avaliação final.
5. Um capítulo dominado sem sessão concluída não contava como estudado na rastreabilidade.
6. Erro de sintaxe em "Minha evolução" impedia a tela de abrir. Por isso foi criada a verificação automática de código.
7. No celular, o exercício de associação alargava a página.
8. A placa (texto não verbal) ocupava a largura inteira da página impressa.
9. A capa do PDF exibia o cabeçalho das páginas.

## Diferença em relação à arquitetura
A arquitetura previa o **Paged.js** para a paginação. Para não baixar nenhuma biblioteca externa, a paginação usa o **recurso nativo do Edge e do Chrome** (margens de página com contador de páginas). Por isso o **sumário não mostra o número da página** de cada seção: os navegadores ainda não calculam isso sem uma biblioteca. Se você quiser números de página no sumário, posso incluir o Paged.js (licença MIT, um arquivo local) com sua autorização para baixá-lo.

## Próximos capítulos
Pela ordem do cronograma: Matemática Cap. 1 (03/11), Constitucional Cap. 1 (04/11), Informática Cap. 1 (05/11), Redação Cap. 1 (06/11), Português Cap. 2 (09/11)...

**Observação importante para os capítulos de Direito e Legislação:** antes de escrevê-los, é preciso consultar os textos oficiais (Planalto, Assembleia Legislativa de SP, TJSP) e registrar a data de consulta, como exige o prompt mestre. Isso requer acesso à internet durante a produção do conteúdo. A plataforma em si continua funcionando sem internet.
