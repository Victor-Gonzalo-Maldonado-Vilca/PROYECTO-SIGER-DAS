-- ILA-0077: observaciones editables y bloqueo optimista de la conformidad (EDU-0019)
ALTER TABLE tab_cs ADD COLUMN IF NOT EXISTS observaciones VARCHAR(500);
ALTER TABLE tab_cs ADD COLUMN IF NOT EXISTS version INT NOT NULL DEFAULT 1;
