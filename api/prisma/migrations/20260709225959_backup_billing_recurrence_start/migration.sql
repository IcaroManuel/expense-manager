-- Capture original dates only when the old billing schema is still present.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'billings'
      AND column_name = 'name'
  ) THEN
    CREATE TABLE "_billing_recurrence_start_backup" (
      id TEXT PRIMARY KEY,
      "startYear" INTEGER NOT NULL,
      "startMonth" INTEGER NOT NULL
    );

    INSERT INTO "_billing_recurrence_start_backup" (id, "startYear", "startMonth")
    SELECT id, "startYear", "startMonth"
    FROM "billings"
    WHERE recurring
      AND "startYear" BETWEEN 1900 AND 9999
      AND "startMonth" BETWEEN 1 AND 12;
  END IF;
END $$;
