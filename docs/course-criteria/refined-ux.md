# Refined UX

Источник: [Diploma Project Knowledge Base — Refined UX](https://fictional-parakeet-5v5zgoe.pages.github.io/04-technical-requirements/04d-frontend-and-ux/refined-ux/)

Дата сверки: 2 декабря 2026 года. Это рабочий конспект, а не копия закрытой страницы.

UX specification должна описывать interaction logic, структуру интерфейса, навигацию и UX-требования. Планы исследований, гипотезы и автоматизированные browser checks нельзя выдавать за проведённое человеческое тестирование.

## Минимальные требования для проходной оценки

### Interaction design и сценарии

- Описать 2–3 ключевых пользовательских сценария от начала до результата.
- Для каждого указать последовательные шаги и действия пользователя.
- В сценарии должны быть starting point, основной путь, альтернативы, ошибки и успешное завершение.
- Каждый шаг обосновывается пользовательской целью.
- Каждый экран и действие сценария присутствует на навигационной диаграмме.

### Visual style и component library

- Описать цветовую палитру, typography, grid, компоненты и их states.
- Поддерживать единый визуальный стиль.
- Не дублировать элементы без необходимости.
- Создать понятную visual hierarchy.
- Component library должна следовать общим визуальным принципам проекта.

### Wireframes и mockups

- Подготовить минимум три ключевых экрана с элементами и mock content.
- Для интерактивных элементов показать результат взаимодействия.
- Предусмотреть понятные error messages.
- Показать validation warnings и ограничения, предотвращающие ошибки.
- Сохранить ясную visual hierarchy.

## Требования для максимальной оценки

### User research и personas

- Определить цели, задачи и методы исследования.
- Описать выборку и контекст.
- Проанализировать данные и сформулировать insights, needs и problems.
- Создать 1–2 реалистичные personas, связанные с фактическим исследованием.

### Usability testing

- Определить цели, гипотезы, задания и profiles участников.
- Провести тестирование с людьми.
- Зафиксировать success rate, time, errors и другие выбранные метрики.
- Выявить и приоритизировать проблемы.
- Внести изменения в prototype и показать связь изменений с результатами.

### Information architecture

- Создать sitemap, screen tree или flowchart со всеми разделами и связями.
- Показать primary/secondary transitions, menus, submenus и modal windows.
- Показать состояния authenticated/guest, empty/filled, loading/error.
- Описать основные navigation patterns.
- Проверить полноту относительно сценариев, глубину действий, предсказуемость, role/state visibility и единообразие названий.

### Дополнительные элементы

- Interactive prototype, например Figma.
- Accessibility: контраст, читаемые шрифты, не только цветовая индикация, размеры touch targets и keyboard navigation.
- Empty, loading и network-error states.

## Требования к итоговому документу

- Структурированный UX Design Specification в PDF либо комментированный проект Figma/Miro.
- Все диаграммы и mockups имеют названия и связи `scenarios → navigation → screens`.
- Для важных UX-решений дано краткое обоснование.
- В конце есть accessibility checklist на основе WCAG или другой объяснённой системы.

## Применение в SteamIRL

Материалы перечислены в [ux/README.md](../ux/README.md). BA содержит только один exploratory written response P1; неформальные разговоры не являются завершёнными интервью, а proto-personas остаются гипотезами до валидации. Необходимо сохранять PDF, editable source, prototype и evidence согласованными с BA и фактическим UI.
