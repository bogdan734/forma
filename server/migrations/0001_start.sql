-- Человека по этой базе не узнать: вместо номера Телеграма хеш с секретом сервера, а сами записи зашифрованы ключом, которого здесь нет
CREATE TABLE people (who TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT) WITHOUT ROWID;
-- rev растёт с каждой записью: телефон просит только то, что новее его номера. data NULL: запись удалена
CREATE TABLE docs (who TEXT NOT NULL, id TEXT NOT NULL, rev INTEGER NOT NULL, data TEXT, PRIMARY KEY (who, id)) WITHOUT ROWID;
CREATE INDEX docs_rev ON docs (who, rev);
CREATE TABLE photos (who TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (who, id)) WITHOUT ROWID;
-- Личные адреса для телефона и виджета. Хранится только хеш: сам адрес есть лишь у человека
CREATE TABLE links (hash TEXT PRIMARY KEY, who TEXT NOT NULL, kind TEXT NOT NULL) WITHOUT ROWID;
CREATE INDEX links_who ON links (who, kind);
-- Сколько запросов к ИИ потрачено за день
CREATE TABLE spent (day TEXT NOT NULL, who TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, who)) WITHOUT ROWID;
