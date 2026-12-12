import { Router } from "express";
import { z } from "zod";
import { pool } from "./db.js";

export const router = Router();

const studentSchema = z.object({
  studentNumber: z.string().trim().min(1).max(30),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(30).default(""),
  department: z.string().trim().min(1).max(100),
  yearOfStudy: z.coerce.number().int().min(1).max(8),
  status: z.enum(["Active", "On leave", "Graduated"]).default("Active"),
});
const courseSchema = z.object({
  code: z.string().trim().min(1).max(30),
  title: z.string().trim().min(1).max(150),
  department: z.string().trim().min(1).max(100),
  credits: z.coerce.number().int().min(1).max(30),
  instructor: z.string().trim().min(1).max(120),
});
const enrollmentSchema = z.object({
  studentId: z.coerce.number().int().positive(),
  courseId: z.coerce.number().int().positive(),
  semester: z.string().trim().min(1).max(30),
  academicYear: z.string().trim().min(4).max(20),
});

function validate(schema, body, res) {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input." });
    return null;
  }
  return parsed.data;
}

function handleDatabaseError(error, res, next) {
  if (error.code === "23505") {
    return res.status(409).json({ error: "A record with that email, number, or code already exists." });
  }
  if (error.code === "23503") {
    return res.status(400).json({ error: "The selected student or course no longer exists." });
  }
  return next(error);
}

router.get("/dashboard", async (_req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*)::int FROM students WHERE status = 'Active') AS active_students,
        (SELECT COUNT(*)::int FROM courses) AS courses,
        (SELECT COUNT(*)::int FROM enrollments) AS enrollments,
        (SELECT COUNT(*)::int FROM students WHERE created_at >= date_trunc('month', NOW())) AS new_students,
        (SELECT COUNT(*)::int FROM courses WHERE created_at >= date_trunc('month', NOW())) AS new_courses
    `);
    const recent = await pool.query(`
      SELECT e.id, e.semester, e.academic_year AS "academicYear",
        s.first_name || ' ' || s.last_name AS "studentName",
        s.student_number AS "studentNumber", c.code AS "courseCode", c.title AS "courseTitle"
      FROM enrollments e
      JOIN students s ON s.id = e.student_id
      JOIN courses c ON c.id = e.course_id
      ORDER BY e.enrolled_at DESC
      LIMIT 6
    `);
    res.json({ stats: result.rows[0], recentEnrollments: recent.rows });
  } catch (error) {
    next(error);
  }
});

router.get("/students", async (_req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT id, student_number AS "studentNumber", first_name AS "firstName",
        last_name AS "lastName", email, phone, department, year_of_study AS "yearOfStudy",
        status, created_at AS "createdAt"
      FROM students ORDER BY created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

router.post("/students", async (req, res, next) => {
  const data = validate(studentSchema, req.body, res);
  if (!data) return;
  try {
    const result = await pool.query(`
      INSERT INTO students (student_number, first_name, last_name, email, phone, department, year_of_study, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, student_number AS "studentNumber", first_name AS "firstName",
        last_name AS "lastName", email, phone, department, year_of_study AS "yearOfStudy", status
    `, [data.studentNumber, data.firstName, data.lastName, data.email.toLowerCase(), data.phone, data.department, data.yearOfStudy, data.status]);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    handleDatabaseError(error, res, next);
  }
});

router.delete("/students/:id", async (req, res, next) => {
  try {
    const result = await pool.query("DELETE FROM students WHERE id = $1 RETURNING id", [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: "Student not found." });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.get("/courses", async (_req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT c.id, c.code, c.title, c.department, c.credits, c.instructor,
        COUNT(e.id)::int AS "enrollmentCount"
      FROM courses c LEFT JOIN enrollments e ON e.course_id = c.id
      GROUP BY c.id ORDER BY c.code
    `);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

router.post("/courses", async (req, res, next) => {
  const data = validate(courseSchema, req.body, res);
  if (!data) return;
  try {
    const result = await pool.query(`
      INSERT INTO courses (code, title, department, credits, instructor)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, code, title, department, credits, instructor
    `, [data.code.toUpperCase(), data.title, data.department, data.credits, data.instructor]);
    res.status(201).json({ ...result.rows[0], enrollmentCount: 0 });
  } catch (error) {
    handleDatabaseError(error, res, next);
  }
});

router.delete("/courses/:id", async (req, res, next) => {
  try {
    const result = await pool.query("DELETE FROM courses WHERE id = $1 RETURNING id", [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: "Course not found." });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.get("/enrollments", async (_req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT e.id, e.student_id AS "studentId", e.course_id AS "courseId",
        e.semester, e.academic_year AS "academicYear", e.enrolled_at AS "enrolledAt",
        s.first_name || ' ' || s.last_name AS "studentName", s.student_number AS "studentNumber",
        c.code AS "courseCode", c.title AS "courseTitle", c.credits
      FROM enrollments e
      JOIN students s ON s.id = e.student_id
      JOIN courses c ON c.id = e.course_id
      ORDER BY e.enrolled_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

router.post("/enrollments", async (req, res, next) => {
  const data = validate(enrollmentSchema, req.body, res);
  if (!data) return;
  try {
    const result = await pool.query(`
      INSERT INTO enrollments (student_id, course_id, semester, academic_year)
      VALUES ($1, $2, $3, $4)
      RETURNING id
    `, [data.studentId, data.courseId, data.semester, data.academicYear]);
    res.status(201).json({ id: result.rows[0].id });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ error: "This student is already enrolled in that course for this term." });
    }
    handleDatabaseError(error, res, next);
  }
});

router.delete("/enrollments/:id", async (req, res, next) => {
  try {
    const result = await pool.query("DELETE FROM enrollments WHERE id = $1 RETURNING id", [req.params.id]);
    if (!result.rowCount) return res.status(404).json({ error: "Enrollment not found." });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});
