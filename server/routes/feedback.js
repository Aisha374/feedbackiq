import { Router } from "express";
import pool from "../db.js";
import crypto from "node:crypto";

const router = Router();

function makeKey(rollNo) {
  return crypto
    .createHmac("sha256", process.env.KEY_SECRET)
    .update(rollNo.trim().toLowerCase())
    .digest("hex");
}

async function getClassId(classCode) {
  const { rows } = await pool.query("SELECT id FROM classes WHERE code = $1", [
    String(classCode ?? "").trim(),
  ]);
  return rows[0]?.id ?? null;
}

// List of teacher + subject choices for ONE class
router.post("/assignments", async (req, res) => {
  try {
    const classId = await getClassId(req.body.classCode);
    if (!classId) return res.status(403).json({ error: "Wrong class code" });

    const { rows } = await pool.query(
      `SELECT ta.id, t.name AS teacher, t.photo_url AS "photoUrl", s.name AS subject
       FROM teaching_assignments ta
       JOIN teachers t ON t.id = ta.teacher_id
       JOIN subjects s ON s.id = ta.subject_id
       WHERE ta.class_id = $1
       ORDER BY s.name, t.name`,
      [classId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load teachers" });
  }
});

// Save one feedback entry
router.post("/", async (req, res) => {
  const {
    classCode, rollNo, assignmentId,
    ratingClarity, ratingPace, ratingBehavior, ratingPunctuality,
    comment,
  } = req.body;

  const classId = await getClassId(classCode);
  if (!classId) {
    return res.status(403).json({ error: "Wrong class code" });
  }

  const ratings = [ratingClarity, ratingPace, ratingBehavior, ratingPunctuality];
  const ratingsValid = ratings.every((r) => Number.isInteger(r) && r >= 1 && r <= 5);

  if (!rollNo?.trim() || rollNo.length > 30 || !Number.isInteger(assignmentId) || !ratingsValid) {
    return res.status(400).json({ error: "Please fill all fields correctly" });
  }
  const cleanComment = comment?.trim().slice(0, 1000) || null;
  const submitterKey = makeKey(rollNo);

  try {
    // the teacher must belong to this student's class
    const own = await pool.query(
      "SELECT 1 FROM teaching_assignments WHERE id = $1 AND class_id = $2",
      [assignmentId, classId]
    );
    if (!own.rowCount) {
      return res.status(400).json({ error: "Invalid teacher or subject" });
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "INSERT INTO feedback_submissions (submitter_key, assignment_id) VALUES ($1, $2)",
        [submitterKey, assignmentId]
      );
      await client.query(
        `INSERT INTO feedback
           (assignment_id, rating_clarity, rating_pace, rating_behavior, rating_punctuality, comment)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [assignmentId, ratingClarity, ratingPace, ratingBehavior, ratingPunctuality, cleanComment]
      );
      await client.query("COMMIT");
      res.status(201).json({ message: "Feedback submitted" });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "You already gave feedback for this teacher" });
    }
    if (err.code === "23503") {
      return res.status(400).json({ error: "Invalid teacher or subject" });
    }
    console.error(err.message);
    res.status(500).json({ error: "Something went wrong" });
  }
});

router.post("/status", async (req, res) => {
  const { classCode, rollNo } = req.body;

  const classId = await getClassId(classCode);
  if (!classId) {
    return res.status(403).json({ message: "Wrong class code" });
  }
  if (!rollNo || !rollNo.trim()) {
    return res.status(400).json({ message: "Roll number is required" });
  }

  try {
    const result = await pool.query(
      `SELECT fs.assignment_id
       FROM feedback_submissions fs
       JOIN teaching_assignments ta ON ta.id = fs.assignment_id
       WHERE fs.submitter_key = $1 AND ta.class_id = $2`,
      [makeKey(rollNo), classId]
    );
    res.json(result.rows.map((r) => r.assignment_id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;