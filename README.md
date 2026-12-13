# TJSP Aprovação 2027

> "Sua preparação começa aqui. Aprenda do zero, pratique todos os dias e chegue preparado à prova."

Plataforma offline de estudos para o cargo de **Escrevente Técnico Judiciário**, com base no Edital de Abertura nº 02/2026 (2ª a 10ª RAJ). A prova está prevista para **14/03/2027**.

## Como abrir

**Recomendado:** dê dois cliques em **`Iniciar TJSP 2027.cmd`**. Uma janela preta se abre e o navegador mostra a plataforma em `http://localhost:8027`. Mantenha a janela preta aberta enquanto estuda e feche-a ao terminar. Não precisa de internet nem de instalação.

**Alternativa:** dê dois cliques em `app/index.html`.

> Os dados ficam salvos **neste navegador, neste computador**. Use sempre o mesmo modo de abertura e faça **backup** com frequência (Configurações → Exportar backup).

No Edge ou no Chrome, com a plataforma aberta pelo inicializador, é possível instalá-la como aplicativo pelo menu do navegador ("Instalar este site como aplicativo").

## Situação

| Passo | Situação |
|---|---|
| 1. Arquitetura | ✅ Concluído e validado ([validação](docs/05-validacao-da-arquitetura.md)) |
| 2. Plataforma | ✅ Concluído e testado ([relatório](docs/06-relatorio-passo-2.md)) |
| 3. Conteúdo | ⏳ Em andamento: 12 de 80 apostilas publicadas, 200 questões autorais ([parte 1](docs/07-relatorio-passo-3a.md) · [parte 2](docs/08-relatorio-passo-3b.md) · [parte 3](docs/09-relatorio-passo-3c.md)) |
| 4. Redação e simulados | Pendente |
| 5. Testes finais | Pendente |

## Documentos
1. [Análise do edital](docs/01-analise-do-edital.md)
2. [Matriz de rastreabilidade](docs/02-matriz-de-rastreabilidade.md)
3. [Cronograma ajustado](docs/03-cronograma-ajustado.md)
4. [Arquitetura técnica](docs/04-arquitetura-tecnica.md)
5. [Validação da arquitetura](docs/05-validacao-da-arquitetura.md)
6. [Relatório do Passo 2](docs/06-relatorio-passo-2.md)
7. [Relatório do Passo 3, parte 1](docs/07-relatorio-passo-3a.md)
8. [Relatório do Passo 3, parte 2](docs/08-relatorio-passo-3b.md)
9. [Relatório do Passo 3, parte 3](docs/09-relatorio-passo-3c.md)

Textos legais oficiais consultados: [`fontes/legislacao/registro-de-consultas.json`](fontes/legislacao/registro-de-consultas.json).

Apostilas em PDF: pasta [`pdf/`](pdf/).

## Para quem desenvolve
- O conteúdo é editado em `conteudo/` (JSON). Depois de editar, rode `node ferramentas/empacotar.mjs`, que valida o conteúdo e gera `app/dados/`.
- `node ferramentas/verificar-codigo.mjs` confere a sintaxe de todo o JavaScript.
- `py -I ferramentas/extrair-lei.py <página.htm> <saida.txt>` extrai o texto vigente (sem os trechos revogados) de uma página de legislação do Planalto salva em `fontes/legislacao/`.
- `node ferramentas/gerar-pdfs.mjs` gera os PDFs das apostilas publicadas em `pdf/` (usa o Edge ou o Chrome instalado).
- Depois de atualizar a plataforma, recarregue a página com Ctrl+F5 para garantir que o navegador use os arquivos novos.
- Para testar com outra data, abra `index.html?hoje=AAAA-MM-DD`. Uma faixa avisa que a data está simulada.

Fonte primária: [`fontes/edital-02-2026-escrevente-tjsp.pdf`](fontes/edital-02-2026-escrevente-tjsp.pdf)

---

*Este é um material independente de preparação para concursos públicos. Não possui vínculo oficial com o Tribunal de Justiça do Estado de São Paulo ou com a Fundação VUNESP.*
