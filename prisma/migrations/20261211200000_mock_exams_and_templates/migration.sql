-- CreateEnum
CREATE TYPE "MockExamType" AS ENUM ('TYT', 'AYT', 'LGS', 'YDT', 'OTHER');

-- CreateTable
CREATE TABLE "MockExam" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "examType" "MockExamType" NOT NULL DEFAULT 'TYT',
    "date" DATE NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MockExam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MockExamResult" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "rightCount" INTEGER NOT NULL DEFAULT 0,
    "wrongCount" INTEGER NOT NULL DEFAULT 0,
    "emptyCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "MockExamResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssignmentTemplate" (
    "id" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssignmentTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssignmentTemplateItem" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "resourceId" TEXT,
    "questionCount" INTEGER NOT NULL,
    "dailyTarget" INTEGER NOT NULL DEFAULT 100,
    "examMode" BOOLEAN NOT NULL DEFAULT false,
    "offsetDays" INTEGER NOT NULL DEFAULT 0,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "AssignmentTemplateItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MockExam_studentId_date_idx" ON "MockExam"("studentId", "date");

-- CreateIndex
CREATE INDEX "MockExamResult_examId_idx" ON "MockExamResult"("examId");

-- CreateIndex
CREATE UNIQUE INDEX "MockExamResult_examId_subject_key" ON "MockExamResult"("examId", "subject");

-- CreateIndex
CREATE INDEX "AssignmentTemplate_teacherId_idx" ON "AssignmentTemplate"("teacherId");

-- CreateIndex
CREATE INDEX "AssignmentTemplateItem_templateId_idx" ON "AssignmentTemplateItem"("templateId");

-- AddForeignKey
ALTER TABLE "MockExam" ADD CONSTRAINT "MockExam_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockExamResult" ADD CONSTRAINT "MockExamResult_examId_fkey" FOREIGN KEY ("examId") REFERENCES "MockExam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentTemplate" ADD CONSTRAINT "AssignmentTemplate_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentTemplateItem" ADD CONSTRAINT "AssignmentTemplateItem_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "AssignmentTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssignmentTemplateItem" ADD CONSTRAINT "AssignmentTemplateItem_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

