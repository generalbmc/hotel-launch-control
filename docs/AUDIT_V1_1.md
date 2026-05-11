# Аудит v1.1: “Штаб запуска и бюджет отеля”

Дата аудита: 2026-05-10  
Цель: оценить текущее состояние продукта после v1.0.1, найти перегрузку, дубли, слабые связи и предложить упрощение без добавления новых бизнес-модулей.

## 1. Краткий вывод

Приложение выросло из MVP в широкий демонстрационный прототип с большим количеством рабочих и технических экранов. Основные цепочки запуска уже есть: потребность запуска превращается в бюджетную строку, вопрос запуска, служебную записку и поручение; бюджетная строка превращается в записку и поручение; launch item превращается в записку, поручение и бюджетную строку; owner package собирает ключевые данные в один документ.

Главная проблема сейчас не в отсутствии функций, а в перегруженности поверхности продукта. В основном меню 39 пунктов, из них значительная часть не нужна ежедневно на объекте. Пользователь видит рядом рабочие экраны, технические справочники, архивы, настройки, демо-шаблоны и вспомогательные страницы. Это создаёт ощущение ERP, хотя продукт должен быть штабным рабочим инструментом.

Рекомендация v1.1: оставить в основном меню максимум 8 пунктов, а все технические и вторичные экраны спрятать внутрь разделов или настроек.

## 2. Размер проекта

Фактические размеры на момент аудита:

| Область | Размер |
|---|---:|
| Весь проект | 3.2 GB |
| `node_modules` | 428 MB |
| `.next` | 2.8 GB |
| `app` | 296 KB |
| `components` | 464 KB |
| `lib` | 328 KB |
| `supabase` | 92 KB |
| Исходники `app + components + lib + supabase` | 783.5 KB, 129 файлов |
| Проект без `.next` и `node_modules` | 1.0 MB, 139 файлов |

Самые крупные исходные файлы:

| Файл | Строк |
|---|---:|
| `components/budget-pages.tsx` | 1429 |
| `lib/store.tsx` | 1264 |
| `lib/seed.ts` | 896 |
| `components/launch-needs-pages.tsx` | 803 |
| `lib/types.ts` | 663 |
| `components/dashboard.tsx` | 534 |
| `lib/budget.ts` | 523 |
| `components/entity-list.tsx` | 441 |
| `components/staff-plan-page.tsx` | 382 |
| `components/v1-pages.tsx` | 377 |

Выводы:

- Основной вес проекта создают build artifacts, а не код.
- `.next` занимает 2.8 GB и должен считаться полностью временной директорией.
- `components/budget-pages.tsx` и `lib/store.tsx` стали “комбайнами”. Их стоит разрезать при следующем рефакторинге.
- `lib/seed.ts` содержит много демо-данных; для реального объекта лучше отделить demo seed от runtime seed.

Текущий `.gitignore` уже содержит:

```gitignore
node_modules
.next
out
dist
*.tsbuildinfo
.env
.env.local
.env.*.local
```

Что безопасно добавить в `.gitignore`:

```gitignore
.DS_Store
**/.DS_Store
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
.vercel
.turbo
coverage
playwright-report
test-results
*.local
```

В проекте уже есть `.DS_Store` в корне, `app`, `.next`, `node_modules`; их стоит удалить из рабочей копии и игнорировать.

## 3. Карта маршрутов

Всего найдено 67 route-файлов `app/**/page.tsx`.

### Рабочие маршруты

Эти страницы помогают управлять запуском или бюджетом и могут быть доступны пользователю объекта:

- `/dashboard` — панель запуска.
- `/launch-needs` — реестр потребности запуска.
- `/launch-needs/[id]` — карточка потребности.
- `/budget` — обзор бюджета.
- `/budget/launch-summary` — управленческая сводка бюджета запуска.
- `/budget/preopening` — бюджет запуска.
- `/budget/operational` — операционный бюджет.
- `/budget/lines` — бюджетные строки.
- `/budget/lines/[id]` — карточка бюджетной строки.
- `/budget/cash-gap` — потребность в финансировании.
- `/budget/owner-decisions` — бюджетные решения собственника.
- `/departments` — готовность служб.
- `/owner-actions` — решения собственника по launch items.
- `/upro-position` — позиция UPRO GROUP.
- `/meeting` — экран совещания.
- `/meeting-minutes` — протоколы.
- `/meeting-minutes/[id]` — протокол.
- `/owner-package` — пакет собственнику.
- `/data-health` — качество данных.
- `/memos` — служебные записки.
- `/memos/[id]` — карточка записки.
- `/actions` — поручения.
- `/actions/[id]` — карточка поручения.
- `/reports` — сохранённые отчёты.
- `/reports/weekly-owner-report` — weekly owner report.

