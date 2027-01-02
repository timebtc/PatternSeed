# PatternSeed · Changelog / История изменений

## 2027-01-02 · Word styling / Оформление слов

- The final word uses the same text, background and border colors as the other words for all three phrase lengths.
- Во фразах из 12, 18 и 24 слов последняя карточка выглядит так же, как остальные. Расчёт последнего слова и нумерация не изменились.

| HTML | SHA-256 |
| --- | --- |
| `PatternSeed.html` · 189,377 bytes | `d35409bc8fbb8e388d3223dd4c5bb666f3db51d85b989e91ed999325f0a5ab07` |

## 2027-01-02

[Previous public snapshot / Предыдущая версия](https://github.com/timebtc/PatternSeed/tree/1599b7f54fcbdfa087996b01fbba6686f47fe6d2)

| HTML | SHA-256 |
| --- | --- |
| `PatternSeed.html` · 189,467 bytes | `78588c66c033e40560c06f28768ecffa772856641d6330a136aad879c58252bc` |
| Previous · 169,499 bytes | `41b40fdd30ad4c6341ff5cffcfc80794aca63880832f0af7c10451786e15e824` |

### English

- The master password determines the same word map as before. The dictionary, key derivation, word permutation, cell ordering and phrase calculation are unchanged.
- The 64 × 32 grid now has stronger guides every 8 columns and 4 rows. The PNG export uses the same guides and blue cells. Saving requires a complete pattern. A change during encoding cancels the outdated download.
- Generate a new random pattern at any time using the browser's Web Crypto API. The app warns about small areas and short or predictable master passwords.
- Rapid taps and strokes register in order while the map is being calculated. Changing the password invalidates the previous map. Clearing the session resets keyboard focus to the first cell.
- Words are hidden by default. Clipboard failure keeps them hidden, and the fallback runs only when needed.
- The repository now includes separate sources, both languages, offline build scripts, test vectors and integrity checks. The public file and `dist/PatternSeed.html` come from the same build.

### Русский

- Тот же мастер-пароль даёт прежнюю карту слов. Словарь, получение ключа, перестановка слов, порядок ячеек и расчёт фразы сохранены.
- На сетке 64 × 32 усилены линии через 8 столбцов и 4 строки. В PNG видны те же направляющие и синие ячейки. Сохранить можно только завершённый рисунок. Изменение во время кодирования отменяет скачивание устаревшей карты.
- Случайные рисунки можно создавать многократно с помощью Web Crypto. Добавлены предупреждения о малой области, коротких и предсказуемых мастер-паролях.
- Быстрые нажатия и штрихи обрабатываются по порядку во время расчёта карты. Смена мастер-пароля сбрасывает предыдущую карту. Очистка сеанса возвращает клавиатурный курсор к первой ячейке.
- Слова скрыты по умолчанию. При ошибке копирования они остаются скрытыми. Резервный способ применяется только при необходимости.
- Исходники разделены по назначению. Добавлены инструкции на двух языках, автономная сборка, контрольные примеры и проверки целостности. Файл в корне и `dist/PatternSeed.html` создаются одной сборкой.
