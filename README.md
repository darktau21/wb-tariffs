# WB tariffs collector

## Запуск

Для запуска проекта - `docker compose -f docker-compose.dev.yml up`. Миграции применятся автоматически.
В .env.example лежит пример env файла, для запуска достаточно его переименовать и вставить свой wb ключ. (По хорошему и данные для работы с гугл api нужно настроить по [гайду](https://theoephraim.github.io/node-google-spreadsheet/#/guides/authentication?id=service-account), но я на свой страх и риск все таки оставил ключ от своего сервис-аккаунта). В реализованном пайплайне с помощью wb-api модуля запрашиваются данные, мапятся и сортируются по возрастанию коэффициентов и записываются в бд и в загруженные таблицы (через `POST /spreadsheets`)

## Роуты

### Collector (Сбор данных)

- **POST** `/collector/wb-box-tariffs` - Запуск пайплайна сбора тарифов WB Box
  - Возвращает: `{ success: boolean, pipelineId: string, message: string }`
  - Он запускается автоматически в 00 минут каждого часа, но можно это сделать и принудительно

- **GET** `/collector/pipelines` - Список доступных пайплайнов
  - Возвращает: `{ pipelines: string[] }`

### Spreadsheets (Управление Google таблицами)

- **POST** `/spreadsheets` - Создание новой записи о Google таблице
  - Body: `{ spreadsheetId: string }`
  - Возвращает: `SpreadsheetResponseDto`
  - Для того, чтобы в таблицу сохранялись данные необходимо передать в этот запрос id нужной таблице. В самой таблице предварительно нужно выдать доступ на редактирование текущему сервис аккаунту, указанному в .env (GOOGLE_EMAIL) (В .env.example это `wb-parser@local-pointer-410111.iam.gserviceaccount.com`)

- **GET** `/spreadsheets` - Получение списка всех таблиц с пагинацией
  - Query параметры: `?page=1&limit=10` (опционально)
  - Возвращает: `PaginatedResponseDto<SpreadsheetResponseDto>`

- **DELETE** `/spreadsheets/:spreadsheetId` - Удаление записи о таблице
  - Параметры: `spreadsheetId` (string) - ID таблицы
  - Возвращает: `204 No Content`

### Tariffs (Тарифы)

- **GET** `/tariffs` - Получение списка тарифов с пагинацией
  - Query параметры: `?page=1&limit=10` (опционально)
  - Возвращает: `PaginatedResponseDto<TariffResponseDto>`

### Health Check

- **GET** `/health` - Проверка здоровья приложения
  - Возвращает: статус здоровья сервиса и зависимостей

### Bull Board (только в development режиме)

- **GET** `/bull-board` - Веб-интерфейс для мониторинга очередей BullMQ
  - Доступен только при `NODE_ENV=development`

## Структура проекта

```
wb-tariffs/
├── src/
│   ├── main.ts                          # Точка входа приложения
│   ├── app.module.ts                    # Корневой модуль NestJS
│   │
│   ├── config/                          # Конфигурация приложения
│   │   ├── config.module.ts
│   │   ├── config.service.ts
│   │   └── config.schema.ts
│   │
│   ├── common/                          # Общие утилиты и DTO
│   │   ├── const.ts
│   │   └── dto/
│   │       ├── expose-all.dto.ts
│   │       ├── paginated-response.dto.ts
│   │       └── pagination-query.dto.ts
│   │
│   ├── infrastructure/                  # Инфраструктурные модули
│   │   ├── database/
│   │   │   ├── knex/                    # Knex.js ORM
│   │   │   │   ├── knex.module.ts
│   │   │   │   ├── knex.service.ts
│   │   │   │   ├── knexfile.ts
│   │   │   │   ├── schema.ts
│   │   │   │   ├── migrations/          # Миграции БД
│   │   │   │   │   ├── 001_create_tariffs_table.ts
│   │   │   │   │   └── 002_create_google_spreadsheets_table.ts
│   │   │   │   └── seeds/               # Сиды БД
│   │   │   └── redis/                   # Redis клиент
│   │   │       ├── redis.module.ts
│   │   │       └── redis.service.ts
│   │   │
│   │   ├── wb-api/                      # Интеграция с WB API
│   │   │   ├── wb-api.module.ts
│   │   │   ├── wb-api.service.ts
│   │   │   ├── wb-api.fetcher.ts
│   │   │   └── schema/
│   │   │       ├── box-tarrifs.schema.ts
│   │   │       └── success.response.ts
│   │   │
│   │   └── google-spreadsheet/          # Интеграция с Google Sheets
│   │       ├── google-spreadsheet.module.ts
│   │       └── google-spreadsheet.service.ts
│   │
│   └── modules/                         # Бизнес-модули
│       ├── collector/                   # Модуль сбора данных
│       │   ├── collector.module.ts
│       │   ├── collector.service.ts
│       │   ├── collector.controller.ts
│       │   │
│       │   ├── configs/                 # Конфигурация пайплайнов
│       │   │   ├── wb-box-tariffs.const.ts
│       │   │   └── pipelines.config.ts
│       │   │
│       │   ├── core/                    # Ядро пайплайна
│       │   │   ├── pipeline-orchestrator.service.ts
│       │   │   ├── strategy-registry.service.ts
│       │   │   └── pipeline.types.ts
│       │   │
│       │   ├── strategies/              # Стратегии обработки
│       │   │   ├── interfaces/
│       │   │   │   ├── collect-strategy.interface.ts
│       │   │   │   ├── process-strategy.interface.ts
│       │   │   │   └── save-strategy.interface.ts
│       │   │   └── wbBoxTariffs/
│       │   │       ├── wb-box-tariffs-collect.strategy.ts
│       │   │       ├── normalize-tariffs-process.strategy.ts
│       │   │       ├── database-save.strategy.ts
│       │   │       ├── spreadsheet-save.strategy.ts
│       │   │       └── types.ts
│       │   │
│       │   └── workers/                 # Воркеры для обработки
│       │       ├── collect.worker.ts
│       │       ├── process.worker.ts
│       │       ├── save.worker.ts
│       │       └── pipeline-executor.worker.ts
│       │
│       ├── spreadsheets/                # Управление Google таблицами
│       │   ├── spreadsheets.module.ts
│       │   ├── spreadsheets.service.ts
│       │   ├── spreadsheets.controller.ts
│       │   └── dto/
│       │       ├── create-spreadsheet.dto.ts
│       │       └── spreadsheet-response.dto.ts
│       │
│       ├── tariffs/                     # Управление тарифами
│       │   ├── tariffs.module.ts
│       │   ├── tariffs.service.ts
│       │   ├── tariffs.controller.ts
│       │   └── dto/
│       │       └── tariff-response.dto.ts
│       │
│       └── health/                      # Health check
│           ├── health.module.ts
│           ├── health.service.ts
│           └── health.controller.ts
│
├── docker-compose.dev.yml               # Docker Compose конфигурация
├── Dockerfile                           # Docker образ
├── package.json                         # Зависимости проекта
├── tsconfig.json                        # TypeScript конфигурация
├── nest-cli.json                        # NestJS CLI конфигурация
└── README.md                            # Документация
```

Чуть подробнее про collector модуль, он представляет из себя экзекьютор пайплайна, состоящего из трех частей - collector, processor и saver. На каждом шаге отдельная bullmq джоба получает данные, преобразовывает их и сохраняет (соответственно). Каждый шаг описывается стратегией, в collector/strategies/interfaces лежат интерфейсы, которые должны имплементировать стратегии. По сути, имплементировав стратегию для любого шага можно легко заменить источник данных/маппинг/хранилище. Пайплайны (их может быть n штук) описываются в collector/configs/pipelines.config.ts. В этом файле объектом описывается какая/какие стратегие должны быть применены для каждого шага. Прежде чем использовать стратегии их нужно зарегистрировать в collector.module.ts и в collector.service.ts.