### Рабочие, но вторичные маршруты

Эти страницы могут быть нужны руководителю штаба, но не должны быть в ежедневном главном меню:

- `/blockers`
- `/risks`
- `/decisions`
- `/budget-changes`
- `/documents`
- `/contracts`
- `/procurement`
- `/contractors`
- `/staffing`
- `/staff-plan`
- `/launch-map`
- `/go-no-go`
- `/responsibility-matrix`
- `/launch-scenarios`

### Формы создания и редактирования

Это служебные маршруты внутри рабочих потоков, не пункты меню:

- `/actions/new`
- `/actions/[id]/edit`
- `/blockers/[id]/edit`
- `/risks/[id]/edit`
- `/decisions/[id]/edit`
- `/budget-changes/[id]/edit`
- `/documents/[id]/edit`
- `/contracts/[id]/edit`
- `/procurement/[id]/edit`
- `/contractors/[id]/edit`
- `/budget/lines/new`
- `/budget/lines/[id]/edit`
- `/launch-needs/new`
- `/launch-needs/[id]/edit`

### Технические маршруты

Не должны быть в основном меню:

- `/budget/settings`
- `/budget/chart-of-accounts`
- `/budget/versions`
- `/budget/scenarios`
- `/budget/management-fee`
- `/budget/winter-mode`
- `/settings`
- `/settings/property`
- `/settings/brand`
- `/backup`
- `/setup/launch-template`
- `/launch-needs/import`
- `/budget/export-model`

`/budget/export-model` технический по природе, но может оставаться в бюджетном разделе как “экспорт”, а не как ежедневный экран.

### Дублирующие или пересекающиеся маршруты

| Маршрут | Пересекается с | Комментарий |
|---|---|---|
| `/budget` | `/budget/launch-summary` | Оба дают обзор. `/budget` должен быть входом, `/budget/launch-summary` — рабочей сводкой. |
| `/budget/package` | `/owner-package` | Бюджетный пакет частично поглощён пакетом собственнику. Лучше спрятать `/budget/package` внутрь бюджета или убрать из видимых сценариев. |
| `/owner-actions` | `/budget/owner-decisions` | Первый — все решения собственника, второй — только бюджет. Нужна ясная иерархия: основной экран `/owner-actions`, бюджетный — вкладка/фильтр. |
| `/launch-map` | `/go-no-go` | Оба показывают готовность зон. Go/No-Go может быть итоговым режимом карты запуска. |
| `/meeting` | `/owner-package` | Оба агрегируют критические вопросы. Отличие: meeting для живого совещания, owner package для документа. |
| `/reports/weekly-owner-report` | `/owner-package` | Weekly report — регулярный отчёт, owner package — пакет решения. Надо различить в UI. |
| `/staffing` | `/staff-plan` | Готовность персонала и ФОТ пересекаются. Лучше объединить в “Персонал и ФОТ” внутри “Службы и готовность”. |
| `/responsibility-matrix` | launch items | Матрица строится из тех же responsible/co_responsible; отдельная страница не нужна ежедневно. |
| `/launch-scenarios` | `/go-no-go` | Сценарии запуска полезны при решении, но не ежедневный экран. |

## 4. Навигация

Текущая навигация в `lib/navigation.ts` содержит 38 видимых пунктов. Дублей href в массиве `navigation` нет, но меню перегружено.

Текущий бюджетный блок уже приведён к правильной рабочей логике:

- `/budget` — Обзор бюджета
- `/budget/launch-summary` — Свод бюджета запуска
- `/budget/preopening` — Бюджет запуска
- `/budget/operational` — Опер. бюджет
- `/budget/lines` — Бюджетные строки
- `/budget/cash-gap` — Потребность в финансировании
- `/budget/owner-decisions` — Решения собственника
- `/budget/export-model` — Экспорт финмодели
- `/budget/settings` — Настройки бюджета

