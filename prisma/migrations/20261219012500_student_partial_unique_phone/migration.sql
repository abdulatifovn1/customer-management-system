-- DropIndex
DROP INDEX "students_profile_phone_branch_id_key";

-- CreateIndex
CREATE UNIQUE INDEX "students_profile_phone_branch_id_key" ON "students_profile"("phone", "branch_id") WHERE ("deleted_at" IS NULL);
