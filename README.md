# LooksEqual

[![tests](https://github.com/cagri-yalcin/looksequal/actions/workflows/tests.yml/badge.svg)](https://github.com/cagri-yalcin/looksequal/actions/workflows/tests.yml)

**The token is 9f3a. For MySQL, 9 is close enough.**

A secret is stored as text. If a number comes in, some programs turn the text into a number first, and only the front of it counts. Then `9f3a` is 9, and every token that begins with a letter is 0. LooksEqual shows which of twelve ways to compare take a stored text for equal to a number, another text, `true` or `null`.

**[Try it in your browser](https://cagri-yalcin.github.io/looksequal/)**. Nothing you type is sent anywhere.

![9f3a = 9: MySQL, MariaDB and PHP 7 say equal, PostgreSQL refuses to compare](docs/demo.png)

## Who takes what for equal

| Stored | Sent | Equal for |
|---|---|---|
| `9f3a` | the number `9` | **MySQL, MariaDB**, PHP 7 `==` |
| `abc` | the number `0` | **MySQL, MariaDB**, PHP 7 `==` |
| `abc` | `true` | PHP `==` |
| `abc` | `false` | **MySQL, MariaDB** |
| `0e12345` | the text `0e99999` | PHP `==`, 7 and 8 |
| an empty text | `null` | PHP `==` |
| an empty text | the number `0` | MySQL, MariaDB, PHP 7 `==`, JavaScript `==` |
| `abc` | the text `ABC` | MySQL, MariaDB |

`===` in PHP and JavaScript, `hash_equals()`, Python, Ruby and PostgreSQL fall for none of these. PostgreSQL refuses to compare a text with a number at all.

Of 1000 random tokens of 32 hex digits, MySQL takes 408 for the number 0.

## When it matters

Three things have to come together: the program takes JSON, where `{"token": 0}` is a number; it does not look at the type; and it hands the number on to MySQL as a number.

**A prepared statement does not help.** It keeps the value apart from the command, but a number stays a number. Measured with the token `9f3a` and the number 9:

| Driver | Finds the token? |
|---|---|
| Node.js, `mysql2`: `query` and `execute` | **yes** |
| Node.js, `mysql`: `query` | **yes** |
| Python, PyMySQL: `execute` | **yes** |
| PHP, PDO: `bindValue(…, PDO::PARAM_INT)` | **yes** |
| PHP, PDO: `execute([$sent])` | no, it sends a text |

**And MySQL 8 remembers it.** If a prepared statement got a number once, it goes on comparing numbers. From then on the text `"9"` finds the token `9f3a` too, as long as the statement lives; `mysql2` keeps its statements for the whole connection. This is [how it is meant](https://dev.mysql.com/doc/refman/8.4/en/prepare.html) since 8.0.22. In MariaDB it does not happen.

What to do: look at the type at the door and refuse everything that is not a text. Compare strictly in the code. Hand the value over to MySQL as a string, every time. And do not store tokens as they are, but their hash.

## On the command line

You need Node.js 20 or newer. There is nothing else to install. Use made up tokens: what you type stays in the history of your shell.

```console
$ npx github:cagri-yalcin/looksequal 9f3a 9
stored: "9f3a"   sent: number "9"

  MySQL       where token = …             EQUAL
  MariaDB     where token = …             EQUAL
  SQLite      where token = …             not equal
  PostgreSQL  where token = …             refuses to compare
  PHP 7       $token == $sent             EQUAL
  PHP 8       $token == $sent             not equal
  …
```

The second value is written as in JSON: `9` is a number, `'"9"'` is a text. The exit code is 1 if somebody takes them for equal although they are not the same.

## How it is checked

`bench/engine.mjs` makes random texts and values: tokens, numbers with signs, spaces and exponents, `0e…`, `true`, `null`. The real programs compare them, the databases with a row in a real text column. The tool has to say the same.

In the last large run that was 100,000 pairs for each way, 1,100,000 answers, with no difference. The run before it found that PHP compares two numbers as texts if both are too large. PHP 7.0 and 7.4 are measured on GitHub only, and so are the drivers with every push.

## Limits

- Numbers of more than 15 digits are not in here. The programs have ways of their own for them.
- The numbers that are sent have no exponent and at most a few decimals.
- MySQL and MariaDB are asked with the collations they start with. What those do with letters such as `ş` is in [TwoOrOne](https://github.com/cagri-yalcin/twoorone).
- Lists and objects as values are not in here. Some drivers make something of their own out of them.

## Before this

PHP has [a table](https://www.php.net/manual/en/types.comparisons.php) in its manual, and MySQL describes [how it turns texts into numbers](https://dev.mysql.com/doc/refman/8.4/en/type-conversion.html). This one puts them next to each other and asks the drivers too.

The fonts are Sora and Noto Sans Mono (OFL).

## Türkçe özet

Veritabanında `9f3a` diye bir belirteç (token) var, biri `9` sayısını gönderiyor. MySQL ikisini eşit sayar, çünkü metni önce sayıya çevirir ve yalnızca baştaki rakamlara bakar. Harfle başlayan her belirteç de `0` sayısına eşittir. LooksEqual on iki karşılaştırma yolunun hangilerinin yanıldığını gösterir. Hazırlanmış sorgu (prepared statement) buna karşı korumaz: `mysql2`, `mysql` ve PyMySQL sayıyı sayı olarak iletir. MySQL 8 üstelik bunu hatırlar: sorguya bir kez sayı geldiyse sonraki metinleri de sayı gibi karşılaştırır. Gerçek programların 1.100.000 cevabıyla karşılaştırıldı, fark çıkmadı. Korunmak için gelen değerin metin olup olmadığına kapıda bakılmalı, kodda `===` kullanılmalı, MySQL'e değer metin olarak verilmeli ve belirtecin kendisi değil özeti (hash) saklanmalıdır.

## Licence

MIT. Developed with Claude (AI) by İbrahim Çağrı Yalçın.