Технические бюджетные страницы уже спрятаны из основного меню и доступны через `/budget/settings`:

- `/budget/chart-of-accounts`
- `/budget/versions`
- `/budget/scenarios`
- `/budget/management-fee`
- `/budget/winter-mode`

Проблема осталась на уровне всего приложения: рядом стоят стратегические экраны (`/owner-package`, `/meeting`) и атомарные реестры (`/contracts`, `/documents`, `/contractors`, `/procurement`). Это делает меню похожим на ERP.

Что оставить в основном меню:

1. Панель — `/dashboard`
2. Потребность запуска — `/launch-needs`
3. Бюджет запуска — `/budget/launch-summary`
4. Решения собственника — `/owner-actions`
5. Службы и готовность — `/departments`
6. Совещание — `/meeting`
7. Пакет собственнику — `/owner-package`
8. Качество данных — `/data-health`

Что перенести внутрь разделов:

- `/blockers`, `/risks`, `/decisions`, `/budget-changes`, `/documents`, `/contracts`, `/procurement`, `/contractors` — внутрь карточек/фильтров “Панели” или “Службы и готовность”.
- `/actions`, `/memos`, `/reports`, `/meeting-minutes` — внутрь “Совещание” или “Пакет собственнику”.
- `/staffing`, `/staff-plan` — внутрь “Службы и готовность”.
- `/budget/*` кроме `/budget/launch-summary` — внутрь “Бюджет запуска”.
- `/settings/*`, `/backup`, `/setup/launch-template` — внутрь “Настройки”.

Что объединить:

- `/owner-actions` + `/budget/owner-decisions` через фильтр “Все / Бюджет”.
- `/staffing` + `/staff-plan` как вкладки “Готовность персонала” и “План персонала и ФОТ”.
- `/launch-map` + `/go-no-go` как “Карта запуска” с итогом Go/No-Go.
- `/reports` + `/reports/weekly-owner-report` как “Отчёты” внутри owner package/meeting.

## 5. Сущности данных и фактические связи

### `launch_items` / `launch_entities`

Реализованы как `entities` в `lib/store.tsx` и `LaunchEntity` в `lib/types.ts`. Это центральная сущность штаба: блокеры, риски, решения, документы, договоры, закупки, подрядчики, staffing, department.

Связи:

- `launch_item -> memo`: `generateMemo(entityId)`, `createMemoFromEntityInput(input)`.
- `launch_item -> action_item`: `createActionFromEntity(entityId)`.
- `launch_item -> budget_line`: `createBudgetLineFromEntity(entityId)`.
- `department -> launch_item`: через `departmentName` и `section`, плюс `matchesDepartmentEntity`.

Слабое место: `launch_entities` несут слишком много типов. Для MVP это нормально, но UI должен скрывать типы за сценариями, а не заставлять пользователя думать категориями базы.

### `launch_needs`

Сильная рабочая сущность. Нормализует хаотичные Excel-потребности.

Связи:

- `launch_need -> budget_line`: `createBudgetLineFromLaunchNeed`.
- `launch_need -> launch_item`: `createLaunchItemFromLaunchNeed`.
- `launch_need -> memo`: `createMemoFromLaunchNeed`.
- `launch_need -> action_item`: `createActionFromLaunchNeed`.
- Участвует в `cash_gap` через `calculateCashGap(lines, launchNeeds)`.
- Участвует в `owner_package`.

Слабое место: импорт и нормализация сделаны хорошо для MVP, но после создания связанной сущности обратная синхронизация статусов ограничена. Например, утверждение budget line не меняет автоматически статус launch need.

### `budget_lines`

Рабочая сущность бюджетного контура.

Связи:

- `budget_line -> memo`: `createMemoFromBudgetLine`.
- `budget_line -> action_item`: `createActionFromBudgetLine`.
- `staff_plan_positions -> budget_lines`: через `getAllBudgetLines` и `buildStaffPlanBudgetLines`.
- `budget_lines -> cash_gap`: `calculateCashGap`.
- `budget_lines -> owner_package`: через `ownerPackageToDocxParagraphs`.

