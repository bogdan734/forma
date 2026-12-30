-- Последние записи человека одним зашифрованным свёртком: вскрыть его в разы быстрее, чем сотни записей по одной. rev: какие записи в нём уже учтены
CREATE TABLE packs (who TEXT PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL) WITHOUT ROWID;
