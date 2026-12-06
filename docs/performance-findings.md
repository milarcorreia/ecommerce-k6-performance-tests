# Relatório técnico de testes de performance

**Disciplina:** Testes de Performance com k6 — PGATS  
**Data da execução:** 06/12/2026  
**Objeto:** E-commerce Performance Lab API v1.0.0  
**Ferramenta:** Grafana k6 v2.4.0 (Windows amd64)

## 1. Resumo executivo

Foram identificados dois endpoints que excederam o SLO de duração média de 400 ms sob carga aberta. A listagem de produtos apresentou 801,64 ms e a busca aproximadamente 1.990 ms. Todos os checks funcionais passaram; não houve erros HTTP, iterações descartadas ou interrompidas. Os resultados atendem ao critério técnico de identificação de dois endpoints fora do SLO, sujeito à avaliação do professor.

## 2. Ambiente e metodologia

API local em `http://localhost:3000`, com dados em memória. Baseline: `products-test.js`, 1 VU e 5 iterações, com uma requisição por endpoint em cada iteração e pausas de 1 s. Teste aberto: `main.js`, `MODE=open`, dois executores `constant-arrival-rate` simultâneos, 40 iterações/s por cenário, 90 s de carga, 120 VUs pré-alocados e máximo de 160 por cenário. Cada iteração emite uma requisição. Massa externa `test/k6/data/products.json`, selecionada por SharedArray. O setup realiza uma consulta de saúde.

```powershell
$env:K6_WEB_DASHBOARD="true"
$env:K6_WEB_DASHBOARD_EXPORT="reports/dashboard-open.html"
$env:K6_WEB_DASHBOARD_PERIOD="2s"
k6 run -e MODE=open test/k6/main.js
```

SLOs: média <=400 ms e taxa de erros da aplicação <=1%. A métrica customizada de erros considera HTTP 5xx; 4xx e falhas de transporte são separadas.

## 3. Resultados consolidados

| Métrica | GET /products | GET /search/products |
|---|---:|---:|
| Baseline (média) | 60,26 ms | 66,34 ms |
| Média sob carga | 801,64 ms | ~1.990 ms |
| P90 | 815,54 ms | ~2.010 ms |
| P95 | 819,77 ms | ~2.020 ms |
| P99 | 841,54 ms | ~2.050 ms |
| Máximo | 911,65 ms | ~2.160 ms |
| Requisições | 3.601 | 3.601 |
| Respostas 5xx | 0 | 0 |
| Excesso sobre SLO | 100,41% | ~397,5% |
| Resultado do SLO de duração | Violado | Violado |

Total: 7.203 requisições (inclui uma do setup), 7.202 iterações completas, 14.405/14.405 checks aprovados, 7.143 requisições de produtos acima de 400 ms, zero descartes e zero interrupções. Duração total aproximada de 92 s; taxa global medida de 78,257855 req/s. Os valores em segundos do log foram convertidos para ms com a precisão disponível.

## 4. Evidência 01 — Listagem de produtos

**Request representativa da massa:** `GET http://localhost:3000/products?category=Electronics&page=1&limit=20`. Sem autenticação. A função `listProducts(data)` usa `category`, `page` e `limit`, e aplica as tags `endpoint: products_list` e `name: GET /products`. Espera HTTP 200 e um array `items`.

Trecho do log real fornecido:

```text
http_req_duration{endpoint:products_list}
✗ 'avg<=400' avg=801.64ms
{ endpoint:products_list }.....: avg=801.64ms min=52.32ms med=804.42ms max=911.65ms p(90)=815.54ms p(95)=819.77ms p(99)=841.54ms count=3601
```

Impacto: média 401,64 ms acima do SLO; aproximadamente 13,3 vezes a baseline. O usuário pode perceber lentidão na navegação pelo catálogo. O código da API associa a rota ao perfil `gradual-latency`, que configura atrasos de 50, 200, 800 ou 2.500 ms conforme a taxa de chegada global (até 30, 60, 100 ou acima de 100 req/s). A medição é compatível com a degradação programada na faixa superior a 60 e até 100 req/s.

## 5. Evidência 02 — Busca de produtos

**Request representativa da massa:** `GET http://localhost:3000/search/products?q=Notebook&page=1&limit=20`. Sem autenticação. A função `searchProducts(data)` usa `search`, `page` e `limit`, e aplica as tags `endpoint: products_search` e `name: GET /search/products`. Espera HTTP 200 e um array `items`.

Trecho do log real fornecido:

```text
http_req_duration{endpoint:products_search}
✗ 'avg<=400' avg=1.99s
{ endpoint:products_search }...: avg=1.99s min=50.44ms med=2s max=2.16s p(90)=2.01s p(95)=2.02s p(99)=2.05s count=3601
```

Impacto: média aproximadamente 1.590 ms acima do SLO; cerca de 30 vezes a baseline. A busca é uma etapa importante de descoberta de produtos e a espera adicional pode prejudicar a experiência. O perfil `abrupt-latency` configura 50 ms de atraso até 60 req/s e 2.000 ms acima desse limite. A medição é compatível com esse comportamento.

## 6. Evidência de integridade da execução

```text
checks_succeeded...: 100.00% 14405 out of 14405
http_req_failed..................: 0.00% 0 out of 7203
dropped_iterations...............: 0 0/s
running (1m32.0s), 000/240 VUs, 7202 complete and 0 interrupted iterations
```

As falhas de threshold de duração são resultados do teste, não erros de sintaxe ou instalação. As requisições de exemplo acima são representativas do JSON utilizado, não uma captura individual de rede. O monitor da API registra todas as chegadas em uma janela móvel de 1 segundo; a taxa global do resumo não é uma medição instantânea dessa janela.

## 7. Recomendações e conclusão

Em uma aplicação real, investigar dependências, processamento e consultas, instrumentar a latência por etapa e repetir o teste em diferentes patamares de carga. Neste laboratório, a degradação é intencional e decorre dos perfis associados às rotas; não foi demonstrado um gargalo de banco de dados ou infraestrutura. Recomenda-se manter os SLOs originais e retestar qualquer alteração.

Os dois endpoints avaliados violaram o SLO de duração média de 400 ms durante a execução do modelo aberto. Não foram identificadas violações do SLO de erros da aplicação.

O modelo fechado foi executado com sucesso, totalizando 167 iterações completas, 836 requisições HTTP, 100% dos checks aprovados e todos os thresholds configurados atendidos.

Os dashboards HTML dos modelos aberto e fechado foram exportados e disponibilizados no repositório do projeto.

A reprodutibilidade dos scripts foi avaliada por meio da clonagem do repositório com seus submódulos, instalação das dependências, inspeção das configurações do arquivo principal e execução dos testes preliminares na cópia clonada.

**Fontes:** logs de execução fornecidos em 06/12/2026; código da API (`src/app.js`, `src/utils/performance.js`, `src/services/requestRateMonitor.js`, `src/middlewares/requestRate.js`); scripts k6 elaborados durante o projeto. [Repositório da API](https://github.com/tiagotaq/ecommerce_performance_lab_api).