Слабое место: есть ручные строки, строки из ФОТ и строки из потребности. Они визуально вместе, но происхождение не всегда ясно пользователю.

### `staff_plan_positions`

Отдельный контур плана персонала и ФОТ.

Связи:

- Автоматически создаёт расчётные budget lines по месяцам.
- Влияет на `budgetKpis`, `budget/preopening`, `budget/operational`, `budget/cash-gap`.

Слабое место: слабо связан с `/staffing` и `/departments`. Пользователь видит два экрана про людей: готовность персонала и план ФОТ.

### `memos`

Служебные записки являются связующим документным слоем.

Связи:

- Источник может быть `launch_item`, `budget_line`, `launch_need`, department-derived item.
- Связаны с weekly reports через `memoIds`.
- Связаны с meeting minutes через `meetingMinuteMemos`.
- Связаны с budget lines через `budgetLineMemos`.

Слабое место: страница `/memos` остаётся отдельным реестром. На объекте важнее показывать записки в контексте owner package, meeting и конкретных вопросов.

### `action_items`

Поручения есть как рабочая сущность.

Связи:

- Источник может быть memo, launch item, budget line, launch need.
- Участвуют в meeting package и owner package.

Слабое место: нет единого “следующего шага” на dashboard, где поручения, решения и записки объединены в один список действий на неделю.

### `departments`

Готовность служб — важный operational слой.

Связи:

- `department -> launch_item`: через `department_name`/`section`.
- `department -> memo`: через создание служебной записки по службе.
- Участвует в dashboard, meeting, owner package, go/no-go.

Слабое место: данные готовности служб сейчас seed/static; нет полноценного редактирования метрик готовности.

### `meeting_minutes`

Протоколы совещания.

Связи:

- Создаются из `/meeting`.
- Автоматически связывают открытые memos и критические/просроченные actions.
- Экспортируются в DOCX и package DOCX.

Слабое место: протокол пока не обновляет статусы решений/поручений после совещания.

### `reports`

Weekly reports сохраняются и связываются с memos.

Связи:

- `weekly_reports.memoIds`.
- Экспорт DOCX.

Слабое место: weekly report частично пересекается с owner package и meeting minutes. Нужна ясная роль: weekly report — регулярный статус, owner package — пакет решения, meeting minutes — протокол.

### `settings`

Есть объект, бренд, бюджетные настройки, backup.

Связи:

- Object/brand settings используются в DOCX.
- Budget settings используются для финмодели.
- Backup управляет localStorage/demo/real mode.

Слабое место: настройки разбросаны по `/settings`, `/settings/property`, `/settings/brand`, `/budget/settings`, `/backup`.

## 6. Проверка цепочек

| Цепочка | Статус | Где реализовано | Комментарий |
|---|---|---|---|
| `launch_need -> budget_line` | Есть | `createBudgetLineFromLaunchNeed`, `buildBudgetLineFromLaunchNeed` | Рабочая цепочка. Есть linked id. |
| `launch_need -> launch_item` | Есть | `createLaunchItemFromLaunchNeed`, `buildLaunchItemFromNeed` | Работает как эскалация потребности в вопрос запуска. |
| `launch_need -> memo` | Есть | `createMemoFromLaunchNeed`, `buildMemoFromLaunchNeed` | Хорошая документная цепочка. |
| `launch_need -> action_item` | Есть | `createActionFromLaunchNeed`, `buildActionFromLaunchNeed` | Рабочая цепочка поручений. |
| `budget_line -> memo` | Есть | `createMemoFromBudgetLine`, `budgetLineMemoLink` | Есть связующая таблица. |
| `budget_line -> action_item` | Есть | `createActionFromBudgetLine`, `budgetLineActionLink` | Есть связующая таблица. |
| `launch_item -> memo` | Есть | `generateMemo`, `createMemoFromEntityInput` | Основная логика MVP. |
| `launch_item -> action_item` | Есть | `createActionFromEntity` | Рабочая, но не всегда видна в списках. |
| `department -> launch_item` | Есть | `buildDepartmentIssueInput`, `matchesDepartmentEntity` | Связь через текстовое `departmentName`; нормальная для MVP. |
| `owner_package -> memos / budget / cash_gap / launch_needs` | Есть | `OwnerPackagePage`, `ownerPackageToDocxParagraphs` | Один из самых полезных агрегаторов. |

