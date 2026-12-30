# Passo 1 — Validação da Arquitetura

Conferência feita em 30/10/2026: cada exigência do prompt mestre comparada com a arquitetura (`04-arquitetura-tecnica.md`). Onde havia lacuna, a arquitetura foi corrigida **antes** de qualquer código.

## 1. Ordem de execução adotada (definida pela usuária)

| Passo | Escopo | Inclui |
|---|---|---|
| **1. Arquitetura** | Validar toda a estrutura antes do código | Este documento |
| **2. Plataforma** | Painel, menu e armazenamento offline | Casca e menu; painel inicial; camada IndexedDB com migrações; perfil e configurações; cronograma (marcar, atrasar, reprogramar, recalcular, tempo estudado); Edital e Rastreabilidade; catálogo da biblioteca; agenda de revisões; histórico; backup e restauração; inicializador local; Service Worker |
| **3. Conteúdo** | Apostilas e questões | Leitor de apostilas (20 seções), mapas mentais, banco de questões, caderno de erros, favoritos, modo sessão com as 5 etapas, impressão/PDF. Começa por Português, Capítulo 1. |
| **4. Redação e simulados** | Ferramentas de treinamento | Laboratório de redação completo; simulados de 10/20/35/70 questões; "Minha evolução" completa |
| **5. Testes** | Verificar tudo antes de usar ou comercializar | Roteiro de testes da Etapa 6 do prompt mestre |

Justificativa da divisão: o banco de questões e o caderno de erros só podem ser testados de verdade com questões reais, por isso entram no Passo 3, junto do conteúdo. Revisões e cronograma dependem só do plano de estudos e entram no Passo 2.

## 2. Exigências do prompt mestre × arquitetura

