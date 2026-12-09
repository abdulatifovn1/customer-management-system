-- AlterTable
ALTER TABLE "admins_profile" ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "status" "Status" NOT NULL DEFAULT 'active';

-- AlterTable
ALTER TABLE "groups" ALTER COLUMN "start_date" SET DATA TYPE DATE;

-- AlterTable
ALTER TABLE "students_group" ALTER COLUMN "joined_at" SET DATA TYPE DATE;

-- AlterTable
ALTER TABLE "students_profile" ADD COLUMN     "deleted_at" TIMESTAMP(3),
ALTER COLUMN "birth_date" SET DATA TYPE DATE;

-- AlterTable
ALTER TABLE "teachers_profile" ALTER COLUMN "birth_date" SET DATA TYPE DATE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "centers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
