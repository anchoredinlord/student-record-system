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
 * Full class roster — dynamic subjects, works for any class/grade.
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

    // Step 1: Get the subjects that actually have marks for this class/semester
    // Order by subject id (insertion order) — more natural than alphabetical for reports
    const { rows: subjectList } = await query(
      `SELECT DISTINCT sub.id, sub.name, sub.code, sub.pass_mark
       FROM marks m
       JOIN subjects sub ON sub.id = m.subject_id
       WHERE m.class_id = $1 AND m.semester_id = $2
       ORDER BY sub.id`,
      [classId, semesterId]
    );

    // Step 2: Get per-student per-subject scores as rows (not pivoted)
    // Frontend will pivot dynamically using the subject list
    const { rows: markRows } = await query(
      `SELECT
         s.id          AS student_db_id,
         u.full_name   AS student_name,
         s.gender,
         s.student_id,
         sub.id        AS subject_id,
         sub.code      AS subject_code,
         sub.name      AS subject_name,
         sub.pass_mark,
         m.score,
         m.submitted,
         CASE WHEN m.score >= sub.pass_mark THEN 'PASS' ELSE 'FAIL' END AS subject_status
       FROM marks m
       JOIN students s   ON s.id = m.student_id
       JOIN users u      ON u.id = s.user_id
       JOIN subjects sub ON sub.id = m.subject_id
       WHERE m.class_id = $1 AND m.semester_id = $2
       ORDER BY u.full_name, sub.name`,
      [classId, semesterId]
    );

    // Step 3: Get report card summaries (total, avg, rank, status)
    const { rows: summaries } = await query(
      `SELECT
         rc.student_id,
         rc.total_score,
         rc.average_score,
         rc.rank,
         rc.status,
         rc.is_published,
         rc.published_at
       FROM report_cards rc
       WHERE rc.class_id = $1 AND rc.semester_id = $2`,
      [classId, semesterId]
    );

    // Step 4: Build student objects with subject scores as a map
    // Key summaryMap by the integer student DB id to avoid collision with student_id string
    const summaryMap = Object.fromEntries(summaries.map(r => [r.student_id, r]));
    const studentMap = {};

    for (const row of markRows) {
      if (!studentMap[row.student_db_id]) {
        const summary = summaryMap[row.student_db_id] || {};
        studentMap[row.student_db_id] = {
          // Spread summary first, then override with correct display fields
          ...summary,
          student_db_id: row.student_db_id,
          student_name:  row.student_name,
          gender:        row.gender,
          // student_id here is the STRING code e.g. "ABC010/26" — must come AFTER spread
          // because summary.student_id is the INTEGER FK (10) which would overwrite it
          student_id:    row.student_id,
          subjects:      {},
          subject_statuses: {},
        };
      }
      studentMap[row.student_db_id].subjects[row.subject_code]         = row.score;
      studentMap[row.student_db_id].subject_statuses[row.subject_code] = row.subject_status;
    }

    const students = Object.values(studentMap).sort(
      (a, b) => (a.rank ?? 9999) - (b.rank ?? 9999)
    );

    return success(res, { classInfo: classInfo[0], subjects: subjectList, students });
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
 * GET /api/reports/all-classes?semesterId=
 * Admin overview: summary row per class (total students, pass count, avg score, top student).
 */
exports.getAllClassReports = async (req, res, next) => {
  try {
    const { semesterId } = req.query;
    if (!semesterId) return badRequest(res, 'semesterId required');

    const { rows } = await query(
      `SELECT
         c.id                                                                  AS class_id,
         c.grade || c.section                                                  AS class_name,
         c.grade,
         c.section,
         ay.year_label,
         u.full_name                                                           AS homeroom_teacher,
         COUNT(DISTINCT se.student_id)                                         AS total_students,
         COUNT(DISTINCT rc.student_id)                                         AS reports_generated,
         COUNT(DISTINCT CASE WHEN rc.status = 'PASS' THEN rc.student_id END)  AS passed,
         COUNT(DISTINCT CASE WHEN rc.status = 'FAIL' THEN rc.student_id END)  AS failed,
         ROUND(AVG(DISTINCT rc.average_score), 2)                              AS class_average,
         MAX(rc.total_score)                                                   AS highest_total,
         BOOL_OR(rc.is_published)                                              AS is_published
       FROM classes c
       JOIN academic_years ay           ON ay.id = c.academic_year_id
       LEFT JOIN teachers t             ON t.id = c.homeroom_teacher_id
       LEFT JOIN users u                ON u.id = t.user_id
       LEFT JOIN student_enrollments se ON se.class_id = c.id AND se.semester_id = $1
       LEFT JOIN report_cards rc        ON rc.class_id = c.id AND rc.semester_id = $1
       GROUP BY c.id, c.grade, c.section, ay.year_label, u.full_name
       ORDER BY c.grade, c.section`,
      [semesterId]
    );

    return success(res, rows);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/reports/fix-marks-class
 * Admin utility: corrects marks that were saved with wrong class_id.
 * Finds marks for students enrolled in classId/semesterId but saved under a different class_id,
 * and updates them to the correct class_id.
 */
exports.fixMarksClass = async (req, res, next) => {
  try {
    const { classId, semesterId } = req.body;

    // Find all students enrolled in this class/semester
    // Then find their marks for this semester that have a DIFFERENT class_id
    // and update those marks to the correct class_id
    const { rows: fixed } = await query(
      `UPDATE marks m
       SET class_id = $1
       FROM student_enrollments se
       WHERE se.student_id = m.student_id
         AND se.class_id   = $1
         AND se.semester_id = $2
         AND m.semester_id  = $2
         AND m.class_id    != $1
       RETURNING m.id, m.student_id, m.subject_id, m.class_id`,
      [classId, semesterId]
    );

    return success(res, {
      fixed: fixed.length,
      marks: fixed,
    }, `Fixed ${fixed.length} mark(s) with incorrect class_id`);
  } catch (err) {
    next(err);
  }
};
exports.fixMarksClass = async (req, res, next) => {
  try {
    const { classId, semesterId } = req.body;
    const { rows: fixed } = await query(
      `UPDATE marks m
       SET class_id = $1
       FROM student_enrollments se
       WHERE se.student_id  = m.student_id
         AND se.class_id    = $1
         AND se.semester_id = $2
         AND m.semester_id  = $2
         AND m.class_id    != $1
       RETURNING m.id, m.student_id, m.subject_id`,
      [classId, semesterId]
    );
    return success(res, { fixed: fixed.length, marks: fixed },
      `Fixed ${fixed.length} mark(s) with incorrect class_id`);
  } catch (err) { next(err); }
};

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
        `SELECT sub.name, COALESCE(ROUND(AVG(m.score), 2), 0) AS avg_score
         FROM subjects sub
         LEFT JOIN marks m ON m.subject_id = sub.id AND m.semester_id = $1
         GROUP BY sub.id, sub.name
         ORDER BY avg_score DESC`,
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
