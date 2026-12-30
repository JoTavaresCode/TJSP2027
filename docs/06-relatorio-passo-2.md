# Relatório — Passo 2 (Plataforma)

**Data:** 30/10/2026 · **Versão:** 0.2.0

## O que foi construído

| Área | Arquivos |
|---|---|
| Dados-base do edital, catálogo e cronograma (fonte JSON) | `conteudo/edital/topicos.json`, `conteudo/biblioteca/capitulos.json`, `conteudo/cronograma/plano-base.json` |
| Empacotador + validador | `ferramentas/empacotar.mjs`, `ferramentas/validar-conteudo.mjs` → gera `app/dados/*.js` |
| Armazenamento offline (IndexedDB, 15 stores, migrações) | `app/js/nucleo/db.js` |
| Núcleo (namespace, utilitários, datas, rotas) | `app/js/nucleo/*.js` |
| Serviços | `app/js/servicos/` — perfil, histórico, cronograma, revisões, progresso, desempenho, backup |
| Interface | `app/index.html`, `app/css/*.css`, `app/js/componentes/*.js`, `app/js/telas/*.js` |
| Telas funcionais | Início (painel), Revisar hoje, Cronograma, Biblioteca (catálogo) e página do capítulo, Edital e Rastreabilidade, Minha evolução, Histórico, Configurações (perfil, dias e horário, backup e restauração, armazenamento, avisos legais) |
| Telas dos próximos passos | Mapas, Banco de questões, Caderno de erros, Favoritos (Passo 3); Simulados e Redação (Passo 4). Cada uma diz o que virá e quando, sem dados simulados. |
| Inicializador local | `Iniciar TJSP 2027.cmd` + `ferramentas/servidor-local.ps1` (porta 8027, somente localhost) |
| Instalação como app / cache offline | `app/manifest.webmanifest`, `app/sw.js` |

## Testes realizados

| # | Teste | Como | Resultado |
|---|---|---|---|
| 1 | Validação do conteúdo-base | `node ferramentas/empacotar.mjs` | ✅ 92 tópicos, 80 capítulos, 95 sessões; todo tópico tem capítulo, todo capítulo tem data, todo dia útil tem sessão |
| 2 | Abertura pelo inicializador (`http://localhost:8027`) | Navegador da sessão | ✅ Painel com dados reais (0%, 135 dias até a prova) |
| 3 | Abertura por duplo clique (`file://`) | Edge headless (perfil temporário) | ✅ Painel renderizado, sessão concluída e gravada |
| 4 | Persistência após recarregar | `file://` e `localhost` | ✅ Dados mantidos |
| 5 | Concluir sessão | Serviço + interface | ✅ Tempo registrado; revisões criadas em D+1, D+7, D+15, D+30 |
| 6 | Atrasos | Data simulada (`?hoje=2026-11-04`) | ✅ Sessões passadas viram "atrasada"; matéria atrasada identificada |
| 7 | Reprogramar | Serviço | ✅ Conflito de dia bloqueado; data passada bloqueada; data original preservada |
| 8 | Desfazer conclusão | Serviço | ✅ Tempo removido, revisões pendentes canceladas, evento no histórico |
| 9 | Recalcular | Padrão / com feriados / com sábado | ✅ Concluídas intactas; nenhuma data duplicada; sem vaga escolhido por menor prioridade (revisões finais) |
| 10 | Rastreabilidade | Serviço + tela | ✅ Tópico estudado / em andamento conforme capítulos concluídos |
| 11 | Revisar hoje | Clique em "Não lembrei" | ✅ Revisão registrada e extra criada para o dia seguinte |
| 12 | Backup | Gerar, ler, restaurar, mesclar | ✅ Contagens idênticas após restaurar; arquivo adulterado, JSON inválido e arquivo de outro app recusados; mesclar não duplica registros |
| 13 | Celular (375px) | Emulação | ✅ Sem rolagem horizontal em 8 telas; menu em gaveta |
| 14 | Service Worker | Edge headless em localhost | ✅ Ativado, controla a página, 36 arquivos em cache |

**Defeitos encontrados e corrigidos durante os testes**
1. O contador do menu ("Revisar hoje") não atualizava depois de uma ação na mesma tela. Agora atualiza a cada renderização.
2. No celular, os campos de filtro ficavam mais largos que a tela por causa do nome da disciplina mais longo. Corrigido no CSS.
3. O recálculo podia antecipar o plano para antes de 02/11/2026. Agora nunca começa antes do início do plano.

**Observação:** o navegador embutido do app Claude não aceita Service Worker (o mesmo erro ocorre com qualquer servidor). No Edge real, o Service Worker funciona (teste 14).

## O que ainda falta (próximos passos)

- **Passo 3 — Conteúdo:**
  - leitor de apostilas (20 seções), mapas mentais, banco de questões, caderno de erros, favoritos, modo sessão cronometrado (5 etapas) e impressão/PDF;
  - **Português — Capítulo 1** completo, com no mínimo 15 questões autorais.
- **Passo 4 — Redação e simulados.**
- **Passo 5 — Testes finais:** roteiro completo, incluindo impressão, Chrome, abertura pelo `.cmd` com duplo clique pela própria usuária e instalação como app.

## Ponto de atenção

Recalcular com a configuração padrão (sem estudar nos feriados opcionais) deixa 4 sessões finais de revisão sem data. Isso acontece porque o plano original usa 4 dias de feriado opcional. A tela mostra quais sessões ficariam sem data **antes** de aplicar e sugere marcar "estudar nos feriados" ou incluir mais dias.
