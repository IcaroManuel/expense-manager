-- Restore dates captured before the category migration rebuilt the start fields.
DO $$
BEGIN
  IF to_regclass('"_billing_recurrence_start_backup"') IS NOT NULL THEN
    UPDATE "billings" b
    SET "startYear" = original."startYear",
        "startMonth" = original."startMonth"
    FROM "_billing_recurrence_start_backup" original
    WHERE b.id = original.id AND b.recurring;

    DROP TABLE "_billing_recurrence_start_backup";
  END IF;
END $$;