| § | Exigência | Onde está | Situação |
|---|---|---|---|
| 2 | Edital como fonte primária e matriz de rastreabilidade | docs 01 e 02; `conteudo/edital/topicos.json`; validador | ✅ |
| 2 | Identificar conteúdo complementar | Bloco `complementar` + campo `complementar` nos capítulos | ✅ |
| 2 | Legislação com data de consulta; sinalizar dúvida de vigência | `fontes/legislacao/registro-de-consultas.json`; bloco `artigo-de-lei` exige fonte e data; selo [CONFERIR] | ✅ |
| 2 | Área "Edital e Rastreabilidade" com tópicos estudados | Tela `edital` + serviço `progresso` | ✅ |
| 3 | Perfil inicial da aluna | Store `perfil`, semeado na primeira abertura | ✅ |
| 4 | Cronograma de 02/11/2026 a 14/03/2027, sessões de 120 min em 5 etapas | `plano-base.json` (95 dias) + modo sessão | ✅ |
| 4 | Marcar concluída, registrar atrasada, reprogramar, % de conclusão, matérias atrasadas, tempo estudado, recalcular sem perder histórico | Serviço `cronograma` + stores `planoSessoes`, `registrosEstudo`, `historico` | ✅ |
| 4 | **Alterar dias e horários** | Dias da semana e minutos já existiam | ⚠️ **Lacuna:** faltava o horário. **Corrigido:** campo `horarioEstudo` no perfil, exibido no painel e no cronograma. |
| 5 | Biblioteca por disciplina com capítulos fiéis ao edital, 20 seções obrigatórias | `capitulos.json` (80 capítulos) + modelo de capítulo + validador | ✅ |
| 6 | Exercícios de fixação, textos de treinamento, avaliação final | Seções do capítulo | ⚠️ **Lacuna:** não havia modelo de dados para exercício de fixação, texto de treino e avaliação final. **Corrigido:** coleções `textos` (id, título, autoria/fonte, texto) e `exercicios` (tipos: múltipla escolha, certo/errado, lacuna, associação, resposta curta com gabarito) e seção `avaliacaoFinal` (lista de questões e critério de aprovação). |
| 7 | Laboratório de redação completo, critérios oficiais, sem nota automática | §7.5 | ✅ (Passo 4) |
| 8 | Banco de questões com filtros, 3 categorias, origem, data, resultado | §6.1, §7.3 | ✅ (Passo 3) |
| 8 | Favoritas e difíceis | `marcasQuestao` | ✅ |
| — | **Favoritos** no menu também para conteúdo | — | ⚠️ **Lacuna:** só as questões podiam ser favoritadas. **Corrigido:** store `favoritos` genérica (`tipo`: capítulo, seção, mapa ou questão). |
| 8 | Caderno automático de erros | `cadernoErros` + regra em §7.3 | ✅ (Passo 3) |
| 9 | Simulados 10/20/35/70, tempo, navegação, revisão, correção, comparação; sem nota de corte | §7.4 | ✅ (Passo 4) |
| 10 | Revisões D+1, D+7, D+15, D+30 e prioridades na ordem pedida | §7.6 | ⚠️ **Lacuna:** a fórmula não tratava o critério 4, "conteúdos próximos da data de revisão". **Corrigido:** "Revisar hoje" mostra também os itens que vencem nos próximos 2 dias (seção "Em breve"), com peso menor. |
| 11 | Painel com 13 indicadores e gráficos simples; "Minha evolução"; sem dados fictícios | §7.7 + princípio 4 | ✅ |
| 12 | Mapas mentais por disciplina, quadros, fluxogramas | Componente `mapa-mental` (SVG) + blocos `tabela` e `fluxograma` | ✅ (Passo 3) |
| 13 | HTML/CSS/JS, JSON, IndexedDB, LocalStorage só para configuração simples, sem internet, sem login | §2 e §3 | ✅ |
| 13 | Menu lateral e as 14 áreas obrigatórias | §5 | ✅ |
| 13 | Exportar e importar JSON | §7.8 | ✅ |
| 13 | Alternativa ao `file://` | Inicializador PowerShell (modo A) | ✅. O `.cmd` chama o PowerShell com `-ExecutionPolicy Bypass` **só para esse processo**, sem alterar nenhuma configuração do Windows. |
| 14 | Identidade visual (claro, azul-marinho, laranja escuro), leitura prolongada, responsivo, poucas animações | §5 | ✅ |
| 15 | Versão imprimível com capa, sumário, numeração, gabarito e referências | §8 | ✅ (Passo 3) |
| 16 | Identidade própria, aviso de independência, sem logotipos oficiais, sem promessa de aprovação | §5 + rodapé, "Sobre" e capa dos PDFs | ✅ |
| 17 | Arquitetura completa antes do código (12 itens) | doc 04 | ✅ |
| 20 | Entregar arquivos completos com caminhos; informar o que foi feito, testado e o que falta | Relatório ao fim de cada passo | ✅ |

## 3. Decisões técnicas confirmadas

1. **Uma sessão do cronograma = um dia de estudo.** Mudar os minutos por dia altera a duração das 5 etapas, mas não divide sessões. Isso preserva a sequência pedagógica.
2. **Recalcular mantém a ordem pedagógica.** As sessões pendentes ocupam os próximos dias disponíveis, na ordem original. Se faltar espaço até a véspera da prova, a plataforma lista o que não coube (escolhendo primeiro as de menor prioridade: revisões e matérias não eliminatórias) **antes** de aplicar. Nada é aplicado sem confirmação.
3. **Feriados:** 25/12 e 01/01 são descanso fixo. Feriados opcionais ficam fora do recálculo, a menos que a aluna marque "estudar em feriados".
4. **Revisão com autoavaliação:** ao revisar, a aluna informa "lembrei bem / em parte / não lembrei". "Não lembrei" cria uma revisão extra no dia seguinte, sem mudar o ciclo 1-7-15-30.
5. **Soma de verificação do backup:** FNV-1a de 32 bits, que funciona também em `file://`, onde nem todo navegador libera `crypto.subtle`.

## 4. Resultado

Foram encontradas e corrigidas **4 lacunas** (horário de estudo, modelo de exercícios, textos e avaliação final, favoritos de conteúdo e revisões próximas). As demais exigências estão contempladas. **Arquitetura validada. Passo 2 liberado.**
