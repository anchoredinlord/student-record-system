# 🔐 Login Credentials - Quick Reference

## 🌐 System URL
**Frontend:** `http://localhost:5173`

---

## 👨‍💼 Admin Account
```
Email:    admin@school.edu
Password: Password123!
Role:     System Administrator
Access:   Full system control
```

**What Admin Can Do:**
- View complete analytics dashboard
- Manage teachers, students, classes, subjects
- Generate and publish reports
- View all data and statistics

---

## 👨‍🏫 Teacher Accounts

### **Ujulu Bekele** (Homeroom Teacher)
```
Email:    ujulu@school.edu
Password: Password123!
Role:     Homeroom Teacher
Teaches:  Chemistry, Physics
Homeroom: Grade 9A
```

### **Abebe Girma** (Subject Teacher)
```
Email:    abebe@school.edu
Password: Password123!
Role:     Subject Teacher
Teaches:  Mathematics
```

### **Tigist Haile** (Subject Teacher)
```
Email:    tigist@school.edu
Password: Password123!
Role:     Subject Teacher
Teaches:  English
```

### **Dawit Lemma** (Subject Teacher)
```
Email:    dawit@school.edu
Password: Password123!
Role:     Subject Teacher
Teaches:  Biology
```

---

## 👨‍🎓 Student Accounts (New Students)

### **Hunde Tesfa** ⭐ TOP STUDENT
```
Email:      hunde@school.edu
Password:   Password123!
Student ID: ABC005/16
Class:      Grade 9A
Total:      433/500
Average:    86.6%
Rank:       1st 🏆
Status:     PASS
```
**Performance:** Excellent across all subjects!

---

### **Chala Bekele** ⭐ 2ND PLACE
```
Email:      chala@school.edu
Password:   Password123!
Student ID: ABC007/16
Class:      Grade 9A
Total:      414/500
Average:    82.8%
Rank:       2nd 🥈
Status:     PASS
```
**Performance:** Very strong, consistent high scores!

---

### **Yoni Kebede** ✅ PASS
```
Email:      yoni@school.edu
Password:   Password123!
Student ID: ABC006/16
Class:      Grade 9A
Total:      350/500
Average:    70.0%
Rank:       4th
Status:     PASS
```
**Performance:** Solid average performance!

---

### **Ermi Hailu** ✅ PASS
```
Email:      ermi@school.edu
Password:   Password123!
Student ID: ABC008/16
Class:      Grade 9A
Total:      335/500
Average:    67.0%
Rank:       5th
Status:     PASS
```
**Performance:** Good, passing all subjects!

---

### **Aba Negash** ❌ FAILED
```
Email:      aba@school.edu
Password:   Password123!
Student ID: ABC009/16
Class:      Grade 9A
Total:      213/500
Average:    42.6%
Rank:       9th (Last)
Status:     FAIL
```
**Performance:** Below passing threshold, needs improvement!

---

## 📊 Other Students (Already in System)

### **Stud One** - Rank 3rd
```
Email:      stud1@school.edu
Password:   Password123!
Student ID: ABC001/16
Total:      372/500
Status:     PASS
```

### **Stud Two** - Rank 6th
```
Email:      stud2@school.edu
Password:   Password123!
Student ID: ABC002/16
Total:      321/500
Status:     PASS
```

### **Stud Three** - Rank 7th
```
Email:      stud3@school.edu
Password:   Password123!
Student ID: ABC003/16
Total:      270/500
Status:     PASS
```

### **Stud Four** - Rank 8th
```
Email:      stud4@school.edu
Password:   Password123!
Student ID: ABC004/16
Total:      219/500
Status:     FAIL
```

---

## 🎯 Quick Testing Scenarios

### **Test Top Performance**
Login as: `hunde@school.edu`
- See rank 1 dashboard
- High scores across all subjects
- Perfect example of excellent student

### **Test Average Performance**
Login as: `yoni@school.edu`
- See middle-rank dashboard
- Passing but not exceptional
- Typical student performance

### **Test Failed Student**
Login as: `aba@school.edu`
- See failed status
- Low scores across subjects
- System handles failure cases

### **Test Teacher Functions**
Login as: `ujulu@school.edu`
- Enter marks
- Generate reports
- Publish results

### **Test Admin Functions**
Login as: `admin@school.edu`
- View analytics
- Manage all entities
- Complete system control

---

## 📈 Class Rankings (Grade 9A)

| Rank | Student | Total | Average | Status |
|------|---------|-------|---------|--------|
| 🥇 1 | Hunde Tesfa | 433 | 86.6% | PASS |
| 🥈 2 | Chala Bekele | 414 | 82.8% | PASS |
| 🥉 3 | Stud One | 372 | 74.4% | PASS |
| 4 | Yoni Kebede | 350 | 70.0% | PASS |
| 5 | Ermi Hailu | 335 | 67.0% | PASS |
| 6 | Stud Two | 321 | 64.2% | PASS |
| 7 | Stud Three | 270 | 54.0% | PASS |
| 8 | Stud Four | 219 | 43.8% | FAIL |
| 9 | Aba Negash | 213 | 42.6% | FAIL |

**Pass Rate:** 77.8% (7 out of 9 students)

---

## 🔄 Reset Database (If Needed)

```bash
cd student-record-system/backend
psql -U postgres -d student_record_db -f ../database/01_schema.sql
psql -U postgres -d student_record_db -f ../database/02_seed.sql
```

---

## 📚 Subject List

1. **Mathematics** (MATH)
2. **English** (ENG)
3. **Biology** (BIO)
4. **Chemistry** (CHEM)
5. **Physics** (PHY)
6. **History** (HIST)
7. **Geography** (GEO)
8. **Civics** (CIV)
9. **Economics** (ECON)
10. **Sociology** (SOC)

---

## 🎓 Academic Information

- **Academic Year:** 2025/2026
- **Current Semester:** Semester 1
- **Class:** Grade 9A
- **Homeroom Teacher:** Ujulu Bekele
- **Total Students:** 9
- **Pass Mark:** 50/100 per subject
- **Overall Pass:** Average ≥ 50%

---

## 💡 Pro Tips

1. **Start with Admin** to see the big picture
2. **Login as Hunde** to see top student experience
3. **Login as Aba** to see failed student handling
4. **Login as Teacher** to test marks entry
5. **Compare different student dashboards** to see variations

---

**All passwords are:** `Password123!`

**Happy Testing! 🚀**
