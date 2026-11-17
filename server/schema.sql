CREATE TABLE teachers (
  id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name  TEXT NOT NULL,
  email TEXT UNIQUE
);

CREATE TABLE subjects (
  id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       TEXT NOT NULL,
  code       TEXT NOT NULL UNIQUE,
  semester   INTEGER NOT NULL,
  max_marks  INTEGER NOT NULL DEFAULT 100,
  pass_marks INTEGER NOT NULL DEFAULT 40
);

CREATE TABLE students (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          TEXT NOT NULL,
  enrollment_no TEXT NOT NULL UNIQUE,
  semester      INTEGER NOT NULL
);

CREATE TABLE teaching_assignments (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  teacher_id    INTEGER NOT NULL REFERENCES teachers(id),
  subject_id    INTEGER NOT NULL REFERENCES subjects(id),
  academic_year TEXT NOT NULL,
  UNIQUE (teacher_id, subject_id, academic_year)
);

CREATE TABLE results (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id    INTEGER NOT NULL REFERENCES students(id),
  assignment_id INTEGER NOT NULL REFERENCES teaching_assignments(id),
  marks         INTEGER NOT NULL CHECK (marks >= 0),
  UNIQUE (student_id, assignment_id)
);

CREATE TABLE feedback (
  id                  INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  assignment_id       INTEGER NOT NULL REFERENCES teaching_assignments(id),
  rating_clarity      INTEGER NOT NULL CHECK (rating_clarity BETWEEN 1 AND 5),
  rating_pace         INTEGER NOT NULL CHECK (rating_pace BETWEEN 1 AND 5),
  rating_behavior     INTEGER NOT NULL CHECK (rating_behavior BETWEEN 1 AND 5),
  rating_punctuality  INTEGER NOT NULL CHECK (rating_punctuality BETWEEN 1 AND 5),
  comment             TEXT,
  sentiment           TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative')),
  topic               TEXT,
  created_at          DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE feedback_submissions (
  id            INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id    INTEGER NOT NULL REFERENCES students(id),
  assignment_id INTEGER NOT NULL REFERENCES teaching_assignments(id),
  UNIQUE (student_id, assignment_id)
);