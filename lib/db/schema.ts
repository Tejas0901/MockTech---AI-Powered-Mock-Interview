import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const MockInterview = pgTable(
  "mockInterview",
  {
    id: serial("id").primaryKey(),
    jsonMockResp: text("jsonMockResp").notNull(),
    jobPosition: varchar("jobPosition").notNull(),
    jobDesc: varchar("jobDesc").notNull(),
    jobExperience: varchar("jobExperience").notNull(),
    createdBy: varchar("createdBy").notNull(),
    createdAt: varchar("createdAt"),
    mockId: varchar("mockId").notNull(),
    userId: varchar("userId", { length: 255 }),
    questionCount: integer("questionCount"),
    createdTimestamp: timestamp("createdTimestamp", {
      withTimezone: true,
    }).defaultNow(),
  },
  (table) => ({
    mockIdIdx: index("mock_interview_mock_id_idx").on(table.mockId),
    userIdIdx: index("mock_interview_user_id_idx").on(table.userId),
    createdByIdx: index("mock_interview_created_by_idx").on(table.createdBy),
  })
);

export const UserAnswer = pgTable(
  "userAnswer",
  {
    id: serial("id").primaryKey(),
    mockIdRef: varchar("mockId").notNull(),
    question: varchar("question").notNull(),
    correctAns: text("correctAns"),
    userAns: text("userAns"),
    feedback: text("feedback"),
    rating: varchar("rating"),
    userEmail: varchar("userEmail"),
    createdAt: varchar("createdAt"),
    userId: varchar("userId", { length: 255 }),
    questionIndex: integer("questionIndex"),
    score: integer("score"),
    submittedAt: timestamp("submittedAt", { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    mockIdRefIdx: index("user_answer_mock_id_idx").on(table.mockIdRef),
    mockQuestionIdx: index("user_answer_mock_question_idx").on(
      table.mockIdRef,
      table.questionIndex
    ),
  })
);

export type MockInterviewRow = typeof MockInterview.$inferSelect;
export type NewMockInterviewRow = typeof MockInterview.$inferInsert;
export type UserAnswerRow = typeof UserAnswer.$inferSelect;
export type NewUserAnswerRow = typeof UserAnswer.$inferInsert;
