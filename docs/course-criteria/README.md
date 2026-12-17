# Критерии дипломного проекта SteamIRL

Дата сверки с учебной базой: 2 декабря 2026 года.

В заявлении `43I-00_Diploma_Application_Nikitsenkau_Aliaksei 1 (1).docx` для SteamIRL выбраны семь критериев сложности. Этот каталог содержит русскоязычные рабочие конспекты соответствующих рубрик из [Diploma Project Knowledge Base](https://fictional-parakeet-5v5zgoe.pages.github.io/).

| № | Выбранный критерий | Рабочий конспект | Доказательства SteamIRL |
| --- | --- | --- | --- |
| 1 | Business Analysis | [business-analysis.md](business-analysis.md) | [BA traceability](../ba-traceability.md) и исходный BA DOCX |
| 2 | Backend | [backend-criteria-reference.md](../backend-criteria-reference.md) | [backend-assessment.md](../backend-assessment.md) |
| 3 | Frontend | [frontend.md](frontend.md) | [frontend-assessment.md](../frontend-assessment.md) |
| 4 | Database | [database.md](database.md) | [expert-checklist.md](../expert-checklist.md) и связанные материалы БД |
| 5 | Containerization | [containerization.md](containerization.md) | [Комплект для экспертной проверки](../containerization-assessment.md) |
| 6 | CI/CD | [cicd.md](cicd.md) | [Комплект для экспертной проверки](../cicd-assessment.md) |
| 7 | Refined UX | [refined-ux.md](refined-ux.md) | [UX materials](../ux/README.md) |

## Как использовать справочник

1. Перед изменением определить затронутые критерии и прочитать соответствующие файлы полностью.
2. Отдельно проверить BA и текущую реализацию: рубрика описывает ожидаемый результат, но не доказывает его наличие.
3. После изменения обновить код, тесты, документацию и проверяемые доказательства вместе.
4. Не объявлять критерий выполненным без воспроизводимой проверки.
5. Перед итоговой сдачей повторно сверить закрытую учебную базу: преподаватель может обновить формулировки.

## Не выбранные отдельные критерии

Adaptive UI, API Documentation, Auto Tests, Testing, Cloud, Microservices, AI Assistant и другие разделы базы знаний не перечислены как самостоятельные критерии в заявлении SteamIRL. Их отдельные практики могут входить в выбранные рубрики — например, Backend требует OpenAPI и 70% покрытия, Frontend требует responsive layout и тесты — но это не означает, что дополнительный критерий заявлен или полностью выполнен.

## Граница между критериями и BA

BA задаёт предметные требования, Must/Should/Could-истории, KPI и NFR. Учебные рубрики задают правила оценки семи выбранных дисциплин. Выполнение инженерной рубрики не означает автоматического выполнения всех BA-историй, KPI или NFR.
