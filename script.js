// =====================================================
// نظام إدارة المدرسة الشامل
// =====================================================

// متغيرات عامة
let currentUser = null;
let currentRole = null;
let allStudents = [];
let allClasses = [];
let allSections = [];
let allParents = [];
let allAttendance = [];

// =====================================================
// دوال تسجيل الدخول
// =====================================================
async function login() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    if (!username || !password) {
        showError('الرجاء إدخال اسم المستخدم وكلمة المرور');
        return;
    }
    
    const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('username', username)
        .eq('password', password);
    
    if (error || !data || data.length === 0) {
        showError('اسم المستخدم أو كلمة المرور غير صحيحة');
        return;
    }
    
    currentUser = data[0];
    currentRole = currentUser.role;
    
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    window.location.href = 'dashboard.html';
}

// =====================================================
// تحميل لوحة التحكم
// =====================================================
async function loadDashboard() {
    const savedUser = localStorage.getItem('currentUser');
    if (!savedUser) {
        window.location.href = 'index.html';
        return;
    }
    
    currentUser = JSON.parse(savedUser);
    currentRole = currentUser.role;
    
    const userNameElement = document.getElementById('user-name-display');
    const schoolNameElement = document.getElementById('school-name-display');
    
    if (userNameElement) userNameElement.innerText = currentUser.full_name;
    if (schoolNameElement) schoolNameElement.innerText = 'مدرسة النور الأهلية';
    
    // إظهار أزرار المدير
    if (currentRole === 'مدير') {
        const adminBtns = document.querySelectorAll('.admin-only');
        adminBtns.forEach(btn => {
            if (btn.style) btn.style.display = 'flex';
            else if (btn.style) btn.style.display = 'block';
        });
    }
    
    await loadAllData();
}

async function loadAllData() {
    await loadClassesAndStats();
    await loadStudents();
    await loadSections();
    await loadParents();
    await loadAttendance();
}

