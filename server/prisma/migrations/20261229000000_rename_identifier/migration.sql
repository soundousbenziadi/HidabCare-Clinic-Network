ALTER TABLE "identity"."PatientIdentifier" RENAME COLUMN "system" TO "source";
ALTER TABLE "identity"."PatientIdentifier" RENAME COLUMN "value" TO "local_id";
ALTER INDEX "identity"."PatientIdentifier_system_value_key" RENAME TO "PatientIdentifier_source_local_id_key";
