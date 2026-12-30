# Relatório — Passo 3 (Conteúdo), parte 2

**Data:** 30/10/2026 · **Versão:** 0.3.1

Foram publicadas as quatro apostilas seguintes na ordem do cronograma. Ao todo, a plataforma tem agora **5 de 80 apostilas** e **88 questões autorais**.

| Capítulo | Data no cronograma | Questões | PDF |
|---|---|---|---|
| Português — Cap. 1: Compreensão e interpretação de textos | 02/11 | 24 | 41 p. |
| **Matemática — Cap. 1: Operações com números reais, MMC e MDC** | 03/11 | 16 | 27 p. |
| **Constitucional — Cap. 1: Introdução e art. 5º (caput a XXXIV)** | 04/11 | 16 | 30 p. |
| **Informática — Cap. 1: Windows 10 ou superior** | 05/11 | 16 | 28 p. |
| **Redação — Cap. 1: O que é a redação dissertativo-argumentativa** | 06/11 | 16 | 30 p. |

Cada apostila tem as 20 seções obrigatórias, mapa mental, de 8 a 10 exercícios interativos, 10 questões de aula, 6 de avaliação final e versão para impressão.

## Destaques de conteúdo
- **Matemática:**
  - figuras em SVG (diagrama dos conjuntos numéricos e reta numérica);
  - tabelas de fatoração para MMC e MDC;
  - regras de sinais, frações, decimais, potências e ordem das operações;
  - cada alternativa errada corresponde a um erro de cálculo típico, explicado no gabarito;
  - alternativas numéricas em ordem crescente, como nas provas.
- **Constitucional:**
  - introdução marcada como **complementar**: o que é a Constituição e como ler caput, inciso, alínea e parágrafo;
  - 9 blocos com o **texto literal** do art. 5º (caput a XXXIV), cada um com fonte e data de consulta;
  - quadros das "pegadinhas": casa (dia × qualquer hora), associação (dissolver × suspender), desapropriação × requisição.
- **Informática:**
  - esquema da área de trabalho;
  - tabelas de arrastar e soltar (copiar × mover × atalho), Lixeira × Shift + Delete, atalhos e status do OneDrive;
  - aviso sobre o nome exibido × nome real das pastas (Usuários × Users).
- **Redação:**
  - tudo baseado no Cap. XI do edital (critérios, nota zero, título, proposta de intervenção, repertório, coletânea);
  - uma redação autoral de exemplo **marcada como material de análise, não de memorização**, porque o edital anula modelos prontos;
  - trechos narrativo e expositivo para comparação.

## Fonte legal oficial
- Texto da Constituição baixado do Portal da Legislação do Planalto em 30/10/2026: `fontes/legislacao/cf1988-planalto-consulta-2026-10-30.htm`.
- Consulta registrada em `fontes/legislacao/registro-de-consultas.json`.
- Os trechos usados vêm da versão vigente, sem os trechos revogados (riscados).

## Novidades técnicas
- Novo tipo de bloco **"figura"** (SVG com legenda), validado pelo empacotador.
- `gerar-pdfs.mjs` agora tenta de novo se o navegador ainda não estiver pronto e mostra o erro real.

## Testes realizados
| Teste | Resultado |
|---|---|
| Validador (5 apostilas, 88 questões) | ✅ Aprovado |
| Distribuição das respostas por disciplina | ✅ Equilibrada (2 a 5 por letra) |
| Cada capítulo novo: 20 seções, 10 questões, 6 de avaliação, exercícios, figuras, blocos de lei, mapa | ✅ |
| Textos "null", "undefined", "NaN" nas 5 apostilas | ✅ Nenhum (após correção) |
| Responder questões de Matemática e Constitucional | ✅ |
| Celular (375px): 5 apostilas, banco de questões e mapas | ✅ Sem rolagem lateral (após correção) |
| PDFs dos 5 capítulos | ✅ 27 a 41 páginas, com numeração |
| Sintaxe do código | ✅ 54 arquivos |

**Defeitos encontrados e corrigidos**
1. O exercício de resposta escrita sem texto de apoio exibia a palavra "null".
2. No celular, o endereço longo do Planalto e as etiquetas de assunto longas alargavam a página.
3. Falha momentânea na geração de um PDF. A ferramenta agora tenta de novo.

## Próximos capítulos (ordem do cronograma)
Português Cap. 2 (09/11), Matemática Cap. 2 (10/11), **Penal Cap. 1 (11/11)**, Raciocínio Lógico Cap. 1 (12/11), Redação Caps. 2–4 (13/11)...

Os capítulos de Direito Penal exigem consultar o **Código Penal** no Planalto, como foi feito com a Constituição.
