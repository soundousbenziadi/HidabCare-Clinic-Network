-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "appointments";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "auth";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "identity";

-- CreateEnum
CREATE TYPE "auth"."Role" AS ENUM ('PATIENT', 'STAFF');

-- CreateEnum
CREATE TYPE "appointments"."Status" AS ENUM ('BOOKED', 'CANCELLED');

-- CreateTable
CREATE TABLE "auth"."User" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "auth"."Role" NOT NULL DEFAULT 'PATIENT',
    "patientId" TEXT,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."Patient" (
    "seq" SERIAL NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "birthDate" DATE NOT NULL,
    "phone" TEXT,
    "mergedIntoId" INTEGER,

    CONSTRAINT "Patient_pkey" PRIMARY KEY ("seq")
);

-- CreateTable
CREATE TABLE "identity"."PatientIdentifier" (
    "id" SERIAL NOT NULL,
    "system" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "patientSeq" INTEGER NOT NULL,

    CONSTRAINT "PatientIdentifier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments"."Doctor" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "clinicId" INTEGER NOT NULL,

    CONSTRAINT "Doctor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments"."Clinic" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Clinic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments"."Slot" (
    "id" SERIAL NOT NULL,
    "doctorId" INTEGER NOT NULL,
    "startsAt" TIMESTAMPTZ NOT NULL,
    "isBooked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Slot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments"."Appointment" (
    "id" SERIAL NOT NULL,
    "slotId" INTEGER NOT NULL,
    "patientId" TEXT NOT NULL,
    "status" "appointments"."Status" NOT NULL DEFAULT 'BOOKED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "auth"."User"("email");

-- CreateIndex
CREATE INDEX "Patient_lastName_birthDate_idx" ON "identity"."Patient"("lastName", "birthDate");

-- CreateIndex
CREATE UNIQUE INDEX "PatientIdentifier_system_value_key" ON "identity"."PatientIdentifier"("system", "value");

-- CreateIndex
CREATE UNIQUE INDEX "Clinic_name_key" ON "appointments"."Clinic"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Slot_doctorId_startsAt_key" ON "appointments"."Slot"("doctorId", "startsAt");

-- AddForeignKey
ALTER TABLE "identity"."Patient" ADD CONSTRAINT "Patient_mergedIntoId_fkey" FOREIGN KEY ("mergedIntoId") REFERENCES "identity"."Patient"("seq") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."PatientIdentifier" ADD CONSTRAINT "PatientIdentifier_patientSeq_fkey" FOREIGN KEY ("patientSeq") REFERENCES "identity"."Patient"("seq") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments"."Doctor" ADD CONSTRAINT "Doctor_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "appointments"."Clinic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments"."Slot" ADD CONSTRAINT "Slot_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "appointments"."Doctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments"."Appointment" ADD CONSTRAINT "Appointment_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "appointments"."Slot"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
