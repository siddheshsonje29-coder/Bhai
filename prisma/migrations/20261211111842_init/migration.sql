-- CreateTable
CREATE TABLE "Student" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "semester" INTEGER NOT NULL,
    "branch" TEXT NOT NULL,
    "university" TEXT NOT NULL,
    "avatar" TEXT NOT NULL,
    "weeklyReadingHours" REAL NOT NULL,
    "weeklyReadingTarget" REAL NOT NULL,
    "studyStreak" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "Subject" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    CONSTRAINT "Subject_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MaterialProgress" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "totalPages" INTEGER NOT NULL,
    "readPages" INTEGER NOT NULL,
    "subjectId" TEXT NOT NULL,
    CONSTRAINT "MaterialProgress_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ModulePerformance" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "module" TEXT NOT NULL,
    "quizScore" REAL NOT NULL,
    "labScore" REAL NOT NULL,
    "subjectId" TEXT NOT NULL,
    CONSTRAINT "ModulePerformance_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AgentArtifact" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "agent" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "studentId" TEXT NOT NULL,
    CONSTRAINT "AgentArtifact_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StudyTask" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "studentId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StudyTask_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Exam" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "subject" TEXT NOT NULL,
    "examDate" DATETIME NOT NULL,
    "examType" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    CONSTRAINT "Exam_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Subject_studentId_idx" ON "Subject"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "Subject_studentId_name_key" ON "Subject"("studentId", "name");

-- CreateIndex
CREATE INDEX "MaterialProgress_subjectId_idx" ON "MaterialProgress"("subjectId");

-- CreateIndex
CREATE INDEX "MaterialProgress_subjectId_type_idx" ON "MaterialProgress"("subjectId", "type");

-- CreateIndex
CREATE INDEX "ModulePerformance_subjectId_idx" ON "ModulePerformance"("subjectId");

-- CreateIndex
CREATE INDEX "AgentArtifact_studentId_idx" ON "AgentArtifact"("studentId");

-- CreateIndex
CREATE INDEX "AgentArtifact_studentId_subject_idx" ON "AgentArtifact"("studentId", "subject");

-- CreateIndex
CREATE INDEX "StudyTask_studentId_idx" ON "StudyTask"("studentId");

-- CreateIndex
CREATE INDEX "StudyTask_studentId_dueDate_idx" ON "StudyTask"("studentId", "dueDate");

-- CreateIndex
CREATE INDEX "Exam_studentId_idx" ON "Exam"("studentId");

-- CreateIndex
CREATE INDEX "Exam_studentId_examDate_idx" ON "Exam"("studentId", "examDate");