Главный вывод: связи уже есть, но многие из них однонаправленные. Создание дочерней сущности фиксирует ссылку, но последующее изменение статуса не всегда возвращается в источник.

## 7. Несвязанные и слабо связанные участки

Экраны, которые показывают данные, но слабо влияют на рабочий процесс:

- `/responsibility-matrix` — полезная визуализация, но не создаёт решений, поручений или записок.
- `/launch-scenarios` — справочный экран сценариев, не связан с Go/No-Go решением и бюджетными сценариями.
- `/go-no-go` — важный экран, но пока больше итоговая визуализация, чем workflow фиксации решения.
- `/launch-map` — полезная карта, но частично дублирует dashboard, meeting и owner package.
- `/settings` — общий справочник ролей/статусов, почти учебная страница.
- `/budget/package` — полезен, но после появления `/owner-package` выглядит вторичным.

Технические справочники, которые не должны быть в основном меню:

- `/budget/chart-of-accounts`
- `/budget/versions`
- `/budget/scenarios`
- `/budget/management-fee`
- `/budget/winter-mode`
- `/settings/property`
- `/settings/brand`
- `/backup`
- `/setup/launch-template`
- `/launch-needs/import`

Страницы, которые пользователь не должен видеть ежедневно:

- edit/new routes;
- настройки бюджета;
- импорт;
- backup;
- шаблон запуска;
- версии бюджета;
- chart of accounts;
- raw memos/actions archives, если они не в контексте owner package/meeting.

## 8. UX-проблемы

### Перегруженное меню

Сейчас меню даёт доступ ко всем сущностям сразу. Это удобно для разработки, но плохо для объекта. Пользователь должен видеть не “модули”, а “что делать сегодня”.

### Перегруженные таблицы

Рискованные экраны:

- `/budget/lines` — много колонок, технические поля источника, версии и статей.
- `/launch-needs` — много фильтров и массовых действий; полезно, но требует сценарного онбординга.
- `/departments` — после v1.0.1 компактнее, но всё равно содержит много показателей.
- `/budget/chart-of-accounts` — техническая таблица, нормальна только внутри settings.

### Длинные строки

Длинные названия служебных записок, budget lines и launch needs могут ломать таблицы. Нужен единый паттерн: первая строка — короткое название, вторая строка — muted детали.

### Дубли кнопок

Много сущностей имеют одинаковые действия: создать записку, создать поручение, создать бюджетную строку. Это правильно, но кнопки должны быть в одном компактном меню “Действия”, а не разъезжаться по карточкам.

### Неочевидный “следующий шаг”

На многих страницах видно состояние, но не всегда ясно, что делать дальше. Для объекта нужен единый блок:

- что требует решения собственника;
- что просрочено;
- что требует оплаты;
- что назначить ответственным;
- что включить в пакет собственнику.

## 9. Предложенная структура v1.1

Основное меню максимум 8 пунктов:

1. **Панель** — `/dashboard`
2. **Потребность запуска** — `/launch-needs`
3. **Бюджет запуска** — `/budget/launch-summary`
4. **Решения собственника** — `/owner-actions`
5. **Службы и готовность** — `/departments`
6. **Совещание** — `/meeting`
7. **Пакет собственнику** — `/owner-package`
8. **Качество данных** — `/data-health`

Внутрь “Панель”:

- блокеры;
- риски;
- ближайшие сроки;
- обновлено сегодня;
- не обновлялось более 3 дней.

Внутрь “Потребность запуска”:

- список потребностей;
- импорт Excel;
- карточка потребности;
- массовая разметка;
- экспорт XLSX.

Внутрь “Бюджет запуска”:

- свод бюджета запуска;
- бюджетные строки;
- cash gap;
- pre-opening;
- operational;
- экспорт финмодели;
- бюджетные решения.

Внутрь “Службы и готовность”:

- departments;
- staffing;
- staff plan / ФОТ;
- launch map;
- go/no-go;
- responsibility matrix.

Внутрь “Совещание”:

- meeting screen;
- meeting minutes;
- протоколы;
- поручения;
- служебные записки к совещанию.

Внутрь “Пакет собственнику”:

- owner package;
- weekly report;
- saved reports;
- memos archive.

