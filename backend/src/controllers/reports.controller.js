const { query } = require('../config/db');
const { success, badRequest, forbidden } = require('../utils/apiResponse');

/**
 * POST /api/reports/generate
 * Homeroom teacher or admin triggers report card generation for a class.
 */
exports.generate = async (req, res, next) => {
  try {
    const { classId, semesterId } = req.body;

    // Verify homeroom teacher owns this class
    if (req.user.role === 'homeroom_teacher') {
      const { rows } = await query(
        `SELECT c.id FROM classes c
         JOIN teachers t ON t.id = c.homeroom_teacher_id
         WHERE c.id = $1 AND t.user_id = $2`,
        [classId, req.user.id]
      );
      if (!rows.length) return forbidden(res, 'You are not the homeroom teacher for this class');
    }

    // Check all subjects have submitted marks
    const { rows: pending } = await query(
      `SELECT COUNT(*) AS cnt FROM marks
       WHERE class_id = $1 AND semester_id = $2 AND submitted = FALSE`,
      [classId, semesterId]
    );
    if (parseInt(pending[0].cnt, 10) > 0) {
      return badRequest(res, `${pending[0].cnt} mark(s) not yet submitted. All marks must be submitted first.`);
    }

    // Upsert report cards using window function for rank
    await query(
      `INSERT INTO report_cards (student_id, semester_id, class_id, total_score, average_score, rank, status)
       SELECT
         sub.student_id, sub.semester_id, sub.class_id,
         sub.total, sub.avg,
         DENSE_RANK() OVER (ORDER BY sub.total DESC),
         sub.status
       FROM (
         SELECT
           m.student_id, m.semester_id, m.class_id,
           SUM(m.score)                                                AS total,
           ROUND(AVG(m.score), 2)                                      AS avg,
           CASE WHEN AVG(m.score) >= 50 THEN 'PASS' ELSE 'FAIL' END   AS status
         FROM marks m
         WHERE m.class_id = $1 AND m.semester_id = $2
         GROUP BY m.student_id, m.semester_id, m.class_id
       ) sub
       ON CONFLICT (student_id, semester_id)
       DO UPDATE SET
         total_score   = EXCLUDED.total_score,
         average_score = EXCLUDED.average_score,
         rank          = EXCLUDED.rank,
         status        = EXCLUDED.status,
         generated_at  = NOW()`,
      [classId, semesterId]
    );

    return success(res, null, 'Report cards generated successfully');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/reports/class/:classId?semesterId=
 * Full class roster — the table shown in the guideline sample.
 */
exports.getClassReport = async (req, res, next) => {
  try {
    const { classId } = req.params;
    const { semesterId } = req.query;
    if (!semesterId) return badRequest(res, 'semesterId required');

    // Class info
    const { rows: classInfo } = await query(
      `SELECT c.grade, c.section, ay.year_label, sem.semester_number,
              u.full_name AS homeroom_teacher
       FROM classes c
       JOIN academic_years ay ON ay.id = c.academic_year_id
       JOIN semesters sem ON sem.id = $2
       LEFT JOIN teachers t ON t.id = c.homeroom_teacher_id
       LEFT JOIN users u ON u.id = t.user_id
       WHERE c.id = $1`,
      [classId, semesterId]
    );

    // Student rows with pivoted subject scores
    const { rows: students } = await query(
      `SELECT
         u.full_name AS student_name,
         s.gender,
         s.student_id,
         MAX(CASE WHEN sub.code = 'MATH' THEN m.score END) AS maths,
         MAX(CASE WHEN sub.code = 'ENG'  THEN m.score END) AS english,
         MAX(CASE WHEN sub.code = 'BIO'  THEN m.score END) AS biology,
         MAX(CASE WHEN sub.code = 'CHEM' THEN m.score END) AS chemistry,
         MAX(CASE WHEN sub.code = 'PHY'  THEN m.score END) AS physics,
         rc.total_score   AS total,
         rc.average_score AS average,
         rc.rank,
         rc.status,
         rc.is_published
       FROM marks m
       JOIN students s    ON s.id = m.student_id
       JOIN users u       ON u.id = s.user_id
       JOIN subjects sub  ON sub.id = m.subject_id
       JOIN report_cards rc ON rc.student_id = m.student_id AND rc.semester_id = m.semester_id
       WHERE m.class_id = $1 AND m.semester_id = $2
       GROUP BY u.full_name, s.gender, s.student_id, rc.total_score,
                rc.average_score, rc.rank, rc.status, rc.is_published
       ORDER BY rc.rank`,
      [classId, semesterId]
    );

    return success(res, { classInfo: classInfo[0], students });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/reports/student/:studentId?semesterId=
 */
exports.getStudentReport = async (req, res, next) => {
  try {
    const { studentId } = req.params;
    const { semesterId } = req.query;

    // Students can only view their own published report
    if (req.user.role === 'student') {
      const { rows: own } = await query(
        'SELECT id FROM students WHERE user_id = $1', [req.user.id]
      );
      if (!own.length || own[0].id !== parseInt(studentId, 10)) {
        return forbidden(res, 'Access denied');
      }
      // Check published
      const { rows: pub } = await query(
        'SELECT is_published FROM report_cards WHERE student_id = $1 AND semester_id = $2',
        [studentId, semesterId]
      );
      if (!pub.length || !pub[0].is_published) {
        return badRequest(res, 'Results not yet published');
      }
    }

    const { rows } = await query(
      `SELECT
         u.full_name, s.student_id, s.gender,
         c.grade, c.section,
         ay.year_label, sem.semester_number,
         sub.name AS subject, sub.code, m.score, sub.pass_mark,
         CASE WHEN m.score >= sub.pass_mark THEN 'PASS' ELSE 'FAIL' END AS subject_status,
         rc.total_score, rc.average_score, rc.rank, rc.status
       FROM marks m
       JOIN students s    ON s.id = m.student_id
       JOIN users u       ON u.id = s.user_id
       JOIN subjects sub  ON sub.id = m.subject_id
       JOIN classes c     ON c.id = m.class_id
       JOIN semesters sem ON sem.id = m.semester_id
       JOIN academic_years ay ON ay.id = sem.academic_year_id
       JOIN report_cards rc ON rc.student_id = m.student_id AND rc.semester_id = m.semester_id
       WHERE m.student_id = $1 AND m.semester_id = $2
       ORDER BY sub.name`,
      [studentId, semesterId]
    );
    return success(res, rows);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/reports/publish  — homeroom teacher publishes results
 */
exports.publish = async (req, res, next) => {
  try {
    const { classId, semesterId } = req.body;

    if (req.user.role === 'homeroom_teacher') {
      const { rows } = await query(
        `SELECT c.id FROM classes c JOIN teachers t ON t.id = c.homeroom_teacher_id
         WHERE c.id = $1 AND t.user_id = $2`,
        [classId, req.user.id]
      );
      if (!rows.length) return forbidden(res, 'Not your class');
    }

    await query(
      `UPDATE report_cards SET is_published = TRUE, published_at = NOW()
       WHERE class_id = $1 AND semester_id = $2`,
      [classId, semesterId]
    );
    return success(res, null, 'Results published');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/reports/analytics?semesterId=
 * Admin analytics dashboard data.
 */
exports.getAnalytics = async (req, res, next) => {
  try {
    const { semesterId } = req.query;
    if (!semesterId) return badRequest(res, 'semesterId required');

    const [totalStudents, passRate, subjectAvg, topStudents] = await Promise.all([
      query('SELECT COUNT(*) FROM student_enrollments WHERE semester_id = $1', [semesterId]),
      query(
        `SELECT
           COUNT(CASE WHEN status = 'PASS' THEN 1 END) AS passed,
           COUNT(CASE WHEN status = 'FAIL' THEN 1 END) AS failed,
           COUNT(*) AS total
         FROM report_cards WHERE semester_id = $1`,
        [semesterId]
      ),
      query(
        `SELECT sub.name, ROUND(AVG(m.score), 2) AS avg_score
         FROM marks m JOIN subjects sub ON sub.id = m.subject_id
         WHERE m.semester_id = $1
         GROUP BY sub.name ORDER BY avg_score DESC`,
        [semesterId]
      ),
      query(
        `SELECT u.full_name, s.student_id, rc.total_score, rc.rank
         FROM report_cards rc
         JOIN students s ON s.id = rc.student_id
         JOIN users u ON u.id = s.user_id
         WHERE rc.semester_id = $1
         ORDER BY rc.total_score DESC LIMIT 5`,
        [semesterId]
      ),
    ]);

    return success(res, {
      totalStudents: parseInt(totalStudents.rows[0].count, 10),
      passRate: passRate.rows[0],
      subjectAverages: subjectAvg.rows,
      topStudents: topStudents.rows,
    });
  } catch (err) {
    next(err);
  }
};