// =====================================================
// تحميل الصفوف والإحصائيات
// =====================================================
async function loadClassesAndStats() {
    const { data: classes, error } = await supabase.from('classes').select('*');
    if (error) return;
    
    allClasses = classes || [];
    
    // تحميل الطلاب لكل صف
    const { data: students } = await supabase.from('students').select('*');
    
    // تحميل الشعب لكل صف
    const { data: sections } = await supabase.from('sections').select('*');
    
    const statsContainer = document.getElementById('stats-container');
    const classesGrid = document.getElementById('classes-grid');
    
    if (statsContainer) {
        statsContainer.innerHTML = `
            <div class="stat-card">
                <div class="stat-icon">📚</div>
                <div class="stat-number">${allClasses.length}</div>
                <div class="stat-label">الصفوف الدراسية</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">👥</div>
                <div class="stat-number">${sections ? sections.length : 0}</div>
                <div class="stat-label">الشعب</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">👨‍🎓</div>
                <div class="stat-number">${students ? students.length : 0}</div>
                <div class="stat-label">إجمالي الطلاب</div>
            </div>
        `;
    }
    
    if (classesGrid && allClasses.length > 0) {
        let html = '';
        for (const classItem of allClasses) {
            const classStudents = students ? students.filter(s => s.class_name === classItem.class_name) : [];
            const classSections = sections ? sections.filter(sec => sec.class_name === classItem.class_name) : [];
            
            html += `
                <div class="class-card">
                    <div class="class-name">📖 ${classItem.class_name}</div>
                    <div class="class-stats">
                        <span>👥 الطلاب: <strong>${classStudents.length}</strong></span>
                        <span>👥 الشعب: <strong>${classSections.length}</strong></span>
                    </div>
                    <div class="sections-list">
                        ${classSections.map(sec => `
                            <div class="section-item">
                                <span class="section-name">🏫 شعبة ${sec.section_name}</span>
                                <span class="section-count">${classStudents.filter(s => s.section_name === sec.section_name).length} طالب</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
        classesGrid.innerHTML = html;
    } else if (classesGrid) {
        classesGrid.innerHTML = '<div class="empty-message">لا يوجد صفوف حالياً</div>';
    }
}

// =====================================================
// تحميل الطلاب مع فلترة
// =====================================================
async function loadStudents(filterClass = '', filterSection = '', filterName = '') {
    let query = supabase.from('students').select('*');
    
    if (currentRole !== 'مدير') {
        query = query.eq('parent_name', currentUser.username);
    }
    
    const { data, error } = await query;
    if (error) return;
    
    allStudents = data || [];
    
    // تطبيق الفلاتر
    let filtered = [...allStudents];
    if (filterClass) filtered = filtered.filter(s => s.class_name === filterClass);
    if (filterSection) filtered = filtered.filter(s => s.section_name === filterSection);
    if (filterName) filtered = filtered.filter(s => s.student_name && s.student_name.includes(filterName));
    
    displayStudentsTable(filtered);
}

function displayStudentsTable(students) {
    const container = document.getElementById('students-table-body');
    if (!container) return;
    
    if (!students || students.length === 0) {
        container.innerHTML = '<tr><td colspan="10" class="empty-message">لا يوجد طلاب</td></tr>';
        return;
    }
    
    let html = '';
    for (const student of students) {
        html += `
            <tr>
                <td>${student.student_name || '-'}</td>
                <td>${student.father_name || '-'}</td>
                <td>${student.mother_name || '-'}</td>
                <td>${student.gender === 'ذكر' ? '👨 ذكر' : student.gender === 'أنثى' ? '👩 أنثى' : '-'}</td>
                <td>${student.birth_date || '-'}</td>
                <td>${student.class_name || '-'}</td>
                <td>${student.section_name || '-'}</td>
                <td>${student.phone || '-'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="edit-btn" onclick="editStudent('${student.id}')">تعديل</button>
                        <button class="delete-btn" onclick="deleteStudent('${student.id}')">حذف</button>
                        <button class="view-btn" onclick="viewStudentDetails('${student.id}')">تفاصيل</button>
                    </div>
                </td>
            </tr>
        `;
    }
    container.innerHTML = html;
}

// =====================================================
// تحميل الشعب
// =====================================================
async function loadSections() {
    const { data, error } = await supabase.from('sections').select('*');
    if (error) return;
    allSections = data || [];
    populateSectionFilters();
}

function populateSectionFilters() {
    const classFilter = document.getElementById('filter-class');
    const sectionFilter = document.getElementById('filter-section');
    
    if (classFilter && sectionFilter && allSections.length > 0) {
        const selectedClass = classFilter.value;
        const filteredSections = allSections.filter(s => s.class_name === selectedClass);
        
        sectionFilter.innerHTML = '<option value="">جميع الشعب</option>' +
            filteredSections.map(s => `<option value="${s.section_name}">شعبة ${s.section_name}</option>`).join('');
    }
}

// =====================================================
// تحميل أولياء الأمور
// =====================================================
async function loadParents() {
    const { data, error } = await supabase.from('users').select('*').eq('role', 'ولي_أمر');
    if (error) return;
    allParents = data || [];
}

// =====================================================
// إضافة طالب جديد (نموذج كامل)
// =====================================================
function showAddStudentForm() {
    const modalBody = document.getElementById('modal-body');
    const today = new Date();
    const year = today.getFullYear();
    
    modalBody.innerHTML = `
        <h3 style="margin-bottom:20px;">➕ إضافة طالب جديد</h3>
        <form id="add-student-form">
            <div class="form-grid">
                <div class="form-group">
                    <label>اسم الطالب *</label>
                    <input type="text" id="student-name" required>
                </div>
                <div class="form-group">
                    <label>اسم الأب</label>
                    <input type="text" id="father-name">
                </div>
                <div class="form-group">
                    <label>اسم الأم *</label>
                    <input type="text" id="mother-name" required>
                </div>
                <div class="form-group">
                    <label>الكنية</label>
                    <input type="text" id="family-name">
                </div>
                <div class="form-group">
                    <label>الجنس *</label>
                    <div class="gender-group">
                        <label><input type="radio" name="gender" value="ذكر" checked> ذكر</label>
                        <label><input type="radio" name="gender" value="أنثى"> أنثى</label>
                    </div>
                </div>
                <div class="form-group">
                    <label>تاريخ الميلاد</label>
                    <div class="date-group">
                        <input type="number" id="birth-day" placeholder="يوم" min="1" max="31">
                        <input type="number" id="birth-month" placeholder="شهر" min="1" max="12">
                        <input type="number" id="birth-year" placeholder="سنة" min="1950" max="${year}">
                    </div>
                </div>
                <div class="form-group">
                    <label>رقم بطاقة الهوية</label>
                    <input type="text" id="id-number">
                </div>
                <div class="form-group">
                    <label>مكان الولادة</label>
                    <input type="text" id="birth-place">
                </div>
                <div class="form-group">
                    <label>رقم التواصل</label>
                    <input type="tel" id="phone">
                </div>
                <div class="form-group">
                    <label>العنوان</label>
                    <textarea id="address" rows="2"></textarea>
                </div>
                <div class="form-group">
                    <label>الصف *</label>
                    <select id="class-name" required>
                        <option value="">اختر الصف</option>
                        ${allClasses.map(c => `<option value="${c.class_name}">${c.class_name}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>الشعبة *</label>
                    <select id="section-name" required>
                        <option value="">اختر الشعبة</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>ولي الأمر *</label>
                    <select id="parent-name" required>
                        <option value="">اختر ولي الأمر</option>
                    </select>
                </div>
                <div class="form-group full-width">
                    <label>ملاحظات</label>
                    <textarea id="notes" rows="2"></textarea>
                </div>
            </div>
            <button type="submit" class="submit-btn">إضافة الطالب</button>
        </form>
    `;
    
    // تحميل قائمة أولياء الأمور
    loadParentsIntoSelect();
    
    // تحديث قائمة الشعب عند تغيير الصف
    const classSelect = document.getElementById('class-name');
    if (classSelect) {
        classSelect.onchange = function() {
            const classVal = this.value;
            const sectionSelect = document.getElementById('section-name');
            const filtered = allSections.filter(s => s.class_name === classVal);
            if (sectionSelect) {
                sectionSelect.innerHTML = '<option value="">اختر الشعبة</option>' +
                    filtered.map(s => `<option value="${s.section_name}">شعبة ${s.section_name}</option>`).join('');
            }
        };
    }
    
    const form = document.getElementById('add-student-form');
    if (form) {
        form.onsubmit = async (e) => {
            e.preventDefault();
            
            const birthDay = document.getElementById('birth-day').value;
            const birthMonth = document.getElementById('birth-month').value;
            const birthYear = document.getElementById('birth-year').value;
            const birthDate = birthDay && birthMonth && birthYear ? `${birthYear}-${birthMonth}-${birthDay}` : null;
            
            const studentData = {
                student_name: document.getElementById('student-name').value,
                father_name: document.getElementById('father-name').value,
                mother_name: document.getElementById('mother-name').value,
                family_name: document.getElementById('family-name').value,
                gender: document.querySelector('input[name="gender"]:checked')?.value || 'ذكر',
                birth_date: birthDate,
                id_number: document.getElementById('id-number').value,
                birth_place: document.getElementById('birth-place').value,
                phone: document.getElementById('phone').value,
                address: document.getElementById('address').value,
                class_name: document.getElementById('class-name').value,
                section_name: document.getElementById('section-name').value,
                parent_name: document.getElementById('parent-name').value,
                notes: document.getElementById('notes').value
            };
            
            const { error } = await supabase.from('students').insert([studentData]);
            
            if (error) {
                alert('حدث خطأ: ' + error.message);
            } else {
                closeModal();
                await loadStudents();
                await loadClassesAndStats();
                alert('تم إضافة الطالب بنجاح');
            }
        };
    }
    
    document.getElementById('modal').style.display = 'flex';
}

// دالة تحميل قائمة أولياء الأمور في select
async function loadParentsIntoSelect() {
    const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'ولي_أمر');
    
    const selectElement = document.getElementById('parent-name');
    if (selectElement && data && !error) {
        selectElement.innerHTML = '<option value="">اختر ولي الأمر</option>';
        for (const parent of data) {
            const option = document.createElement('option');
            option.value = parent.username;
            option.textContent = parent.full_name;
            selectElement.appendChild(option);
        }
    }
}

// =====================================================
// تعديل وحذف الطالب
// =====================================================
async function editStudent(studentId) {
    const student = allStudents.find(s => s.id == studentId);
    if (!student) return;
    
    const birthDate = student.birth_date ? student.birth_date.split('-') : ['', '', ''];
    
    const modalBody = document.getElementById('modal-body');
    modalBody.innerHTML = `
        <h3 style="margin-bottom:20px;">✏️ تعديل بيانات الطالب</h3>
        <form id="edit-student-form">
            <div class="form-grid">
                <div class="form-group">
                    <label>اسم الطالب *</label>
                    <input type="text" id="student-name" value="${student.student_name || ''}" required>
                </div>
                <div class="form-group">
                    <label>اسم الأب</label>
                    <input type="text" id="father-name" value="${student.father_name || ''}">
                </div>
                <div class="form-group">
                    <label>اسم الأم *</label>
                    <input type="text" id="mother-name" value="${student.mother_name || ''}" required>
                </div>
                <div class="form-group">
                    <label>الكنية</label>
                    <input type="text" id="family-name" value="${student.family_name || ''}">
                </div>
                <div class="form-group">
                    <label>الجنس</label>
                    <div class="gender-group">
                        <label><input type="radio" name="gender" value="ذكر" ${student.gender === 'ذكر' ? 'checked' : ''}> ذكر</label>
                        <label><input type="radio" name="gender" value="أنثى" ${student.gender === 'أنثى' ? 'checked' : ''}> أنثى</label>
                    </div>
                </div>
                <div class="form-group">
                    <label>تاريخ الميلاد</label>
                    <div class="date-group">
                        <input type="number" id="birth-day" placeholder="يوم" value="${birthDate[2] || ''}">
                        <input type="number" id="birth-month" placeholder="شهر" value="${birthDate[1] || ''}">
                        <input type="number" id="birth-year" placeholder="سنة" value="${birthDate[0] || ''}">
                    </div>
                </div>
                <div class="form-group">
                    <label>رقم بطاقة الهوية</label>
                    <input type="text" id="id-number" value="${student.id_number || ''}">
                </div>
                <div class="form-group">
                    <label>مكان الولادة</label>
                    <input type="text" id="birth-place" value="${student.birth_place || ''}">
                </div>
                <div class="form-group">
                    <label>رقم التواصل</label>
                    <input type="tel" id="phone" value="${student.phone || ''}">
                </div>
                <div class="form-group">
                    <label>العنوان</label>
                    <textarea id="address" rows="2">${student.address || ''}</textarea>
                </div>
                <div class="form-group">
                    <label>الصف</label>
                    <select id="class-name">
                        ${allClasses.map(c => `<option value="${c.class_name}" ${c.class_name === student.class_name ? 'selected' : ''}>${c.class_name}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>الشعبة</label>
                    <select id="section-name">
                        ${allSections.filter(s => s.class_name === student.class_name).map(s => `<option value="${s.section_name}" ${s.section_name === student.section_name ? 'selected' : ''}>شعبة ${s.section_name}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>ملاحظات</label>
                    <textarea id="notes" rows="2">${student.notes || ''}</textarea>
                </div>
            </div>
            <button type="submit" class="submit-btn">حفظ التعديلات</button>
        </form>
    `;
    
    const form = document.getElementById('edit-student-form');
    if (form) {
        form.onsubmit = async (e) => {
            e.preventDefault();
            
            const birthDay = document.getElementById('birth-day').value;
            const birthMonth = document.getElementById('birth-month').value;
            const birthYear = document.getElementById('birth-year').value;
            const birthDate = birthDay && birthMonth && birthYear ? `${birthYear}-${birthMonth}-${birthDay}` : null;
            
            const updatedData = {
                student_name: document.getElementById('student-name').value,
                father_name: document.getElementById('father-name').value,
                mother_name: document.getElementById('mother-name').value,
                family_name: document.getElementById('family-name').value,
                gender: document.querySelector('input[name="gender"]:checked')?.value || 'ذكر',
                birth_date: birthDate,
                id_number: document.getElementById('id-number').value,
                birth_place: document.getElementById('birth-place').value,
                phone: document.getElementById('phone').value,
                address: document.getElementById('address').value,
                class_name: document.getElementById('class-name').value,
                section_name: document.getElementById('section-name').value,
                notes: document.getElementById('notes').value
            };
            
            const { error } = await supabase.from('students').update(updatedData).eq('id', studentId);
            
            if (error) {
                alert('حدث خطأ: ' + error.message);
            } else {
                closeModal();
                await loadStudents();
                await loadClassesAndStats();
                alert('تم تعديل الطالب بنجاح');
            }
        };
    }
    
    document.getElementById('modal').style.display = 'flex';
}

async function deleteStudent(studentId) {
    if (confirm('هل أنت متأكد من حذف هذا الطالب؟')) {
        const { error } = await supabase.from('students').delete().eq('id', studentId);
        if (error) {
            alert('حدث خطأ: ' + error.message);
        } else {
            await loadStudents();
            await loadClassesAndStats();
            alert('تم حذف الطالب بنجاح');
        }
    }
}

// =====================================================
// عرض تفاصيل الطالب
// =====================================================
async function viewStudentDetails(studentId) {
    const student = allStudents.find(s => s.id == studentId);
    if (!student) return;
    
    // جلب الحضور والغياب
    const { data: attendance } = await supabase.from('attendance').select('*').eq('student_id', studentId).order('date', { ascending: false });
    const { data: grades } = await supabase.from('grades').select('*').eq('student_id', studentId).order('date', { ascending: false });
    
    const modalBody = document.getElementById('modal-body');
    modalBody.innerHTML = `
        <h3 style="margin-bottom:20px;">📘 ${student.student_name}</h3>
        <div class="form-grid" style="margin-bottom:20px;">
            <div><strong>👨 اسم الأب:</strong> ${student.father_name || '-'}</div>
            <div><strong>👩 اسم الأم:</strong> ${student.mother_name || '-'}</div>
            <div><strong>👤 الجنس:</strong> ${student.gender === 'ذكر' ? 'ذكر' : student.gender === 'أنثى' ? 'أنثى' : '-'}</div>
            <div><strong>📅 تاريخ الميلاد:</strong> ${student.birth_date || '-'}</div>
            <div><strong>🆔 رقم الهوية:</strong> ${student.id_number || '-'}</div>
            <div><strong>📍 مكان الولادة:</strong> ${student.birth_place || '-'}</div>
            <div><strong>📞 رقم التواصل:</strong> ${student.phone || '-'}</div>
            <div><strong>🏠 العنوان:</strong> ${student.address || '-'}</div>
            <div><strong>📚 الصف:</strong> ${student.class_name || '-'}</div>
            <div><strong>🏫 الشعبة:</strong> ${student.section_name || '-'}</div>
            <div><strong>📝 ملاحظات:</strong> ${student.notes || '-'}</div>
        </div>
        
        <h4>📅 سجل الحضور والغياب</h4>
        <div id="attendance-details">
            ${attendance && attendance.length > 0 ? attendance.map(a => `
                <div class="record-card" style="margin-bottom:8px;">
                    <div class="record-header">
                        <span>${a.date}</span>
                        <span class="${a.status === 'حاضر' ? 'status-present' : a.status === 'غائب' ? 'status-absent' : 'status-late'}">${a.status}</span>
                    </div>
                    ${a.note ? '<div class="record-content">📝 ' + a.note + '</div>' : ''}
                </div>
            `).join('') : '<div class="empty-message">لا يوجد سجل حضور</div>'}
        </div>
        
        <h4 style="margin-top:20px;">⭐ سجل العلامات</h4>
        <div id="grades-details">
            ${grades && grades.length > 0 ? grades.map(g => `
                <div class="record-card" style="margin-bottom:8px;">
                    <div class="record-header">
                        <span>${g.subject}</span>
                        <span>${g.date}</span>
                    </div>
                    <div class="record-content">
                        <span class="grade">${g.grade}</span> / 100 - ${g.exam_type}
                    </div>
                </div>
            `).join('') : '<div class="empty-message">لا يوجد علامات</div>'}
        </div>
    `;
    
    document.getElementById('modal').style.display = 'flex';
}

// =====================================================
// دوال الحضور والغياب
// =====================================================
async function loadAttendanceForDisplay() {
    const selectedClass = document.getElementById('attendance-class')?.value;
    const selectedSection = document.getElementById('attendance-section')?.value;
    const selectedDate = document.getElementById('attendance-date')?.value || new Date().toISOString().slice(0,10);
    
    if (!selectedClass || !selectedSection) return;
    
    // جلب الطلاب حسب الصف والشعبة
    const { data: students } = await supabase
        .from('students')
        .select('*')
        .eq('class_name', selectedClass)
        .eq('section_name', selectedSection);
    
    const container = document.getElementById('attendance-students-container');
    if (!container) return;
    
    if (!students || students.length === 0) {
        container.innerHTML = '<div class="empty-message">لا يوجد طلاب في هذه الشعبة</div>';
        return;
    }
    
    // جلب سجلات الحضور لهذا التاريخ
    const { data: existingAttendance } = await supabase
        .from('attendance')
        .select('*')
        .eq('date', selectedDate);
    
    let html = '<div class="students-table-container"><table class="attendance-table"><thead><tr><th>#</th><th>اسم الطالب</th><th>الحالة</th><th>نوع الغياب</th><th>ملاحظات</th></tr></thead><tbody>';
    
    for (let i = 0; i < students.length; i++) {
        const existing = existingAttendance?.find(a => a.student_id == students[i].id);
        html += `
            <tr>
                <td>${i + 1}</td>
                <td>${students[i].student_name}</td>
                <td>
                    <div class="attendance-status">
                        <button type="button" class="status-btn status-present" onclick="setAttendanceStatus(${students[i].id}, '${students[i].student_name}', 'حاضر', '${selectedDate}')">✅ حاضر</button>
                        <button type="button" class="status-btn status-absent" onclick="setAttendanceStatus(${students[i].id}, '${students[i].student_name}', 'غائب', '${selectedDate}')">❌ غائب</button>
                        <button type="button" class="status-btn status-late" onclick="setAttendanceStatus(${students[i].id}, '${students[i].student_name}', 'متأخر', '${selectedDate}')">⏰ متأخر</button>
                    </div>
                </td>
                <td>
                    <select id="excuse-type-${students[i].id}" ${existing?.status !== 'غائب' ? 'disabled' : ''}>
                        <option value="غير مبرر" ${existing?.excuse_type === 'غير مبرر' ? 'selected' : ''}>غير مبرر</option>
                        <option value="مبرر" ${existing?.excuse_type === 'مبرر' ? 'selected' : ''}>مبرر</option>
                    </select>
                </td>
                <td>
                    <input type="text" id="attendance-note-${students[i].id}" placeholder="ملاحظات" value="${existing?.note || ''}" style="width:100%;">
                </td>
            </tr>
        `;
    }
    
    html += '</tbody></table></div>';
    container.innerHTML = html;
}

async function setAttendanceStatus(studentId, studentName, status, date) {
    const excuseSelect = document.getElementById(`excuse-type-${studentId}`);
    const noteInput = document.getElementById(`attendance-note-${studentId}`);
    const excuseType = excuseSelect ? excuseSelect.value : null;
    const note = noteInput ? noteInput.value : '';
    
    // التحقق من وجود سجل سابق
    const { data: existing } = await supabase
        .from('attendance')
        .select('*')
        .eq('student_id', studentId)
        .eq('date', date);
    
    if (existing && existing.length > 0) {
        // تحديث السجل الموجود
        const { error } = await supabase
            .from('attendance')
            .update({ status, excuse_type: status === 'غائب' ? excuseType : null, note })
            .eq('id', existing[0].id);
        
        if (error) alert('حدث خطأ: ' + error.message);
        else alert(`تم تسجيل ${status} للطالب ${studentName}`);
    } else {
        // إضافة سجل جديد
        const { error } = await supabase
            .from('attendance')
            .insert([{
                date,
                student_id: studentId,
                student_name: studentName,
                status,
                excuse_type: status === 'غائب' ? excuseType : null,
                note
            }]);
        
        if (error) alert('حدث خطأ: ' + error.message);
        else alert(`تم تسجيل ${status} للطالب ${studentName}`);
    }
}

// =====================================================
// دوال إدارة الصفوف والشعب
// =====================================================
function showAddClassForm() {
    const modalBody = document.getElementById('modal-body');
    modalBody.innerHTML = `
        <h3>📚 إضافة صف جديد</h3>
        <form id="add-class-form">
            <div class="form-group">
                <label>اسم الصف</label>
                <input type="text" id="class-name" placeholder="مثال: الرابع الابتدائي" required>
            </div>
            <button type="submit" class="submit-btn">إضافة الصف</button>
        </form>
    `;
    
    const form = document.getElementById('add-class-form');
    if (form) {
        form.onsubmit = async (e) => {
            e.preventDefault();
            const className = document.getElementById('class-name').value;
            const { error } = await supabase.from('classes').insert([{ class_name: className }]);
            if (error) {
                alert('حدث خطأ: ' + error.message);
            } else {
                closeModal();
                await loadClassesAndStats();
                await loadSections();
                alert('تم إضافة الصف بنجاح');
            }
        };
    }
    
    document.getElementById('modal').style.display = 'flex';
}

function showAddSectionForm() {
    const modalBody = document.getElementById('modal-body');
    modalBody.innerHTML = `
        <h3>👥 إضافة شعبة جديدة</h3>
        <form id="add-section-form">
            <div class="form-group">
                <label>اسم الشعبة</label>
                <input type="text" id="section-name" placeholder="مثال: أ" required>
            </div>
            <div class="form-group">
                <label>الصف</label>
                <select id="class-name" required>
                    <option value="">اختر الصف</option>
                    ${allClasses.map(c => `<option value="${c.class_name}">${c.class_name}</option>`).join('')}
                </select>
            </div>
            <button type="submit" class="submit-btn">إضافة الشعبة</button>
        </form>
    `;
    
    const form = document.getElementById('add-section-form');
    if (form) {
        form.onsubmit = async (e) => {
            e.preventDefault();
            const sectionData = {
                section_name: document.getElementById('section-name').value,
                class_name: document.getElementById('class-name').value
            };
            const { error } = await supabase.from('sections').insert([sectionData]);
            if (error) {
                alert('حدث خطأ: ' + error.message);
            } else {
                closeModal();
                await loadSections();
                await loadClassesAndStats();
                alert('تم إضافة الشعبة بنجاح');
            }
        };
    }
    
    document.getElementById('modal').style.display = 'flex';
}

// =====================================================
// دوال الواجبات والامتحانات
// =====================================================
function showAddHomeworkForm() {
    const today = new Date().toISOString().slice(0,10);
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    const modalBody = document.getElementById('modal-body');
    modalBody.innerHTML = `
        <h3>📝 إضافة واجب منزلي</h3>
        <form id="add-homework-form">
            <div class="form-grid">
                <div class="form-group">
                    <label>التاريخ</label>
                    <input type="date" id="homework-date" value="${today}" required>
                </div>
                <div class="form-group">
                    <label>الصف</label>
                    <select id="homework-class" required>
                        <option value="">اختر الصف</option>
                        ${allClasses.map(c => `<option value="${c.class_name}">${c.class_name}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>الشعبة</label>
                    <select id="homework-section" required>
                        <option value="">اختر الشعبة</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>المادة</label>
                    <input type="text" id="homework-subject" placeholder="مثال: رياضيات" required>
                </div>
                <div class="form-group full-width">
                    <label>الواجب</label>
                    <textarea id="homework-text" rows="3" placeholder="وصف الواجب..." required></textarea>
                </div>
                <div class="form-group">
                    <label>موعد التسليم</label>
                    <input type="date" id="homework-due" value="${nextWeek.toISOString().slice(0,10)}" required>
                </div>
            </div>
            <button type="submit" class="submit-btn">إضافة الواجب</button>
        </form>
    `;
    
    // تحديث قائمة الشعب عند تغيير الصف
    const classSelect = document.getElementById('homework-class');
    if (classSelect) {
        classSelect.onchange = function() {
            const classVal = this.value;
            const sectionSelect = document.getElementById('homework-section');
            const filtered = allSections.filter(s => s.class_name === classVal);
            if (sectionSelect) {
                sectionSelect.innerHTML = '<option value="">اختر الشعبة</option>' +
                    filtered.map(s => `<option value="${s.section_name}">شعبة ${s.section_name}</option>`).join('');
            }
        };
    }
    
    const form = document.getElementById('add-homework-form');
    if (form) {
        form.onsubmit = async (e) => {
            e.preventDefault();
            const homeworkData = {
                date: document.getElementById('homework-date').value,
                class_name: document.getElementById('homework-class').value,
                section_name: document.getElementById('homework-section').value,
                subject: document.getElementById('homework-subject').value,
                homework_text: document.getElementById('homework-text').value,
                due_date: document.getElementById('homework-due').value,
                created_by: currentUser.username
            };
            
            const { error } = await supabase.from('homework').insert([homeworkData]);
            if (error) {
                alert('حدث خطأ: ' + error.message);
            } else {
                closeModal();
                alert('تم إضافة الواجب بنجاح');
            }
        };
    }
    
    document.getElementById('modal').style.display = 'flex';
}

function showAddExamForm() {
    const today = new Date().toISOString().slice(0,10);
    
    const modalBody = document.getElementById('modal-body');
    modalBody.innerHTML = `
        <h3>📝 إضافة امتحان</h3>
        <form id="add-exam-form">
            <div class="form-grid">
                <div class="form-group">
                    <label>التاريخ</label>
                    <input type="date" id="exam-date" value="${today}" required>
                </div>
                <div class="form-group">
                    <label>الصف</label>
                    <select id="exam-class" required>
                        <option value="">اختر الصف</option>
                        ${allClasses.map(c => `<option value="${c.class_name}">${c.class_name}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>الشعبة</label>
                    <select id="exam-section" required>
                        <option value="">اختر الشعبة</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>المادة</label>
                    <input type="text" id="exam-subject" placeholder="مثال: علوم" required>
                </div>
                <div class="form-group">
                    <label>نوع الامتحان</label>
                    <select id="exam-type" required>
                        <option value="امتحان قصير">امتحان قصير</option>
                        <option value="امتحان شهري">امتحان شهري</option>
                        <option value="امتحان نهائي">امتحان نهائي</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>الدرجة النهائية</label>
                    <input type="number" id="exam-max-grade" value="100" min="1" max="100" required>
                </div>
                <div class="form-group full-width">
                    <label>ملاحظات</label>
                    <textarea id="exam-notes" rows="2"></textarea>
                </div>
            </div>
            <button type="submit" class="submit-btn">إضافة الامتحان</button>
        </form>
    `;
    
    const classSelect = document.getElementById('exam-class');
    if (classSelect) {
        classSelect.onchange = function() {
            const classVal = this.value;
            const sectionSelect = document.getElementById('exam-section');
            const filtered = allSections.filter(s => s.class_name === classVal);
            if (sectionSelect) {
                sectionSelect.innerHTML = '<option value="">اختر الشعبة</option>' +
                    filtered.map(s => `<option value="${s.section_name}">شعبة ${s.section_name}</option>`).join('');
            }
        };
    }
    
    const form = document.getElementById('add-exam-form');
    if (form) {
        form.onsubmit = async (e) => {
            e.preventDefault();
            const examData = {
                date: document.getElementById('exam-date').value,
                class_name: document.getElementById('exam-class').value,
                section_name: document.getElementById('exam-section').value,
                subject: document.getElementById('exam-subject').value,
                exam_type: document.getElementById('exam-type').value,
                max_grade: document.getElementById('exam-max-grade').value,
                notes: document.getElementById('exam-notes').value,
                created_by: currentUser.username
            };
            
            const { error } = await supabase.from('exams').insert([examData]);
            if (error) {
                alert('حدث خطأ: ' + error.message);
            } else {
                closeModal();
                alert('تم إضافة الامتحان بنجاح');
            }
        };
    }
    
    document.getElementById('modal').style.display = 'flex';
}

function showAddGradeForm() {
    const today = new Date().toISOString().slice(0,10);
    
    const modalBody = document.getElementById('modal-body');
    modalBody.innerHTML = `
        <h3>⭐ إضافة علامة لطالب</h3>
        <form id="add-grade-form">
            <div class="form-grid">
                <div class="form-group">
                    <label>الطالب</label>
                    <select id="grade-student" required>
                        <option value="">اختر الطالب</option>
                        ${allStudents.map(s => `<option value="${s.id}|${s.student_name}">${s.student_name} - ${s.class_name} / ${s.section_name}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>المادة</label>
                    <input type="text" id="grade-subject" placeholder="مثال: رياضيات" required>
                </div>
                <div class="form-group">
                    <label>نوع التقييم</label>
                    <select id="grade-type" required>
                        <option value="واجب">واجب منزلي</option>
                        <option value="امتحان قصير">امتحان قصير</option>
                        <option value="امتحان شهري">امتحان شهري</option>
                        <option value="امتحان نهائي">امتحان نهائي</option>
                        <option value="نشاط">نشاط صفي</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>الدرجة</label>
                    <input type="number" id="grade-value" min="0" max="100" required>
                </div>
                <div class="form-group">
                    <label>التاريخ</label>
                    <input type="date" id="grade-date" value="${today}" required>
                </div>
            </div>
            <button type="submit" class="submit-btn">إضافة العلامة</button>
        </form>
    `;
    
    const form = document.getElementById('add-grade-form');
    if (form) {
        form.onsubmit = async (e) => {
            e.preventDefault();
            const studentValue = document.getElementById('grade-student').value.split('|');
            const gradeData = {
                student_id: parseInt(studentValue[0]),
                student_name: studentValue[1],
                subject: document.getElementById('grade-subject').value,
                exam_type: document.getElementById('grade-type').value,
                grade: parseInt(document.getElementById('grade-value').value),
                date: document.getElementById('grade-date').value,
                created_by: currentUser.username
            };
            
            const { error } = await supabase.from('grades').insert([gradeData]);
            if (error) {
                alert('حدث خطأ: ' + error.message);
            } else {
                closeModal();
                alert('تم إضافة العلامة بنجاح');
            }
        };
    }
    
    document.getElementById('modal').style.display = 'flex';
}

// =====================================================
// دوال ولي الأمر (عرض البيانات فقط)
// =====================================================
async function loadParentView() {
    if (currentRole !== 'ولي_أمر') return;
    
    const container = document.getElementById('parent-children-container');
    if (!container) return;
    
    // جلب أبناء ولي الأمر
    const { data: children } = await supabase
        .from('students')
        .select('*')
        .eq('parent_name', currentUser.username);
    
    if (!children || children.length === 0) {
        container.innerHTML = '<div class="empty-message">لا يوجد أبناء مسجلين باسمك</div>';
        return;
    }
    
    let html = '';
    for (const child of children) {
        // جلب الحضور
        const { data: attendance } = await supabase
            .from('attendance')
            .select('*')
            .eq('student_id', child.id)
            .order('date', { ascending: false })
            .limit(10);
        
        // جلب العلامات
        const { data: grades } = await supabase
            .from('grades')
            .select('*')
            .eq('student_id', child.id)
            .order('date', { ascending: false })
            .limit(10);
        
        // جلب الواجبات حسب الصف والشعبة
        const { data: homework } = await supabase
            .from('homework')
            .select('*')
            .eq('class_name', child.class_name)
            .eq('section_name', child.section_name)
            .order('date', { ascending: false });
        
        html += `
            <div class="student-card" style="margin-bottom:20px;">
                <div class="student-name">👨‍🎓 ${child.student_name}</div>
                <div class="student-details">
                    <span>📚 ${child.class_name}</span>
                    <span>🏫 شعبة ${child.section_name}</span>
                </div>
                
                <h4 style="margin:15px 0 10px 0;">📅 سجل الحضور</h4>
                ${attendance && attendance.length > 0 ? attendance.map(a => `
                    <div class="record-card" style="margin-bottom:8px;">
                        <div class="record-header">
                            <span>${a.date}</span>
                            <span class="${a.status === 'حاضر' ? 'status-present' : 'status-absent'}">${a.status}</span>
                        </div>
                        ${a.note ? '<div class="record-content">' + a.note + '</div>' : ''}
                    </div>
                `).join('') : '<div class="empty-message">لا يوجد سجل حضور</div>'}
                
                <h4 style="margin:15px 0 10px 0;">⭐ العلامات</h4>
                ${grades && grades.length > 0 ? grades.map(g => `
                    <div class="record-card" style="margin-bottom:8px;">
                        <div class="record-header">
                            <span>${g.subject}</span>
                            <span>${g.date}</span>
                        </div>
                        <div class="record-content">
                            <span class="grade">${g.grade}</span> / 100 - ${g.exam_type}
                        </div>
                    </div>
                `).join('') : '<div class="empty-message">لا يوجد علامات</div>'}
                
                <h4 style="margin:15px 0 10px 0;">📝 الواجبات المنزلية</h4>
                ${homework && homework.length > 0 ? homework.map(h => `
                    <div class="record-card" style="margin-bottom:8px;">
                        <div class="record-header">
                            <span>${h.subject}</span>
                            <span>📅 ${h.date}</span>
                        </div>
                        <div class="record-content">
                            ${h.homework_text}<br>
                            <span style="color:#f39c12;">⏰ تسليم: ${h.due_date}</span>
                        </div>
                    </div>
                `).join('') : '<div class="empty-message">لا يوجد واجبات</div>'}
            </div>
        `;
    }
    container.innerHTML = html;
}

// =====================================================
// تحميل الحضور
// =====================================================
async function loadAttendance() {
    const { data, error } = await supabase.from('attendance').select('*');
    if (!error) allAttendance = data || [];
}

// =====================================================
// تحميل قوائم الواجبات والامتحانات
// =====================================================
async function loadHomeworkList() {
    const container = document.getElementById('homework-list');
    if (!container) return;
    
    let query = supabase.from('homework').select('*').order('date', { ascending: false });
    if (currentRole === 'ولي_أمر') {
        const { data: children } = await supabase.from('students').select('class_name, section_name').eq('parent_name', currentUser.username);
        if (children && children.length > 0) {
            const orConditions = children.map(c => `and(class_name.eq.${c.class_name},section_name.eq.${c.section_name})`).join(',');
            if (orConditions) query = query.or(orConditions);
        }
    }
    
    const { data, error } = await query;
    if (error || !data || data.length === 0) {
        container.innerHTML = '<div class="empty-message">لا يوجد واجبات</div>';
        return;
    }
    
    let html = '';
    for (const h of data) {
        html += `
            <div class="record-card">
                <div class="record-header">
                    <span>📚 ${h.subject}</span>
                    <span>📅 ${h.date}</span>
                </div>
                <div class="record-content">
                    <strong>الصف ${h.class_name} - شعبة ${h.section_name}</strong><br>
                    ${h.homework_text}<br>
                    <span style="color:#f39c12;">⏰ تسليم: ${h.due_date}</span>
                </div>
            </div>
        `;
    }
    container.innerHTML = html;
}

async function loadExamsList() {
    const container = document.getElementById('exams-list');
    if (!container) return;
    
    let query = supabase.from('exams').select('*').order('date', { ascending: false });
    if (currentRole === 'ولي_أمر') {
        const { data: children } = await supabase.from('students').select('class_name, section_name').eq('parent_name', currentUser.username);
        if (children && children.length > 0) {
            const orConditions = children.map(c => `and(class_name.eq.${c.class_name},section_name.eq.${c.section_name})`).join(',');
            if (orConditions) query = query.or(orConditions);
        }
    }
    
    const { data, error } = await query;
    if (error || !data || data.length === 0) {
        container.innerHTML = '<div class="empty-message">لا يوجد امتحانات</div>';
        return;
    }
    
    let html = '';
    for (const e of data) {
        html += `
            <div class="record-card">
                <div class="record-header">
                    <span>📝 ${e.subject}</span>
                    <span>📅 ${e.date}</span>
                </div>
                <div class="record-content">
                    <strong>${e.exam_type}</strong><br>
                    <strong>الصف ${e.class_name} - شعبة ${e.section_name}</strong><br>
                    الدرجة النهائية: ${e.max_grade}<br>
                    ${e.notes ? '📌 ' + e.notes : ''}
                </div>
            </div>
        `;
    }
    container.innerHTML = html;
}

async function loadGradesList() {
    const container = document.getElementById('grades-list');
    if (!container) return;
    
    let query = supabase.from('grades').select('*').order('date', { ascending: false });
    if (currentRole === 'ولي_أمر') {
        const { data: children } = await supabase.from('students').select('id').eq('parent_name', currentUser.username);
        if (children && children.length > 0) {
            const studentIds = children.map(c => c.id);
            query = query.in('student_id', studentIds);
        }
    }
    
    const { data, error } = await query;
    if (error || !data || data.length === 0) {
        container.innerHTML = '<div class="empty-message">لا يوجد علامات</div>';
        return;
    }
    
    let html = '';
    for (const g of data) {
        html += `
            <div class="record-card">
                <div class="record-header">
                    <span>${g.subject}</span>
                    <span>${g.date}</span>
                </div>
                <div class="record-content">
                    <strong>${g.student_name}</strong><br>
                    <span class="grade">${g.grade}</span> / 100 - ${g.exam_type}
                </div>
            </div>
        `;
    }
    container.innerHTML = html;
}

// =====================================================
// دوال الفلاتر والعرض
// =====================================================
function showTab(tabName) {
    const panes = document.querySelectorAll('.tab-pane');
    panes.forEach(pane => pane.classList.remove('active'));
    
    const btns = document.querySelectorAll('.tab-btn');
    btns.forEach(btn => btn.classList.remove('active'));
    
    const activeTab = document.getElementById(tabName + '-tab');
    if (activeTab) activeTab.classList.add('active');
    
    const activeBtn = Array.from(btns).find(btn => btn.innerText.includes(getTabTitle(tabName)));
    if (activeBtn) activeBtn.classList.add('active');
    
    // تحميل البيانات حسب التبويب
    if (tabName === 'students') {
        loadStudents();
        populateClassFilter();
    } else if (tabName === 'attendance') {
        populateAttendanceFilters();
        loadAttendanceForDisplay();
    } else if (tabName === 'grades') {
        loadGradesList();
    } else if (tabName === 'homework') {
        loadHomeworkList();
    } else if (tabName === 'exams') {
        loadExamsList();
    } else if (tabName === 'parent-view' && currentRole === 'ولي_أمر') {
        loadParentView();
    }
}

function getTabTitle(tabName) {
    const titles = {
        'students': 'الطلاب',
        'attendance': 'الحضور',
        'grades': 'العلامات',
        'homework': 'الواجبات',
        'exams': 'الامتحانات',
        'classes': 'الصفوف',
        'parent-view': 'أبنائي'
    };
    return titles[tabName] || '';
}

function populateClassFilter() {
    const classFilter = document.getElementById('filter-class');
    if (classFilter && allClasses.length > 0) {
        classFilter.innerHTML = '<option value="">جميع الصفوف</option>' +
            allClasses.map(c => `<option value="${c.class_name}">${c.class_name}</option>`).join('');
    }
}

function populateAttendanceFilters() {
    const classSelect = document.getElementById('attendance-class');
    const sectionSelect = document.getElementById('attendance-section');
    const dateInput = document.getElementById('attendance-date');
    
    if (classSelect && allClasses.length > 0) {
        classSelect.innerHTML = '<option value="">اختر الصف</option>' +
            allClasses.map(c => `<option value="${c.class_name}">${c.class_name}</option>`).join('');
    }
    
    if (sectionSelect) {
        sectionSelect.innerHTML = '<option value="">اختر الشعبة</option>';
    }
    
    if (dateInput && !dateInput.value) {
        dateInput.value = new Date().toISOString().slice(0,10);
    }
    
    // تحديث الشعب عند اختيار الصف
    if (classSelect) {
        classSelect.onchange = function() {
            const classVal = this.value;
            const filtered = allSections.filter(s => s.class_name === classVal);
            if (sectionSelect) {
                sectionSelect.innerHTML = '<option value="">اختر الشعبة</option>' +
                    filtered.map(s => `<option value="${s.section_name}">شعبة ${s.section_name}</option>`).join('');
            }
        };
    }
}

function applyFilters() {
    const className = document.getElementById('filter-class')?.value || '';
    const sectionName = document.getElementById('filter-section')?.value || '';
    const studentName = document.getElementById('filter-name')?.value || '';
    loadStudents(className, sectionName, studentName);
}

function onClassChange() {
    populateSectionFilters();
    applyFilters();
}

// =====================================================
// دوال عامة
// =====================================================
function showError(message) {
    const errorDiv = document.getElementById('error-message');
    if (errorDiv) {
        errorDiv.innerHTML = message;
        setTimeout(() => errorDiv.innerHTML = '', 3000);
    } else {
        alert(message);
    }
}

function closeModal() {
    const modal = document.getElementById('modal');
    if (modal) modal.style.display = 'none';
}

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

// تشغيل عند تحميل الصفحة
if (document.getElementById('user-name-display')) {
    loadDashboard();
}