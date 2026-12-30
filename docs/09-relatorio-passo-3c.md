# Relatório — Passo 3 (Conteúdo), parte 3

**Data:** 09/11/2026 · **Versão:** 0.3.1 (somente conteúdo novo; nenhuma mudança no código da plataforma)

Foram publicadas quatro apostilas na ordem do cronograma. Ao todo, a plataforma tem agora **9 de 80 apostilas** e **152 questões autorais**.

| Capítulo | Data no cronograma | Questões | PDF |
|---|---|---|---|
| **Português — Cap. 2: Informações literais e inferências** | 09/11 (hoje) | 16 | 30 p. |
| **Matemática — Cap. 2: Razão, proporção e porcentagem** | 10/11 | 16 | 23 p. |
| **Direito Penal — Cap. 1: Noções e arts. 293 a 297** | 11/11 | 16 | 27 p. |
| **Raciocínio Lógico — Cap. 1: Estruturas lógicas** | 12/11 | 16 | 25 p. |

## Destaques de conteúdo
- **Português, Cap. 2:**
  - 5 textos autorais: notícia fictícia, crônica, artigo de opinião, reportagem fictícia e uma **tirinha desenhada em SVG**;
  - novos marcadores de pressuposto e o "teste da negação";
  - quantificadores (alguns × maioria × todos), a "escada da certeza" (pode, tende, certamente), condições, tempos verbais e relações de causa.
- **Matemática, Cap. 2:**
  - razão (inclusive escala), proporção, divisão proporcional (com figura), porcentagem;
  - aumentos e descontos, aumentos sucessivos (por que 10% + 20% dá 32%) e variação percentual.
- **Penal, Cap. 1:**
  - introdução **complementar** (tipo penal, verbo núcleo, reclusão × detenção, "e multa" × "ou multa");
  - 8 blocos com o **texto literal** dos arts. 293 a 297, cada um com fonte e data;
  - quadro de penas e a lista dos cinco equiparados a documento público.
- **Raciocínio Lógico, Cap. 1:**
  - proposições;
  - os cinco conectivos com tabelas-verdade;
  - negações (De Morgan e "se… então"), contrapositiva e as armadilhas da recíproca e da inversa.

## Fonte legal oficial
- Código Penal (texto compilado) baixado do Portal da Legislação do Planalto em 09/11/2026: `fontes/legislacao/codigo-penal-planalto-consulta-2026-11-09.htm`.
- Consulta registrada em `fontes/legislacao/registro-de-consultas.json`. Esse arquivo também servirá para os capítulos 2 a 6 de Penal.
- Os arts. 18 e 33 foram citados apenas como apoio da introdução complementar, sem reproduzir o texto como conteúdo do edital.

## Organização
A partir desta parte, cada capítulo tem seu próprio arquivo de questões (ex.: `conteudo/questoes/portugues-c02.json`). O empacotador junta os arquivos por disciplina.

## Testes realizados
| Teste | Resultado |
|---|---|
| Validador (9 apostilas, 152 questões) | ✅ Aprovado na primeira tentativa |
| Distribuição das respostas por arquivo | ✅ Equilibrada (2 a 4 por letra) |
| Cada capítulo novo: 20 seções, 10 questões, 6 de avaliação, 9 exercícios, mapa; figuras e blocos de lei onde previstos | ✅ |
| Responder a primeira questão de cada capítulo | ✅ Corrigida corretamente |
| Textos "null", "undefined", "NaN" | ✅ Nenhum |
| Celular (375px): 4 apostilas novas e banco de questões | ✅ Sem rolagem lateral |
| PDFs | ✅ 23 a 30 páginas, com numeração |
| Sintaxe do código | ✅ 58 arquivos |

Nenhum defeito novo foi encontrado nesta parte.

## Atualização (mesmo dia): Redação, Caps. 2, 3 e 4
Publicados os capítulos da sessão de **13/11**, que formam uma sequência:

| Capítulo | Questões | PDF |
|---|---|---|
| Redação — Cap. 2: Como compreender o tema | 16 | 25 p. |
| Redação — Cap. 3: Como identificar o problema apresentado | 16 | 23 p. |
| Redação — Cap. 4: Como construir uma tese | 16 | 21 p. |

- **Duas propostas de treino autorais, com coletânea**, acompanham os três capítulos:
  - Proposta 1: desafios para reduzir o desperdício de alimentos no Brasil;
  - Proposta 2: desafios para combater o isolamento social de idosos no Brasil.
- A aluna vê o mesmo tema evoluir: palavras-chave e recorte (Cap. 2) → pergunta-problema e desafios (Cap. 3) → tese com duas razões anunciadas (Cap. 4).
- Todas as regras citadas vêm do Cap. XI do edital.
- As teses de exemplo são apresentadas como estrutura para análise, **não** como modelo para decorar, já que o edital anula modelos prontos.

**Totais após a atualização: 12 de 80 apostilas, 200 questões autorais.** Testes: validador aprovado, respostas equilibradas, 3 capítulos completos e sem textos indevidos, celular sem rolagem lateral, PDFs com numeração.

## Próximos capítulos (ordem do cronograma)
Português Cap. 3 (16/11), Matemática Cap. 3 (17/11), Penal Cap. 2 (18/11, arts. 298 a 305, já disponíveis no arquivo do Código Penal baixado), Informática Cap. 2 (19/11), Redação Cap. 5 (20/11).
