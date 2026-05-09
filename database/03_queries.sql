-- ============================================================
-- ADVANCED ANALYTICAL QUERIES
-- Student Academic Record Management System
-- ============================================================

-- ============================================================
-- 1. CLASS REPORT CARD — Total, Average, Rank, Pass/Fail
--    Matches the sample roster from the project guideline
-- ============================================================
SELECT
    u.full_name                          AS student_name,
    s.gender,
    s.student_id,
    -- Pivot subject scores
    MAX(CASE WHEN sub.code = 'MATH' THEN m.score END) AS maths,
    MAX(CASE WHEN sub.code = 'ENG'  THEN m.score END) AS english,
    MAX(CASE WHEN sub.code = 'BIO'  THEN m.score END) AS biology,
    MAX(CASE WHEN sub.code = 'CHEM' THEN m.score END) AS chemistry,
    MAX(CASE WHEN sub.code = 'PHY'  THEN m.score END) AS physics,
    SUM(m.score)                         AS total,
    ROUND(AVG(m.score), 1)               AS average,
    DENSE_RANK() OVER (
        PARTITION BY m.class_id, m.semester_id
        ORDER BY SUM(m.score) DESC
    )                                    AS rank,
    CASE
        WHEN AVG(m.score) >= 50 THEN 'PASS'
        ELSE 'FAIL'
    END                                  AS status
FROM marks m
JOIN students s   ON s.id = m.student_id
JOIN users u      ON u.id = s.user_id
JOIN subjects sub ON sub.id = m.subject_id
WHERE m.class_id = 1 AND m.semester_id = 1
GROUP BY s.id, u.full_name, s.gender, s.student_id, m.class_id, m.semester_id
ORDER BY total DESC;

-- ============================================================
-- 2. GENERATE / REFRESH REPORT CARDS (upsert)
-- ============================================================
INSERT INTO report_cards (student_id, semester_id, class_id, total_score, average_score, rank, status)
SELECT
    m.student_id,
    m.semester_id,
    m.class_id,
    SUM(m.score)                                                AS total_score,
    ROUND(AVG(m.score), 2)                                      AS average_score,
    DENSE_RANK() OVER (
        PARTITION BY m.class_id, m.semester_id
        ORDER BY SUM(m.score) DESC
    )                                                           AS rank,
    CASE WHEN AVG(m.score) >= 50 THEN 'PASS' ELSE 'FAIL' END   AS status
FROM marks m
WHERE m.semester_id = 1
GROUP BY m.student_id, m.semester_id, m.class_id
ON CONFLICT (student_id, semester_id)
DO UPDATE SET
    total_score   = EXCLUDED.total_score,
    average_score = EXCLUDED.average_score,
    rank          = EXCLUDED.rank,
    status        = EXCLUDED.status,
    generated_at  = NOW();

-- ============================================================
-- 3. TOP 10 STUDENTS (across all classes, one semester)
-- ============================================================
SELECT
    u.full_name,
    s.student_id,
    c.grade || c.section AS class,
    rc.total_score,
    rc.average_score,
    rc.rank,
    rc.status
FROM report_cards rc
JOIN students s ON s.id = rc.student_id
JOIN users u    ON u.id = s.user_id
JOIN classes c  ON c.id = rc.class_id
WHERE rc.semester_id = 1
ORDER BY rc.total_score DESC
LIMIT 10;

-- ============================================================
-- 4. LOWEST PERFORMERS (below pass average)
-- ============================================================
SELECT
    u.full_name,
    s.student_id,
    rc.total_score,
    rc.average_score,
    rc.status
FROM report_cards rc
JOIN students s ON s.id = rc.student_id
JOIN users u    ON u.id = s.user_id
WHERE rc.semester_id = 1 AND rc.status = 'FAIL'
ORDER BY rc.total_score ASC;

-- ============================================================
-- 5. SUBJECT PERFORMANCE ANALYSIS (class average per subject)
-- ============================================================
SELECT
    sub.name                    AS subject,
    c.grade || c.section        AS class,
    ROUND(AVG(m.score), 2)      AS class_average,
    MAX(m.score)                AS highest,
    MIN(m.score)                AS lowest,
    COUNT(CASE WHEN m.score >= sub.pass_mark THEN 1 END) AS passed,
    COUNT(*)                    AS total_students
FROM marks m
JOIN subjects sub ON sub.id = m.subject_id
JOIN classes c    ON c.id = m.class_id
WHERE m.semester_id = 1
GROUP BY sub.name, c.grade, c.section
ORDER BY sub.name;

