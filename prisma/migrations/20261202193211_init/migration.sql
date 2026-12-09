-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('male', 'female', 'other');

-- CreateEnum
CREATE TYPE "Status" AS ENUM ('active', 'inactive', 'frozen', 'deleted');

-- CreateEnum
CREATE TYPE "WeekDay" AS ENUM ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday');

-- CreateEnum
CREATE TYPE "EnrollmentStatus" AS ENUM ('active', 'trial', 'frozen', 'left', 'left_after_trial', 'completed', 'removed');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('superadmin', 'center_owner', 'branch_admin', 'admin', 'teacher', 'student');

-- CreateTable
CREATE TABLE "centers" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "logo" TEXT,
    "phone" TEXT,
    "status" "Status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "centers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branches" (
    "id" SERIAL NOT NULL,
    "center_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "login_id" INTEGER NOT NULL,
    "role" "Role" NOT NULL,
    "center_id" INTEGER,
    "branch_id" INTEGER,
    "fullname" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "photo" TEXT,
    "telegram" TEXT,
    "password_hash" TEXT NOT NULL,
    "must_change_password" BOOLEAN NOT NULL DEFAULT true,
    "token_version" INTEGER NOT NULL DEFAULT 0,
    "last_login_at" TIMESTAMP(3),
    "status" "Status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rooms" (
    "id" SERIAL NOT NULL,
    "center_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "courses" (
    "id" SERIAL NOT NULL,
    "center_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "duration_min" INTEGER NOT NULL,
    "duration_month" INTEGER NOT NULL,
    "price" DECIMAL(65,30) NOT NULL,
    "description" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teachers_profile" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "center_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "fullname" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "birth_date" TIMESTAMP(3) NOT NULL,
    "gender" "Gender" NOT NULL,
    "photo" TEXT,
    "coin_balance" INTEGER NOT NULL DEFAULT 0,
    "status" "Status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "teachers_profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teachers_group" (
    "id" SERIAL NOT NULL,
    "center_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "teacher_id" INTEGER NOT NULL,
    "group_id" INTEGER NOT NULL,
    "is_primary" BOOLEAN NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "teachers_group_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "groups" (
    "id" SERIAL NOT NULL,
    "center_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "course_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "room_id" INTEGER NOT NULL,
    "lesson_days" "WeekDay"[],
    "start_time" TEXT NOT NULL,
    "duration_min" INTEGER NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "students_profile" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "center_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "fullname" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "birth_date" TIMESTAMP(3) NOT NULL,
    "gender" "Gender" NOT NULL,
    "address" TEXT,
    "telegram" TEXT,
    "photo" TEXT,
    "coin_balance" INTEGER NOT NULL DEFAULT 0,
    "status" "Status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "students_profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "students_group" (
    "id" SERIAL NOT NULL,
    "center_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "student_id" INTEGER NOT NULL,
    "group_id" INTEGER NOT NULL,
    "enrollment_status" "EnrollmentStatus" NOT NULL DEFAULT 'active',
    "joined_at" TIMESTAMP(3) NOT NULL,
    "left_at" TIMESTAMP(3),
    "frozen_from" TIMESTAMP(3),
    "frozen_until" TIMESTAMP(3),
    "frozen_reason" TEXT,
    "discount_percent" DECIMAL(65,30),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "students_group_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "centers_name_key" ON "centers"("name");

-- CreateIndex
CREATE UNIQUE INDEX "branches_name_center_id_key" ON "branches"("name", "center_id");

-- CreateIndex
CREATE UNIQUE INDEX "branches_phone_center_id_key" ON "branches"("phone", "center_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_login_id_key" ON "users"("login_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_id_center_id_key" ON "users"("id", "center_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_center_id_key" ON "users"("phone", "center_id");

-- CreateIndex
CREATE UNIQUE INDEX "rooms_branch_id_name_key" ON "rooms"("branch_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "courses_name_center_id_key" ON "courses"("name", "center_id");

-- CreateIndex
CREATE UNIQUE INDEX "teachers_profile_user_id_key" ON "teachers_profile"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "teachers_profile_phone_branch_id_key" ON "teachers_profile"("phone", "branch_id");

-- CreateIndex
CREATE UNIQUE INDEX "teachers_group_teacher_id_group_id_key" ON "teachers_group"("teacher_id", "group_id");

-- CreateIndex
CREATE UNIQUE INDEX "groups_id_branch_id_key" ON "groups"("id", "branch_id");

-- CreateIndex
CREATE UNIQUE INDEX "groups_name_branch_id_key" ON "groups"("name", "branch_id");

-- CreateIndex
CREATE UNIQUE INDEX "students_profile_user_id_key" ON "students_profile"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "students_profile_phone_branch_id_key" ON "students_profile"("phone", "branch_id");

-- CreateIndex
CREATE UNIQUE INDEX "students_profile_id_branch_id_key" ON "students_profile"("id", "branch_id");

-- CreateIndex
CREATE UNIQUE INDEX "students_group_student_id_group_id_key" ON "students_group"("student_id", "group_id");

-- AddForeignKey
ALTER TABLE "branches" ADD CONSTRAINT "branches_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "centers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "centers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "courses" ADD CONSTRAINT "courses_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "centers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teachers_profile" ADD CONSTRAINT "teachers_profile_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "centers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teachers_profile" ADD CONSTRAINT "teachers_profile_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teachers_group" ADD CONSTRAINT "teachers_group_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "centers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teachers_group" ADD CONSTRAINT "teachers_group_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teachers_group" ADD CONSTRAINT "teachers_group_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "groups" ADD CONSTRAINT "groups_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "centers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "groups" ADD CONSTRAINT "groups_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "groups" ADD CONSTRAINT "groups_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "groups" ADD CONSTRAINT "groups_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students_profile" ADD CONSTRAINT "students_profile_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "centers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students_profile" ADD CONSTRAINT "students_profile_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students_group" ADD CONSTRAINT "students_group_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "centers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students_group" ADD CONSTRAINT "students_group_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "students_group" ADD CONSTRAINT "students_group_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Global Login ID Sequence
CREATE SEQUENCE global_login_id_seq START WITH 10000 INCREMENT BY 1 NO CYCLE;

DROP INDEX IF EXISTS "centers_name_key";
CREATE UNIQUE INDEX "centers_name_active_key" ON "centers"("name") WHERE "deleted_at" IS NULL;

DROP INDEX IF EXISTS "branches_name_center_id_key";
CREATE UNIQUE INDEX "branches_name_center_id_active_key" ON "branches"("name", "center_id") WHERE "deleted_at" IS NULL;

DROP INDEX IF EXISTS "branches_phone_center_id_key";
CREATE UNIQUE INDEX "branches_phone_center_id_active_key" ON "branches"("phone", "center_id") WHERE "deleted_at" IS NULL;

DROP INDEX IF EXISTS "rooms_branch_id_name_key";
CREATE UNIQUE INDEX "rooms_branch_id_name_active_key" ON "rooms"("branch_id", "name") WHERE "deleted_at" IS NULL;

DROP INDEX IF EXISTS "courses_name_center_id_key";
CREATE UNIQUE INDEX "courses_name_center_id_active_key" ON "courses"("name", "center_id") WHERE "deleted_at" IS NULL;

DROP INDEX IF EXISTS "groups_name_branch_id_key";
CREATE UNIQUE INDEX "groups_name_branch_id_active_key" ON "groups"("name", "branch_id") WHERE "deleted_at" IS NULL;

ALTER TABLE "users" ADD CONSTRAINT "users_role_tenant_check" CHECK (
  ("role" = 'superadmin' AND "center_id" IS NULL AND "branch_id" IS NULL) OR
  ("role" = 'center_owner' AND "center_id" IS NOT NULL AND "branch_id" IS NULL) OR
  ("role" IN ('branch_admin', 'admin', 'teacher', 'student') AND "center_id" IS NOT NULL AND "branch_id" IS NOT NULL)
);
