import { Router } from "express";
import pool from "../db.js";

const router = Router();

router.get("/pass-percentage", async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        t.name AS teacher,
        s.name AS subject,
        COUNT(*) AS total_students,
        COUNT(*) FILTER (WHERE r.marks >= s.pass_marks) AS passed,
        ROUND(100.0 * COUNT(*) FILTER (WHERE r.marks >= s.pass_marks) / COUNT(*), 2) AS pass_percentage
      FROM results r
      JOIN teaching_assignments ta ON ta.id = r.assignment_id
      JOIN teachers t ON t.id = ta.teacher_id
      JOIN subjects s ON s.id = ta.subject_id
      GROUP BY ta.id, t.name, s.name
      ORDER BY t.name, s.name
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load analytics" });
  }
});

export default router;