-- ============================================================
-- 6. CLASS AVERAGE SUMMARY
-- ============================================================
SELECT
    c.grade || c.section        AS class,
    COUNT(DISTINCT m.student_id) AS students,
    ROUND(AVG(m.score), 2)      AS overall_average,
    COUNT(CASE WHEN rc.status = 'PASS' THEN 1 END) AS passed,
    COUNT(CASE WHEN rc.status = 'FAIL' THEN 1 END) AS failed
FROM marks m
JOIN classes c      ON c.id = m.class_id
JOIN report_cards rc ON rc.student_id = m.student_id AND rc.semester_id = m.semester_id
WHERE m.semester_id = 1
GROUP BY c.grade, c.section;

-- ============================================================
-- 7. TEACHER WORKLOAD REPORT
-- ============================================================
SELECT
    u.full_name                 AS teacher,
    d.name                      AS department,
    COUNT(DISTINCT ts.subject_id) AS subjects_taught,
    COUNT(DISTINCT ts.class_id)   AS classes_assigned,
    COUNT(m.id)                   AS marks_entered
FROM teachers t
JOIN users u           ON u.id = t.user_id
LEFT JOIN departments d ON d.id = t.department_id
LEFT JOIN teacher_subjects ts ON ts.teacher_id = t.id AND ts.semester_id = 1
LEFT JOIN marks m      ON m.entered_by = t.id AND m.semester_id = 1
GROUP BY u.full_name, d.name
ORDER BY subjects_taught DESC;

-- ============================================================
-- 8. SINGLE STUDENT RESULT (for student portal)
-- ============================================================
SELECT
    u.full_name,
    s.student_id,
    s.gender,
    c.grade || c.section        AS class,
    ay.year_label               AS academic_year,
    sem.semester_number         AS semester,
    sub.name                    AS subject,
    m.score,
    sub.pass_mark,
    CASE WHEN m.score >= sub.pass_mark THEN 'PASS' ELSE 'FAIL' END AS subject_status
FROM marks m
JOIN students s    ON s.id = m.student_id
JOIN users u       ON u.id = s.user_id
JOIN subjects sub  ON sub.id = m.subject_id
JOIN classes c     ON c.id = m.class_id
JOIN semesters sem ON sem.id = m.semester_id
JOIN academic_years ay ON ay.id = sem.academic_year_id
WHERE m.student_id = 1 AND m.semester_id = 1
ORDER BY sub.name;

-- ============================================================
-- 9. PUBLISH RESULTS FOR A CLASS
-- ============================================================
UPDATE report_cards
SET is_published = TRUE, published_at = NOW()
WHERE class_id = 1 AND semester_id = 1;

-- ============================================================
-- 10. LEADERBOARD VIEW (reusable)
-- ============================================================
CREATE OR REPLACE VIEW v_class_leaderboard AS
SELECT
    rc.class_id,
    rc.semester_id,
    u.full_name,
    s.student_id,
    s.gender,
    rc.total_score,
    rc.average_score,
    rc.rank,
    rc.status,
    rc.is_published
FROM report_cards rc
JOIN students s ON s.id = rc.student_id
JOIN users u    ON u.id = s.user_id;

-- ============================================================
-- 11. STORED PROCEDURE — Auto-generate report cards for a class
-- ============================================================
CREATE OR REPLACE PROCEDURE generate_report_cards(p_class_id INT, p_semester_id INT)
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO report_cards (student_id, semester_id, class_id, total_score, average_score, rank, status)
    SELECT
        m.student_id,
        m.semester_id,
        m.class_id,
        SUM(m.score),
        ROUND(AVG(m.score), 2),
        DENSE_RANK() OVER (ORDER BY SUM(m.score) DESC),
        CASE WHEN AVG(m.score) >= 50 THEN 'PASS' ELSE 'FAIL' END
    FROM marks m
    WHERE m.class_id = p_class_id AND m.semester_id = p_semester_id
    GROUP BY m.student_id, m.semester_id, m.class_id
    ON CONFLICT (student_id, semester_id)
    DO UPDATE SET
        total_score   = EXCLUDED.total_score,
        average_score = EXCLUDED.average_score,
        rank          = EXCLUDED.rank,
        status        = EXCLUDED.status,
        generated_at  = NOW();

    RAISE NOTICE 'Report cards generated for class % semester %', p_class_id, p_semester_id;
END;
$$;

-- Usage: CALL generate_report_cards(1, 1);
