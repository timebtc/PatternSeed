# Security / Безопасность

## Reporting a security issue

Use **Security → Report a vulnerability** on [GitHub](https://github.com/timebtc/PatternSeed) if private reporting is available. Otherwise, ask [timebtc](https://github.com/timebtc) for a private channel without disclosing details publicly.

Provide the HTML SHA-256, browser and OS versions, how you opened the app, steps using public test data, and the expected and observed behavior. Keep the report private while the issue is under review.

**Never send a real master password, pattern image, seed phrase, private key or memory dump.** Check screenshots and logs before sharing. The app includes a public example for reproducing issues.

## Как сообщить о проблеме безопасности

Если приложение показывает скрытые слова, выдаёт разный результат при одинаковых данных или ведёт себя неожиданно, прекратите работу с конфиденциальными данными и сохраните номер версии либо SHA-256 файла.

### Конфиденциальное сообщение

Проверьте, доступна ли для [проекта PatternSeed](https://github.com/timebtc/PatternSeed) закрытая отправка отчёта через раздел **Security → Report a vulnerability**. Если такой возможности нет, запросите у [владельца проекта](https://github.com/timebtc) приватный канал связи. В публичной переписке ограничьтесь просьбой о контакте без технических подробностей.

Укажите в закрытом сообщении только сведения, необходимые для проверки.

- Версия приложения или SHA-256 файла `PatternSeed.html`.
- Браузер, операционная система и способ запуска файла.
- Действия на тестовых данных и ожидаемое поведение.
- Фактический результат и возможные последствия.

**Никогда не отправляйте мастер-пароль, личный рисунок, PNG карты, сид-фразу, приватные ключи или дамп памяти.** Используйте общедоступный пример из [спецификации](docs/specification.md#контрольные-примеры). Убедитесь, что снимки экрана, журналы и имена файлов не содержат личных данных.

### Проверка исправления

Для воспроизведения используйте отдельную копию проекта и тестовые данные. Добавьте тест, который фиксирует ожидаемое поведение. Соберите HTML, запустите проверки и повторите сценарий в затронутом браузере. Перед распространением сравните результаты восстановления с контрольными примерами и проверьте изменения исходников.

Границы автоматической проверки и порядок ручной проверки описаны в [docs/security.md](docs/security.md).
