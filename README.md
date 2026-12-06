# E-commerce Performance Tests | Grafana k6

Projeto de conclusão da disciplina de Testes de Performance — PGATS.

## Objetivo

Avaliar o comportamento da API de eCommerce disponibilizada na disciplina sob modelos de carga fechado e aberto, validar os contratos HTTP e identificar violações dos objetivos de nível de serviço (SLOs).

**API de referência:** [ecommerce_performance_lab_api](https://github.com/tiagotaq/ecommerce_performance_lab_api).

## Pré-requisitos e preparação

- Git, Node.js e npm (utilizar uma versão compatível com a API).
- Grafana k6 (versão utilizada: 2.4.0, Windows amd64).
- API local na porta 3000.

Clone este repositório e entre na pasta raiz:

```powershell
git clone --recurse-submodules https://github.com/milarcorreia/ecommerce-k6-performance-tests.git

cd ecommerce-k6-performance-tests
```

Caso a API ainda não esteja presente, execute:

```powershell
git submodule update --init --recursive
```

Em um terminal separado:

```powershell
cd ecommerce_performance_lab_api
npm ci
npm start
```

Se o projeto da API não contiver um lockfile compatível com `npm ci`, use `npm install`. Mantenha o servidor em execução. Valide `http://localhost:3000/status` e consulte o Swagger em `http://localhost:3000/api-docs`.

Os comandos seguintes devem ser executados na raiz do projeto de testes, em outro terminal. Se o Windows não reconhecer `k6`, use `& "C:\Program Files\k6\k6.exe"` no lugar de `k6`.

## Estrutura dos arquivos utilizados

```text
 test/k6/
 ├── config/
 │   ├── environment.js
 │   └── thresholds.js
 ├── data/products.json
 ├── services/
 │   ├── auth.js
 │   └── products.js
 ├── utils/
 │   ├── generators.js
 │   └── metrics.js
 ├── scenarios/
 │   ├── closed-model.js
 │   └── open-model.js
 ├── smoke.js
 ├── auth-test.js
 ├── products-test.js
 └── main.js
 reports/
 ├── dashboard-open.html      # conferir exportação local
 └── dashboard-closed.html    # após executar modelo fechado
 docs/
 └── performance-findings.md
 README.md
```

Os serviços de categorias, carrinho e pedidos não fazem parte do fluxo implementado; eventuais arquivos vazios criados durante a preparação podem ser removidos.

## Execução

### Testes preliminares

```powershell
k6 run test/k6/smoke.js
k6 run test/k6/auth-test.js
k6 run test/k6/products-test.js
```

### Cenários definitivos

```powershell
k6 run -e MODE=closed test/k6/main.js
k6 run -e MODE=open test/k6/main.js
k6 run -e MODE=all test/k6/main.js
```

O modelo fechado tem quatro estágios de 15 s, 15 s, 30 s e 15 s, com alvos de 5, 10, 10 e 0 VUs, respectivamente. Cada iteração cadastra um usuário, autentica, consulta o perfil, lista e busca produtos, com três pausas de think time.

O modelo aberto executa dois cenários simultâneos, cada um com 40 iterações/s durante 90 s. Como cada iteração envia uma requisição, a meta combinada é 80 req/s. Cada cenário possui 120 VUs pré-alocados e limite de 160 VUs. No modo `all`, os cenários abertos começam aos 90 s, após o período previsto para o modelo fechado.

### Variáveis de ambiente

| Variável | Padrão | Finalidade |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | Endereço da API |
| `THINK_TIME` | `1` | Pausa em segundos no modelo fechado |
| `MODE` | `all` | `closed`, `open` ou `all` |
| `ARRIVAL_RATE` | `40` | Iterações/s **por cenário** aberto |

Exemplo: `k6 run -e MODE=open -e ARRIVAL_RATE=40 -e BASE_URL=http://localhost:3000 test/k6/main.js`.

## Rastreabilidade dos 13 conceitos obrigatórios

| # | Conceito | Localização | Aplicação |
|---|---|---|---|
| 1 | Ramp-up e ramp-down | [`closed-model.js`](test/k6/scenarios/closed-model.js) | `closedModelOptions.stages`: aumento de 0 a 5 e 10 VUs, sustentação e redução a 0. |
| 2 | Think time | [`closed-model.js`](test/k6/scenarios/closed-model.js), [`environment.js`](test/k6/config/environment.js) | `sleep(THINK_TIME)` entre operações, simulando pausas do usuário. Não há pausa artificial no executor de chegada constante. |
| 3 | Checks | [`auth.js`](test/k6/services/auth.js), [`products.js`](test/k6/services/products.js), [`main.js`](test/k6/main.js) | `check()` valida status 201/200, e-mail cadastrado, existência do token, ID do usuário, listas de itens e disponibilidade inicial. |
| 4 | Thresholds | [`thresholds.js`](test/k6/config/thresholds.js), [`main.js`](test/k6/main.js) | Média de duração <=400 ms e taxa de respostas 5xx <=1% por endpoint de produtos; checks >=99%; no modo aberto/all, zero iterações descartadas e duração média por cenário aberto <=400 ms. |
| 5 | Geração dinâmica de dados | [`generators.js`](test/k6/utils/generators.js), [`closed-model.js`](test/k6/scenarios/closed-model.js) | `generateUniqueUser()` combina timestamp, ID do VU, número da iteração e componente aleatório para gerar e-mails distintos a cada cadastro. |
| 6 | Reaproveitamento de dados | [`auth.js`](test/k6/services/auth.js), [`closed-model.js`](test/k6/scenarios/closed-model.js) | Credenciais do cadastro alimentam o login; `login()` retorna o JWT usado em `Authorization: Bearer ...` em `getAuthenticatedUser()`. |
| 7 | Variáveis de ambiente | [`environment.js`](test/k6/config/environment.js), [`main.js`](test/k6/main.js), [`open-model.js`](test/k6/scenarios/open-model.js) | Uso de `__ENV` para parametrizar endereço, pausas, modelo e taxa de chegada sem editar o código. |
| 8 | SharedArray / Data Driven Test | [`main.js`](test/k6/main.js), [`products.json`](test/k6/data/products.json) | `new SharedArray()` lê o JSON externo no contexto de inicialização; `getTestData()` seleciona a linha por `exec.scenario.iterationInTest % testData.length`. Serviços utilizam categoria, termo, página e limite. |
| 9 | Função setup | [`main.js`](test/k6/main.js) | `setup()` consulta `/status` e verifica se a massa contém registros; interrompe o teste se a preparação falhar. Executa antes dos cenários. |
| 10 | Métricas customizadas | [`metrics.js`](test/k6/utils/metrics.js), [`products.js`](test/k6/services/products.js) | `Trend` registra duração, `Rate` registra respostas 5xx, `Counter` contabiliza sucessos, respostas lentas, 4xx e falhas de transporte. `recordMetrics()` recebe a resposta e a tag de endpoint. |
| 11 | Modelo fechado | [`closed-model.js`](test/k6/scenarios/closed-model.js) | Executor `ramping-vus`: controla VUs concorrentes; a taxa de iterações depende da duração das operações e pausas. |
| 12 | Modelo aberto | [`open-model.js`](test/k6/scenarios/open-model.js) | Executor `constant-arrival-rate`: inicia iterações em taxa configurada, independentemente da duração da requisição, desde que haja VUs disponíveis. |
| 13 | Modularização | [`main.js`](test/k6/main.js) e diretórios `config`, `data`, `services`, `utils`, `scenarios` | Separação de configuração, massa, chamadas HTTP, métricas, geração de dados e estratégia de carga; importação e reutilização de funções. |

## Critérios e interpretação

SLO da disciplina: duração **média** de até 400 ms e até 1% de erros da aplicação por endpoint. Nos endpoints de produtos, os thresholds usam tags estáveis (`products_list`, `products_search`). O indicador customizado `application_error_rate` considera respostas HTTP 5xx; falhas de transporte e respostas 4xx são contabilizadas separadamente. Um 4xx não é automaticamente prova de falha da aplicação; requer investigação. As métricas customizadas não são instrumentadas nas funções de autenticação atuais, e os thresholds específicos de SLO no teste principal cobrem os dois endpoints de produtos. Os checks de listagem verificam a existência de um array, não a presença de resultados para cada filtro.

Uma violação de threshold pode fazer o k6 retornar código de saída diferente de zero mesmo quando o script conclui todas as iterações. Não se deve flexibilizar o SLO para mascarar o problema. Percentis são métricas complementares, não substituem a média exigida.

## Dashboard HTML

```powershell
$env:K6_WEB_DASHBOARD="true"
$env:K6_WEB_DASHBOARD_PERIOD="2s"
$env:K6_WEB_DASHBOARD_EXPORT="reports/dashboard-open.html"
k6 run -e MODE=open test/k6/main.js
```

Para o modelo fechado, altere a exportação para `reports/dashboard-closed.html` e use `MODE=closed`. Para uma execução conjunta, use `reports/dashboard-all.html` e `MODE=all`. Preserve os arquivos de evidência anteriores. Confira a existência do HTML com `Get-ChildItem .\reports` e abra-o no navegador.

## Resultados observados — 06/12/2026

| Teste | Requisições | Checks | Duração média | Erros HTTP |
|---|---:|---:|---:|---:|
| Smoke | 5 | 15/15 | 4,89 ms | 0% |
| Auth | 15 | 30/30 | 45,79 ms | 0% |
| Products | 11 | 21/21 | 57,75 ms | 0% |
| Modelo fechado | 836 | 1671/1671 | 39,94 ms | 0% |
| Modelo aberto | 7203 | 14405/14405 | 1,39 s | 0% |

### Evidências do bônus

| Endpoint | Baseline | Média sob carga | SLO | Resultado |
|---|---:|---:|---:|---|
| GET `/products` | 60,26 ms | 801,64 ms | 400 ms | Violado |
| GET `/search/products` | 66,34 ms | ~1.990 ms | 400 ms | Violado |

A execução aberta completou 7.202 iterações, sem descartes ou interrupções, com 3.601 requisições por endpoint e zero respostas 5xx. O throughput global informado foi 78,26 req/s ao longo de aproximadamente 92 s (incluindo encerramento). Os dois endpoints violaram o SLO de latência, embora os checks funcionais tenham passado.

O modelo fechado foi executado com sucesso,
com 167 iterações completas, 836 requisições HTTP,
100% dos checks aprovados e todos os thresholds
atendidos.

Os dashboards HTML dos modelos aberto e fechado
foram gerados e estão disponíveis na pasta reports.

Os testes foram realizados contra uma API de
laboratório com degradação programada; os resultados
não representam uma avaliação de um sistema de produção.

## Entregáveis

- [Relatório técnico de performance — PDF](docs/Relatorio_Tecnico_Performance_K6.pdf)
- [Relatório de evidências — Markdown](docs/performance-findings.md)
- [Dashboard do modelo aberto — HTML](reports/dashboard-open.html)
- [Dashboard do modelo fechado — HTML](reports/dashboard-closed.html)

## Referências

- [Documentação Grafana k6](https://grafana.com/docs/k6/latest/)
- [API de laboratório](https://github.com/tiagotaq/ecommerce_performance_lab_api)
- Swagger local: `http://localhost:3000/api-docs`