Внутрь “Настройки”:

- настройки объекта;
- бренд;
- бюджетные настройки;
- chart of accounts;
- versions;
- scenarios;
- management fee;
- winter mode;
- backup;
- setup template.

## 10. Backlog v1.1

### P0 — критично

1. Сократить основное меню до 8 пунктов.
2. Ввести вложенную навигацию внутри “Бюджет запуска”, “Службы и готовность”, “Совещание”, “Пакет собственнику”, “Настройки”.
3. Спрятать технические и архивные страницы из основного меню.
4. Убрать `/budget/package` из пользовательского пути или явно сделать его подпунктом бюджета; основной документ для собственника — `/owner-package`.
5. Добавить единый блок “Следующие действия” на dashboard: решения, оплаты, просрочки, поручения без ответственного, записки к отправке.
6. Укрепить readonly: сейчас он скрывает кнопки через общий `Button`, но обычные `Link`-кнопки создания/редактирования могут оставаться видимыми на отдельных страницах.
7. Разделить demo seed и real mode: демо-данные не должны автоматически подмешиваться после перехода в реальный режим.
8. Добавить подтверждение/валидацию при импорте JSON backup на уровне схемы.

### P1 — желательно

1. Разрезать `components/budget-pages.tsx` на файлы по страницам: overview, launch-summary, lines, settings, export, package.
2. Разрезать `lib/store.tsx` на доменные reducers/actions: launch, budget, needs, docs, settings.
3. Объединить `/owner-actions` и `/budget/owner-decisions` через вкладки или фильтры.
4. Объединить `/staffing` и `/staff-plan` в один раздел “Персонал и ФОТ”.
5. Связать `/launch-scenarios` с Go/No-Go и budget scenarios.
6. Добавить обратную синхронизацию статусов: если budget line утверждена, показывать это в linked launch need.
7. Сделать единый компонент таблиц с compact/mobile режимом.
8. Добавить “Действия” dropdown вместо набора кнопок в карточках.
9. Сделать owner package главным документным хабом: отчёт, протоколы, записки, поручения, budget package.
10. Добавить “качество данных перед экспортом” прямо на owner package.

### P2 — потом

1. Перевести localStorage store на Supabase queries/mutations.
2. Добавить роли и реальные ограничения доступа.
3. Добавить историю изменений по launch needs и budget lines.
4. Добавить версионирование owner package.
5. Добавить PDF-экспорт через серверный render.
6. Добавить интеграцию Google Sheets после стабилизации структуры budget export.
7. Добавить шаблоны импорта Excel по типам файлов заказчика.
8. Добавить тесты бизнес-цепочек: need -> budget line -> memo -> action -> owner package.

## 11. Файлы, требующие внимания

| Файл | Проблема | Рекомендация |
|---|---|---|
| `components/budget-pages.tsx` | 1429 строк, много страниц в одном файле | Разделить на `components/budget/*`. |
| `lib/store.tsx` | 1264 строки, весь localStorage store в одном файле | Разделить actions/reducers по доменам. |
| `lib/seed.ts` | 896 строк демо-данных | Разнести demo seed и operational defaults. |
| `components/launch-needs-pages.tsx` | 803 строки, импорт + список + карточка + edit | Разделить import/list/detail/form. |
| `lib/types.ts` | 663 строки всех типов | Разделить по доменам после стабилизации API. |
| `components/dashboard.tsx` | 534 строки | Упростить после сокращения меню и появления “Следующие действия”. |
| `components/v1-pages.tsx` | несколько разных страниц в одном файле | Разнести `settings`, `data-health`, `owner-package`, `backup`. |

## 12. Итоговая оценка

Продукт функционально сильный для MVP: есть рабочие цепочки, документы, бюджет, потребность, поручения, совещание и пакет собственнику. Для реального внедрения главным улучшением должна быть не новая функциональность, а сокращение интерфейса и усиление сценариев:

- “Что требует решения?”
- “Что требует денег?”
- “Что мешает открытию?”
- “Что показать собственнику?”
- “Что делать до следующего штаба?”

Если v1.1 решит навигацию, readonly, real/demo separation и обратные связи статусов, приложение станет заметно ближе к боевому инструменту, а не демонстрационному набору экранов.
