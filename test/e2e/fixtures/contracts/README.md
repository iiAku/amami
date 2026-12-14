# Vendored token contracts

Compiled Michelson scripts used by the e2e chain setup to originate token
contracts on shadownet.

| File | Source | Notes |
| --- | --- | --- |
| `fa2.json` | [`KT1NwcTM9X1DzMegUppBnrPgCpits75dpJxR`](https://tzkt.io/KT1NwcTM9X1DzMegUppBnrPgCpits75dpJxR) (objkt FA2), fetched from the TzKT API | Standard TZIP-12 storage, including the `%token_metadata` big map that TzKT indexes |
| `fa12.json` | [`KT1K9gCRgaLRFKTErYt1wVxA3Frb9FjasjTV`](https://tzkt.io/KT1K9gCRgaLRFKTErYt1wVxA3Frb9FjasjTV) (kUSD), fetched from the TzKT API | FA1.2 with `%token_metadata`, which TzKT indexes as a token |