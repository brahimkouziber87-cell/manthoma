/**
 * ============================================================================
 * وحدة مسح وتفريغ الملاحظات والجذاذات التربوية المكتوبة بخط اليد عبر الكاميرا و Gemini AI
 * Camera & Handwritten Pedagogical Notes / Lesson Plans Scanner (Gemini Vision AI)
 * ============================================================================
 */
(function () {
    'use strict';

    var _cameraStream = null;
    var _cameraFacingMode = 'environment';
    var _capturedImageBase64 = '';
    var _capturedMimeType = 'image/jpeg';
    var _lastTranscriptionResult = null;
    var _activeScannerTargetMode = 'auto';

    function getActiveClassNameForScanner() {
        var lessonLogView = document.getElementById('lessonLogView');
        var notesView = document.getElementById('notesView');
        if (lessonLogView && lessonLogView.style.display !== 'none') {
            var llSel = document.getElementById('lessonLogClassSelect');
            if (llSel && llSel.value) return llSel.value;
        }
        if (notesView && notesView.style.display !== 'none') {
            var nSel = document.getElementById('notesClassSelect');
            if (nSel && nSel.value) return nSel.value;
        }
        var nSelFallback = document.getElementById('notesClassSelect') || document.getElementById('lessonLogClassSelect') || document.getElementById('classSelect');
        if (nSelFallback && nSelFallback.value) return nSelFallback.value;
        if (window.db && window.db.classes) {
            var keys = Object.keys(window.db.classes);
            if (keys.length > 0) return keys[0];
        }
        return '';
    }

    function extractStudentsArrayFromClass(rawClass) {
        if (!rawClass) return [];
        if (Array.isArray(rawClass)) return rawClass;
        if (Array.isArray(rawClass.students)) return rawClass.students;
        return [];
    }

    function getClassStudentsNamesList(className) {
        if (!className || !window.db || !window.db.classes) {
            return [];
        }
        var students = extractStudentsArrayFromClass(window.db.classes[className]);
        return students
            .map(function (s) { return s && s.name ? String(s.name).trim() : ''; })
            .filter(Boolean);
    }

    function ensureCameraScannerModalExists() {
        var existing = document.getElementById('handwrittenCameraScannerModal');
        if (existing) return existing;

        var modal = document.createElement('div');
        modal.id = 'handwrittenCameraScannerModal';
        modal.style.cssText = 'display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.78); z-index: 100050; backdrop-filter: blur(5px); align-items: center; justify-content: center; padding: 14px; direction: rtl; font-family: "Cairo", sans-serif;';

        modal.innerHTML = [
            '<div style="background: #ffffff; width: 100%; max-width: 1040px; max-height: 92vh; border-radius: 18px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35); display: flex; flex-direction: column; overflow: hidden; border: 1.5px solid #cbd5e1;">',
            '  <!-- Header -->',
            '  <div style="padding: 15px 20px; background: linear-gradient(135deg, #0f172a 0%, #0f766e 52%, #1e3a8a 100%); color: #ffffff; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">',
            '    <div style="display: flex; align-items: center; gap: 10px;">',
            '      <span style="display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 10px; background: rgba(255,255,255,0.16); border: 1px solid rgba(255,255,255,0.28); font-size: 1.2rem;">📥</span>',
            '      <div>',
            '        <h3 style="margin: 0; font-size: 1.06rem; font-weight: 900; color: #ffffff; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">',
            '          <span>استيراد الدرس واستخراج المحاور والفقرات آلياً واعتماده في دفتر النصوص</span>',
            '          <span style="background: rgba(16, 185, 129, 0.25); color: #a7f3d0; border: 1px solid rgba(167, 243, 208, 0.4); font-size: 0.7rem; padding: 2px 8px; border-radius: 999px; font-weight: 800;">استخراج هيكلي آلي + Gemini Vision AI</span>',
            '        </h3>',
            '        <p style="margin: 2px 0 0 0; font-size: 0.77rem; color: #cbd5e1;">استورد ملف درس (TXT / LaTeX / Markdown / JSON) أو الصق محتواه أو التقط صورة جذاذة بالكاميرا لاستخراج المحاور والفقرات والعناصر آلياً واعتماده</p>',
            '      </div>',
            '    </div>',
            '    <button type="button" onclick="window.closeHandwrittenCameraScannerModal()" style="background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.22); color: #ffffff; width: 34px; height: 34px; border-radius: 9px; cursor: pointer; font-weight: 900; font-size: 1rem; display: flex; align-items: center; justify-content: center;" title="إغلاق">✕</button>',
            '  </div>',
            '',
            '  <!-- Top Config Strip -->',
            '  <div style="padding: 10px 20px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between;">',
            '    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">',
            '      <label style="font-size: 0.78rem; font-weight: 800; color: #334155;">القسم المستهدف:</label>',
            '      <select id="cameraScannerClassSelect" style="padding: 5px 10px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-weight: 800; font-size: 0.82rem; color: #0f172a; background: #ffffff; font-family: inherit;"></select>',
            '      <label style="font-size: 0.78rem; font-weight: 800; color: #334155; margin-right: 4px;">الأسدس:</label>',
            '      <select id="cameraScannerSemesterSelect" style="padding: 5px 9px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-weight: 800; font-size: 0.8rem; color: #0f172a; background: #ffffff; font-family: inherit;">',
            '        <option value="s1">الأسدس الأول (S1)</option>',
            '        <option value="s2">الأسدس الثاني (S2)</option>',
            '      </select>',
            '      <label style="font-size: 0.78rem; font-weight: 800; color: #334155; margin-right: 4px;">نوع الاستيراد:</label>',
            '      <select id="cameraScannerTargetModeSelect" style="padding: 5px 10px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-weight: 800; font-size: 0.81rem; color: #1e3a8a; background: #eff6ff; font-family: inherit;">',
            '        <option value="lesson_plan">📘 درس كامل / جذاذة تخطيط لدفتر النصوص (محاور وفقرات)</option>',
            '        <option value="auto">✨ تلقائي شامل (درس + ملاحظات + واجبات)</option>',
            '        <option value="notes">📝 ملاحظات تربوية وتوجيهات للتلاميذ أو القسم</option>',
            '        <option value="homework">📚 واجب منزلي / سلسلة تمارين رياضية</option>',
            '      </select>',
            '    </div>',
            '    <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">',
            '      <input type="file" id="cameraScannerDocFileInput" accept=".txt,.md,.tex,.json,.csv" style="display: none;" onchange="window.handleLessonDocFileUpload(event)">',
            '      <button type="button" id="btnImportLessonTextFile" onclick="document.getElementById(\'cameraScannerDocFileInput\').click()" style="background: #ecfdf5; color: #047857; border: 1.5px solid #6ee7b7; padding: 6px 12px; border-radius: 8px; font-size: 0.78rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;">',
            '        <span>📄 استيراد ملف درس (TXT / LaTeX / MD)</span>',
            '      </button>',
            '      <input type="file" id="cameraScannerFileInput" accept="image/*" capture="environment" style="display: none;" onchange="window.handleCameraScannerFileUpload(event)">',
            '      <button type="button" onclick="document.getElementById(\'cameraScannerFileInput\').click()" style="background: #ffffff; color: #1e40af; border: 1.5px solid #93c5fd; padding: 6px 12px; border-radius: 8px; font-size: 0.78rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;">',
            '        <span>🖼️ رفع صورة جذاذة</span>',
            '      </button>',
            '      <button type="button" id="btnToggleLiveCameraStream" onclick="window.startHandwrittenCameraStream()" style="background: linear-gradient(135deg, #2563eb, #1d4ed8); color: #ffffff; border: none; padding: 6px 12px; border-radius: 8px; font-size: 0.78rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 2px 6px rgba(37,99,235,0.25);">',
            '        <span>📷 الكاميرا المباشرة</span>',
            '      </button>',
            '    </div>',
            '  </div>',
            '',
            '  <!-- Body: 2 Columns on Desktop (Import/Capture Left + Extracted Hierarchy & Adoption Right) -->',
            '  <div style="padding: 16px 20px; overflow-y: auto; flex: 1; display: grid; grid-template-columns: repeat(auto-fit, minmax(350px, 1fr)); gap: 16px; align-items: start;">',
            '    <!-- Column 1: Lesson Text/File Importer & Camera Viewport -->',
            '    <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 10px;">',
            '      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;">',
            '        <span style="font-size: 0.84rem; font-weight: 900; color: #0f172a;">1️⃣ مصدر الدرس (نص مهيكل / ملف / صورة جذاذة)</span>',
            '        <span id="cameraScannerStatusBadge" style="font-size: 0.72rem; font-weight: 800; padding: 2px 8px; border-radius: 999px; background: #e2e8f0; color: #475569;">جاهز للاستيراد</span>',
            '      </div>',
            '',
            '      <!-- Direct Text / Syllabus Paste & File Import Area -->',
            '      <div style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 10px;">',
            '        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 6px;">',
            '          <label for="cameraScannerCustomHintInput" style="font-size: 0.78rem; font-weight: 900; color: #0f766e;">📥 الصق نص الدرس أو محاوره وفقراته (أو استورد ملفاً):</label>',
            '          <div style="display: inline-flex; gap: 5px; flex-wrap: wrap;">',
            '            <button type="button" onclick="window.loadSampleImportedLessonTemplate(\'ar\')" style="background: #f0fdf4; color: #047857; border: 1px solid #86efac; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 800; cursor: pointer;" title="تحميل نموذج درس مهيكل بالعربية للتجربة الفورية">نموذج عربي</button>',
            '            <button type="button" onclick="window.loadSampleImportedLessonTemplate(\'fr\')" style="background: #eff6ff; color: #1d4ed8; border: 1px solid #93c5fd; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 800; cursor: pointer;" title="Charger un modèle de cours BIOF en français">Modèle BIOF (FR)</button>',
            '          </div>',
            '        </div>',
            '        <textarea id="cameraScannerCustomHintInput" rows="5" placeholder="مثال:\nعنوان الدرس: الاتصال والنهايات\nالمحور 1: الاتصال في نقطة وعلى مجال\n1) تعريف الاتصال في نقطة\n2) الاتصال على اليمين وعلى اليسار\nالمحور 2: صورة مجال ومبرهنة القيم الوسيطية\n1) صورة قطعة ومجال بدالة متصلة\n2) مبرهنة القيم الوسيطية والتفرع الثنائي" style="width: 100%; padding: 8px 10px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.79rem; font-family: inherit; line-height: 1.5; resize: vertical; background: #f8fafc;"></textarea>',
            '        <div style="display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap;">',
            '          <button type="button" id="btnAutoExtractLessonFromText" onclick="window.extractLessonStructureAutomaticallyFromInput()" style="flex: 1; background: linear-gradient(135deg, #0d9488 0%, #0f766e 100%); color: #ffffff; border: none; padding: 9px 12px; border-radius: 8px; font-size: 0.81rem; font-weight: 900; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 3px 10px rgba(13, 148, 136, 0.28);">',
            '            <span>⚡ استخراج المحاور والفقرات آلياً من النص</span>',
            '          </button>',
            '        </div>',
            '      </div>',
            '',
            '      <!-- Live Video Container -->',
            '      <div id="cameraLiveVideoWrapper" style="display: none; position: relative; background: #0f172a; border-radius: 12px; overflow: hidden; min-height: 200px; border: 2px solid #3b82f6;">',
            '        <video id="cameraScannerVideoEl" autoplay playsinline muted style="width: 100%; max-height: 250px; object-fit: cover; display: block;"></video>',
            '        <div style="position: absolute; bottom: 10px; left: 0; right: 0; display: flex; justify-content: center; gap: 8px; padding: 0 10px;">',
            '          <button type="button" onclick="window.captureSnapshotFromCameraVideo()" style="background: linear-gradient(135deg, #10b981, #059669); color: #ffffff; border: 2px solid #ffffff; padding: 7px 18px; border-radius: 999px; font-weight: 900; font-size: 0.82rem; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.35);">📸 التقاط الصورة الآن</button>',
            '          <button type="button" onclick="window.switchHandwrittenCameraFacingMode()" style="background: rgba(15, 23, 42, 0.75); color: #ffffff; border: 1px solid rgba(255,255,255,0.4); padding: 7px 12px; border-radius: 999px; font-weight: 800; font-size: 0.76rem; cursor: pointer;" title="تبديل الكاميرا الأمامية/الخلفية">🔄 تبديل العدسة</button>',
            '          <button type="button" onclick="window.stopHandwrittenCameraStream()" style="background: rgba(239, 68, 68, 0.85); color: #ffffff; border: none; padding: 7px 12px; border-radius: 999px; font-weight: 800; font-size: 0.76rem; cursor: pointer;">إيقاف</button>',
            '        </div>',
            '      </div>',
            '',
            '      <!-- Captured Image Preview Container -->',
            '      <div id="cameraCapturedPreviewWrapper" style="background: #ffffff; border: 2px dashed #cbd5e1; border-radius: 12px; min-height: 150px; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 10px; position: relative; text-align: center;">',
            '        <img id="cameraCapturedImageEl" alt="معاينة الوثيقة الممسوحة" style="display: none; max-width: 100%; max-height: 220px; border-radius: 8px; object-fit: contain; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">',
            '        <div id="cameraEmptyPlaceholderBox" style="padding: 8px 6px;">',
            '          <div style="font-size: 1.6rem; margin-bottom: 4px;">📸📄</div>',
            '          <div style="font-size: 0.8rem; font-weight: 800; color: #334155; margin-bottom: 3px;">أو التقط / ارفع صورة جذاذة الدرس المكتوبة بخط اليد أو المطبوعة</div>',
            '          <div style="font-size: 0.72rem; color: #64748b; margin-bottom: 8px;">يدعم قراءة الخط اليدوي بالعربية والفرنسية والرموز الرياضية ($f(x)$, $\\int$, $\\lim$)</div>',
            '          <div style="display: flex; gap: 6px; justify-content: center; flex-wrap: wrap;">',
            '            <button type="button" onclick="window.startHandwrittenCameraStream()" style="background: #2563eb; color: #ffffff; border: none; padding: 5px 12px; border-radius: 7px; font-size: 0.75rem; font-weight: 800; cursor: pointer;">📷 فتح الكاميرا</button>',
            '            <button type="button" onclick="document.getElementById(\'cameraScannerFileInput\').click()" style="background: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; padding: 5px 12px; border-radius: 7px; font-size: 0.75rem; font-weight: 800; cursor: pointer;">🖼️ اختيار صورة</button>',
            '          </div>',
            '        </div>',
            '        <button type="button" id="btnClearCapturedPhoto" onclick="window.clearHandwrittenCapturedPhoto()" style="display: none; position: absolute; top: 8px; left: 8px; background: rgba(239, 68, 68, 0.9); color: #fff; border: none; padding: 4px 10px; border-radius: 6px; font-size: 0.72rem; font-weight: 800; cursor: pointer;">🗑️ مسح الصورة</button>',
            '      </div>',
            '',
            '      <!-- Hidden Canvas for Snapshot Compression -->',
            '      <canvas id="cameraScannerSnapshotCanvas" style="display: none;"></canvas>',
            '',
            '      <!-- Analyze with Gemini Button -->',
            '      <button type="button" id="btnAnalyzeHandwrittenWithGemini" onclick="window.analyzeHandwrittenImageWithGemini()" style="width: 100%; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: #ffffff; border: none; padding: 10px 16px; border-radius: 10px; font-size: 0.85rem; font-weight: 900; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 4px 14px rgba(79, 70, 229, 0.32);">',
            '        <span>✨ تحليل الصورة أو النص وتفريغ الهيكل عبر Gemini AI</span>',
            '      </button>',
            '    </div>',
            '',
            '    <!-- Column 2: Extracted Lesson Hierarchy (Axes & Paragraphs) & One-Click Adoption -->',
            '    <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 12px; min-height: 360px;">',
            '      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px;">',
            '        <span style="font-size: 0.84rem; font-weight: 900; color: #1e3a8a;">2️⃣ المحاور والفقرات المستخرجة آلياً (قابلة للتعديل والاعتماد الفوري)</span>',
            '        <span id="cameraScannerAiSourceBadge" style="display: none; font-size: 0.7rem; font-weight: 800; padding: 2px 8px; border-radius: 999px; background: #ede9fe; color: #6d28d9; border: 1px solid #ddd6fe;">استخراج آلي ذكي</span>',
            '      </div>',
            '',
            '      <!-- Empty Waiting State -->',
            '      <div id="cameraScannerResultsEmptyState" style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 30px 14px; color: #64748b;">',
            '        <div style="font-size: 2rem; margin-bottom: 8px;">🧩📘</div>',
            '        <div style="font-size: 0.85rem; font-weight: 800; color: #334155; margin-bottom: 4px;">في انتظار استيراد ملف الدرس أو لصق النص أو مسح الصورة</div>',
            '        <div style="font-size: 0.76rem; color: #64748b; max-width: 360px; line-height: 1.55;">سيتم آلياً استخراج <strong>عنوان الدرس</strong>، <strong>المحاور الرئيسية</strong>، و<strong>الفقرات المرقمة</strong> مع عناصرها الديداكتيكية، لتتمكن من اعتمادها مباشرة في الشجرة الهيكلية لدفتر النصوص وتسجيل الحصة بضغطة زر.</div>',
            '      </div>',
            '',
            '      <!-- Active Results Container -->',
            '      <div id="cameraScannerResultsContainer" style="display: none; flex-direction: column; gap: 12px;">',
            '        <!-- Structured Lesson Plan / Cahier de Textes Adoption Card (Primary) -->',
            '        <div style="background: #f0fdf4; border: 1.5px solid #6ee7b7; border-radius: 10px; padding: 11px;">',
            '          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 6px;">',
            '            <span style="font-size: 0.82rem; font-weight: 900; color: #065f46;">📘 هيكل الدرس المستخرج (المحاور والفقرات):</span>',
            '            <div style="display: flex; gap: 5px; flex-wrap: wrap;">',
            '              <button type="button" id="btnAdoptExtractedLessonToCahier" onclick="window.adoptExtractedLessonIntoStructuredCahier(false)" style="background: linear-gradient(135deg, #059669, #047857); color: #ffffff; border: none; padding: 5px 11px; border-radius: 7px; font-size: 0.75rem; font-weight: 900; cursor: pointer; box-shadow: 0 2px 6px rgba(5,150,105,0.28);" title="اعتماد الدرس بمحاوره وفقراته في القائمة الهيكلية لدفتر النصوص وتحديد فقراته">✅ اعتماد الدرس في هيكل دفتر النصوص</button>',
            '              <button type="button" id="btnAdoptAndSaveExtractedLesson" onclick="window.adoptExtractedLessonIntoStructuredCahier(true)" style="background: linear-gradient(135deg, #1e3a8a, #1d4ed8); color: #ffffff; border: none; padding: 5px 11px; border-radius: 7px; font-size: 0.75rem; font-weight: 900; cursor: pointer; box-shadow: 0 2px 6px rgba(30,58,138,0.25);" title="اعتماد الدرس في هيكل دفتر النصوص وحفظ الحصة المنجزة فوراً في سجل القسم">⚡ اعتماد الدرس وحفظ الحصة فوراً</button>',
            '            </div>',
            '          </div>',
            '          <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 6px; margin-bottom: 8px;">',
            '            <input type="text" id="cameraScannerLessonTitleInput" placeholder="عنوان الدرس المستخرج..." style="padding: 6px 9px; border-radius: 6px; border: 1.5px solid #6ee7b7; font-size: 0.82rem; font-weight: 900; color: #0f172a; background: #ffffff;">',
            '            <select id="cameraScannerSessionTypeSelect" style="padding: 6px 8px; border-radius: 6px; border: 1px solid #6ee7b7; font-size: 0.78rem; font-weight: 800; background: #ffffff;">',
            '              <option value="cours">📐 درس وبناء مفاهيم</option>',
            '              <option value="exercices">✏️ تمارين تطبيقية</option>',
            '              <option value="problemes">🎯 مسائل توليفية</option>',
            '              <option value="soutien">💡 دعم واستدراك</option>',
            '              <option value="homework">📝 تصحيح واجب</option>',
            '              <option value="controle">🚨 فرض محروس</option>',
            '              <option value="correction">✅ تصحيح فرض</option>',
            '            </select>',
            '          </div>',
            '          <div id="cameraScannerAxesPreviewBox" style="font-size: 0.76rem; color: #1e40af; margin-bottom: 8px; display: flex; flex-direction: column; gap: 6px; max-height: 220px; overflow-y: auto; padding-left: 3px;"></div>',
            '          <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 6px;">',
            '            <button type="button" onclick="window.addCustomAxisToExtractedPreview()" style="background: #ffffff; color: #047857; border: 1px dashed #059669; padding: 3px 9px; border-radius: 6px; font-size: 0.72rem; font-weight: 800; cursor: pointer;">+ إضافة محور جديد للدرس</button>',
            '            <div style="display: flex; gap: 5px; flex-wrap: wrap;">',
            '              <button type="button" onclick="window.fillLessonLogFormFromScanner()" style="background: #ffffff; color: #1d4ed8; border: 1px solid #60a5fa; padding: 3px 9px; border-radius: 6px; font-size: 0.72rem; font-weight: 800; cursor: pointer;">✍️ تعبئة استمارة الحصة</button>',
            '              <button type="button" onclick="window.saveExtractedLessonPlanDirectly()" style="background: #eff6ff; color: #1e3a8a; border: 1px solid #93c5fd; padding: 3px 9px; border-radius: 6px; font-size: 0.72rem; font-weight: 800; cursor: pointer;">💾 حفظ كحصة منفردة</button>',
            '            </div>',
            '          </div>',
            '          <textarea id="cameraScannerLessonSummaryInput" rows="2" placeholder="ملخص أنشطة ومحتوى الحصة..." style="width: 100%; padding: 6px 9px; border-radius: 6px; border: 1px solid #93c5fd; font-size: 0.78rem; font-family: inherit; background: #ffffff; resize: vertical; margin-bottom: 6px;"></textarea>',
            '          <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">',
            '            <input type="text" id="cameraScannerHomeworkInput" placeholder="الواجب المنزلي / التمارين المطلوبة..." style="flex: 1; min-width: 180px; padding: 5px 9px; border-radius: 6px; border: 1px solid #fde68a; background: #fffbeb; font-size: 0.77rem;">',
            '            <button type="button" onclick="window.saveExtractedHomeworkToAgenda()" style="background: #d97706; color: #ffffff; border: none; padding: 5px 10px; border-radius: 6px; font-size: 0.73rem; font-weight: 800; cursor: pointer;">📌 إضافة لأجندة الواجبات</button>',
            '          </div>',
            '        </div>',
            '',
            '        <!-- Raw & Cleaned Transcription -->',
            '        <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px;">',
            '          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; flex-wrap: wrap; gap: 6px;">',
            '            <label style="font-size: 0.76rem; font-weight: 900; color: #0f172a;">📄 النص الكامل المفرغ / المستورد (قابل للتعديل وإعادة الاستخراج):</label>',
            '            <div style="display: flex; gap: 5px; flex-wrap: wrap;">',
            '              <button type="button" onclick="window.reExtractStructureFromRawText()" style="background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7; padding: 2px 8px; border-radius: 6px; font-size: 0.71rem; font-weight: 800; cursor: pointer;">🔄 إعادة استخراج المحاور والفقرات</button>',
            '              <button type="button" onclick="window.insertTranscribedTextIntoActiveNoteEditor()" style="background: #eff6ff; color: #1d4ed8; border: 1px solid #93c5fd; padding: 2px 8px; border-radius: 6px; font-size: 0.71rem; font-weight: 800; cursor: pointer;">↗ إدراج كملاحظة</button>',
            '            </div>',
            '          </div>',
            '          <textarea id="cameraScannerRawTranscriptionText" rows="2" style="width: 100%; padding: 6px 9px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.78rem; font-family: inherit; line-height: 1.5; background: #ffffff; resize: vertical;"></textarea>',
            '        </div>',
            '',
            '        <!-- Structured Pedagogical Notes Card -->',
            '        <div style="background: #f8fafc; border: 1px solid #bbf7d0; border-radius: 10px; padding: 9px;">',
            '          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; flex-wrap: wrap; gap: 6px;">',
            '            <span style="font-size: 0.77rem; font-weight: 900; color: #166534;">📝 الملاحظات التربوية المستخرجة:</span>',
            '            <button type="button" id="btnSaveExtractedNotesBatch" onclick="window.saveAllExtractedNotesFromScanner()" style="background: #16a34a; color: #ffffff; border: none; padding: 3px 10px; border-radius: 6px; font-size: 0.72rem; font-weight: 800; cursor: pointer;">💾 حفظ الملاحظات في سجل القسم</button>',
            '          </div>',
            '          <div id="cameraScannerExtractedNotesList" style="display: flex; flex-direction: column; gap: 5px; max-height: 115px; overflow-y: auto;"></div>',
            '        </div>',
            '      </div>',
            '    </div>',
            '  </div>',
            '',
            '  <!-- Footer -->',
            '  <div style="padding: 10px 20px; background: #f8fafc; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 0.76rem; color: #64748b;">',
            '    <span>💡 يمكنك تعديل عناوين المحاور أو الفقرات المستخرجة ثم الضغط على «اعتماد الدرس في هيكل دفتر النصوص» لإدراجه فوراً.</span>',
            '    <button type="button" onclick="window.closeHandwrittenCameraScannerModal()" style="padding: 6px 18px; background: #e2e8f0; border: none; border-radius: 7px; color: #1e293b; font-weight: 800; cursor: pointer;">إغلاق النافذة</button>',
            '  </div>',
            '</div>'
        ].join('\n');

        document.body.appendChild(modal);
        return modal;
    }

    function populateScannerClassSelect(preferredClass) {
        var select = document.getElementById('cameraScannerClassSelect');
        if (!select) return;
        var classesObj = (window.db && window.db.classes) ? window.db.classes : {};
        var classNames = Object.keys(classesObj);
        select.innerHTML = '';
        if (classNames.length === 0) {
            var opt = document.createElement('option');
            opt.value = preferredClass || 'TCS-1';
            opt.textContent = preferredClass || 'TCS-1';
            select.appendChild(opt);
            return;
        }
        classNames.forEach(function (cls) {
            var opt = document.createElement('option');
            opt.value = cls;
            opt.textContent = cls;
            if (cls === preferredClass) opt.selected = true;
            select.appendChild(opt);
        });
    }

    function setScannerStatus(text, tone) {
        var badge = document.getElementById('cameraScannerStatusBadge');
        if (!badge) return;
        badge.textContent = text;
        if (tone === 'success') {
            badge.style.background = '#dcfce7';
            badge.style.color = '#166534';
        } else if (tone === 'loading') {
            badge.style.background = '#dbeafe';
            badge.style.color = '#1e40af';
        } else if (tone === 'warning') {
            badge.style.background = '#fef3c7';
            badge.style.color = '#92400e';
        } else {
            badge.style.background = '#e2e8f0';
            badge.style.color = '#475569';
        }
    }

    window.openHandwrittenCameraScannerModal = function (targetMode, preferredClass) {
        var modal = ensureCameraScannerModalExists();
        _activeScannerTargetMode = targetMode || 'auto';
        var activeClass = preferredClass || getActiveClassNameForScanner();
        populateScannerClassSelect(activeClass);

        var modeSelect = document.getElementById('cameraScannerTargetModeSelect');
        if (modeSelect) {
            modeSelect.value = ['auto', 'notes', 'lesson_plan', 'homework'].indexOf(_activeScannerTargetMode) !== -1
                ? _activeScannerTargetMode
                : 'auto';
        }

        modal.style.display = 'flex';
    };

    window.closeHandwrittenCameraScannerModal = function () {
        window.stopHandwrittenCameraStream();
        var modal = document.getElementById('handwrittenCameraScannerModal');
        if (modal) {
            modal.style.display = 'none';
        }
    };

    window.startHandwrittenCameraStream = async function () {
        var videoWrapper = document.getElementById('cameraLiveVideoWrapper');
        var videoEl = document.getElementById('cameraScannerVideoEl');
        if (!videoWrapper || !videoEl) return;

        window.stopHandwrittenCameraStream();

        if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
            setScannerStatus('الكاميرا المباشرة غير مدعومة، استعمل زر رفع صورة', 'warning');
            if (window.notifySafeToast) {
                window.notifySafeToast('متصفحك لا يدعم البث المباشر للكاميرا هنا، يرجى الضغط على "رفع صورة أو التقاط من الهاتف".');
            }
            var fileInp = document.getElementById('cameraScannerFileInput');
            if (fileInp) fileInp.click();
            return;
        }

        try {
            setScannerStatus('جاري تشغيل الكاميرا...', 'loading');
            var stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: { ideal: _cameraFacingMode },
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                },
                audio: false
            });
            _cameraStream = stream;
            videoEl.srcObject = stream;
            videoWrapper.style.display = 'block';
            setScannerStatus('الكاميرا المباشرة مفعلة', 'success');
        } catch (err) {
            setScannerStatus('تعذر فتح الكاميرا المباشرة — اختر صورة', 'warning');
            if (window.notifySafeToast) {
                window.notifySafeToast('تعذر الوصول للكاميرا المباشرة. يمكنك اختيار أو التقاط صورة عبر زر "رفع صورة أو التقاط من الهاتف".');
            }
        }
    };

    window.stopHandwrittenCameraStream = function () {
        if (_cameraStream) {
            try {
                _cameraStream.getTracks().forEach(function (t) { t.stop(); });
            } catch (_e) {}
            _cameraStream = null;
        }
        var videoEl = document.getElementById('cameraScannerVideoEl');
        if (videoEl) {
            videoEl.srcObject = null;
        }
        var videoWrapper = document.getElementById('cameraLiveVideoWrapper');
        if (videoWrapper) {
            videoWrapper.style.display = 'none';
        }
    };

    window.switchHandwrittenCameraFacingMode = function () {
        _cameraFacingMode = _cameraFacingMode === 'environment' ? 'user' : 'environment';
        window.startHandwrittenCameraStream();
    };

    function displayCapturedImageDataUrl(dataUrl, mimeType) {
        _capturedImageBase64 = dataUrl || '';
        _capturedMimeType = mimeType || 'image/jpeg';

        var imgEl = document.getElementById('cameraCapturedImageEl');
        var placeholderEl = document.getElementById('cameraEmptyPlaceholderBox');
        var clearBtn = document.getElementById('btnClearCapturedPhoto');

        if (imgEl && _capturedImageBase64) {
            imgEl.src = _capturedImageBase64;
            imgEl.style.display = 'block';
        }
        if (placeholderEl) {
            placeholderEl.style.display = _capturedImageBase64 ? 'none' : 'block';
        }
        if (clearBtn) {
            clearBtn.style.display = _capturedImageBase64 ? 'inline-block' : 'none';
        }
        if (_capturedImageBase64) {
            setScannerStatus('تم التقاط الصورة وجاهزة للتفريغ الذكي', 'success');
        }
    }

    window.clearHandwrittenCapturedPhoto = function () {
        _capturedImageBase64 = '';
        var imgEl = document.getElementById('cameraCapturedImageEl');
        var placeholderEl = document.getElementById('cameraEmptyPlaceholderBox');
        var clearBtn = document.getElementById('btnClearCapturedPhoto');
        var fileInput = document.getElementById('cameraScannerFileInput');
        if (imgEl) {
            imgEl.src = '';
            imgEl.style.display = 'none';
        }
        if (placeholderEl) placeholderEl.style.display = 'block';
        if (clearBtn) clearBtn.style.display = 'none';
        if (fileInput) fileInput.value = '';
        setScannerStatus('جاهز للالتقاط', 'neutral');
    };

    window.captureSnapshotFromCameraVideo = function () {
        var videoEl = document.getElementById('cameraScannerVideoEl');
        var canvas = document.getElementById('cameraScannerSnapshotCanvas');
        if (!videoEl || !canvas) return;

        var vw = videoEl.videoWidth || 960;
        var vh = videoEl.videoHeight || 720;
        var maxDim = 1280;
        var scale = Math.min(1, maxDim / Math.max(vw, vh));
        canvas.width = Math.round(vw * scale);
        canvas.height = Math.round(vh * scale);

        var ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
            var dataUrl = canvas.toDataURL('image/jpeg', 0.84);
            displayCapturedImageDataUrl(dataUrl, 'image/jpeg');
            window.stopHandwrittenCameraStream();
        }
    };

    window.handleCameraScannerFileUpload = function (event) {
        var file = event && event.target && event.target.files ? event.target.files[0] : null;
        if (!file) return;

        var reader = new FileReader();
        reader.onload = function (e) {
            var rawDataUrl = e && e.target ? String(e.target.result || '') : '';
            if (!rawDataUrl) return;

            // Downscale large photos via Image + Canvas so payload is fast and under limit
            var img = new Image();
            img.onload = function () {
                var canvas = document.getElementById('cameraScannerSnapshotCanvas');
                if (!canvas) {
                    displayCapturedImageDataUrl(rawDataUrl, file.type || 'image/jpeg');
                    return;
                }
                var maxDim = 1350;
                var scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
                canvas.width = Math.max(1, Math.round(img.width * scale));
                canvas.height = Math.max(1, Math.round(img.height * scale));
                var ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    var compressedUrl = canvas.toDataURL('image/jpeg', 0.85);
                    displayCapturedImageDataUrl(compressedUrl, 'image/jpeg');
                } else {
                    displayCapturedImageDataUrl(rawDataUrl, file.type || 'image/jpeg');
                }
            };
            img.onerror = function () {
                displayCapturedImageDataUrl(rawDataUrl, file.type || 'image/jpeg');
            };
            img.src = rawDataUrl;
        };
        reader.readAsDataURL(file);
    };

    var _extractedLessonStructure = null;

    function normalizeAxesWithParagraphs(rawAxes, lessonTitle, className) {
        var lvl = (className && typeof window.getCurriculumLevelForClass === 'function')
            ? window.getCurriculumLevelForClass(className)
            : '2BAC_EXP';
        var isFr = !/[\u0600-\u06FF]/.test(String(lessonTitle || '')) && /[a-zA-Z]{3,}/.test(String(lessonTitle || ''));

        if (!Array.isArray(rawAxes) || rawAxes.length === 0) return [];

        return rawAxes.map(function (ax, aIdx) {
            var axTitle = String((ax && ax.title) || ('المحور ' + (aIdx + 1))).trim();
            var paras = [];
            if (ax && Array.isArray(ax.paragraphs) && ax.paragraphs.length > 0) {
                paras = ax.paragraphs.map(function (p, pIdx) {
                    var pTitle = String((p && (p.title || p.content)) || ('فقرة ' + (pIdx + 1))).replace(/^\d+[\)\-\.]\s*/, '').trim();
                    var items = (p && Array.isArray(p.items) && p.items.length > 0)
                        ? p.items
                        : (isFr
                            ? ['Activité et construction', 'Définition et propriété', 'Exemple et application (N1)', 'Exercice de synthèse (N2)']
                            : ['نشاط بنائي واستكشاف', 'تعريف وخاصية أساسية', 'مثال وتطبيق مباشر (م1)', 'تمرين تطبيقي وتوليفي (م2)']);
                    return {
                        id: 'p_' + (pIdx + 1),
                        title: (pIdx + 1) + ') ' + pTitle,
                        items: items
                    };
                });
            } else {
                var rawContent = String((ax && (ax.content || ax.desc)) || '').trim();
                var parts = rawContent
                    .split(/[،,;؛\n]+/)
                    .map(function (s) { return s.replace(/^\d+[\)\-\.]\s*/, '').trim(); })
                    .filter(function (s) { return s.length >= 4; });

                if (parts.length < 2 && window.StructuredCahier && typeof window.StructuredCahier.autoExtractLessonStructureFromText === 'function') {
                    var auto = window.StructuredCahier.autoExtractLessonStructureFromText(
                        'عنوان الدرس: ' + (lessonTitle || axTitle) + '\nالمحور 1: ' + axTitle + (rawContent ? '\n' + rawContent : ''),
                        { levelKey: lvl, lang: isFr ? 'fr' : 'ar' }
                    );
                    if (auto && Array.isArray(auto.axes) && auto.axes[0] && Array.isArray(auto.axes[0].paragraphs)) {
                        paras = auto.axes[0].paragraphs;
                    }
                }

                if (paras.length === 0) {
                    if (parts.length >= 2) {
                        paras = parts.slice(0, 4).map(function (seg, pIdx) {
                            return {
                                id: 'p_' + (pIdx + 1),
                                title: (pIdx + 1) + ') ' + seg,
                                items: isFr
                                    ? ['Activité et définition', 'Propriété et exemple', 'Application directe (N1)', 'Exercice d\'application (N2)']
                                    : ['نشاط بنائي وتعريف', 'خاصية ومثال توضيحي', 'تطبيق مباشر (م1)', 'تمرين تطبيقي (م2)']
                            };
                        });
                    } else {
                        var baseConcept = rawContent || axTitle;
                        paras = [
                            {
                                id: 'p_1',
                                title: isFr ? ('1) Cadre théorique, définitions et propriétés : ' + baseConcept) : ('1) التأطير النظري، التعاريف والخاصيات: ' + baseConcept),
                                items: isFr
                                    ? ['Activité préparatoire', 'Définition et notations', 'Propriété fondamentale', 'Application directe (N1)']
                                    : ['نشاط بنائي واستكشاف', 'تعريف وترميز رياضي', 'خاصية أساسية / مبرهنة', 'تطبيق مباشر على السبورة (م1)']
                            },
                            {
                                id: 'p_2',
                                title: isFr ? ('2) Techniques de résolution et exercices : ' + axTitle) : ('2) تقنيات الحساب والتأويل وتمارين: ' + axTitle),
                                items: isFr
                                    ? ['Exemple commenté', 'Interprétation et méthode', 'Exercice d\'application (N2)', 'Problème de synthèse (N3)']
                                    : ['مثال توضيحي مشروح', 'تأويل ومنهجية الحل', 'تمرين تطبيقي داعم (م2)', 'مسألة توليفية (م3)']
                            }
                        ];
                    }
                }
            }
            return {
                id: 'ax_' + (aIdx + 1),
                title: axTitle,
                content: (ax && ax.content) || paras.map(function (p) { return p.title; }).join(' — '),
                paragraphs: paras
            };
        });
    }

    function renderExtractedAxesTreePreview(axesList) {
        var axesBox = document.getElementById('cameraScannerAxesPreviewBox');
        if (!axesBox) return;
        axesBox.innerHTML = '';

        var list = Array.isArray(axesList) ? axesList : [];
        if (list.length === 0) {
            axesBox.innerHTML = '<div style="padding: 8px; text-align: center; color: #64748b; font-size: 0.75rem;">لم يتم استخراج محاور بعد — الصق نص الدرس واضغط على «استخراج المحاور والفقرات آلياً».</div>';
            return;
        }

        list.forEach(function (ax, aIdx) {
            var card = document.createElement('div');
            card.style.cssText = 'background: #ffffff; border: 1.5px solid #a7f3d0; border-radius: 8px; padding: 8px 10px; display: flex; flex-direction: column; gap: 6px;';

            var headerRow = document.createElement('div');
            headerRow.style.cssText = 'display: flex; align-items: center; justify-content: space-between; gap: 6px;';

            var badge = document.createElement('span');
            badge.style.cssText = 'background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; font-size: 0.71rem; font-weight: 900; padding: 2px 7px; border-radius: 5px; white-space: nowrap;';
            badge.textContent = 'المحور ' + (aIdx + 1);

            var axInput = document.createElement('input');
            axInput.type = 'text';
            axInput.value = ax.title || '';
            axInput.style.cssText = 'flex: 1; padding: 4px 8px; border-radius: 5px; border: 1px solid #cbd5e1; font-size: 0.78rem; font-weight: 900; color: #991b1b; font-family: inherit;';
            axInput.onchange = function () {
                ax.title = axInput.value.trim();
            };

            var addParaBtn = document.createElement('button');
            addParaBtn.type = 'button';
            addParaBtn.textContent = '+ فقرة';
            addParaBtn.style.cssText = 'background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7; padding: 2px 7px; border-radius: 5px; font-size: 0.69rem; font-weight: 800; cursor: pointer; white-space: nowrap;';
            addParaBtn.onclick = function () {
                if (!Array.isArray(ax.paragraphs)) ax.paragraphs = [];
                var nextNum = ax.paragraphs.length + 1;
                ax.paragraphs.push({
                    id: 'p_' + nextNum,
                    title: nextNum + ') فقرة جديدة في ' + (ax.title || ('المحور ' + (aIdx + 1))),
                    items: ['نشاط بنائي وتعريف', 'خاصية ومثال', 'تطبيق مباشر (م1)', 'تمرين تطبيقي (م2)']
                });
                renderExtractedAxesTreePreview(list);
            };

            var delAxBtn = document.createElement('button');
            delAxBtn.type = 'button';
            delAxBtn.textContent = '✕';
            delAxBtn.title = 'حذف المحور';
            delAxBtn.style.cssText = 'background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; padding: 2px 6px; border-radius: 5px; font-size: 0.69rem; font-weight: 800; cursor: pointer;';
            delAxBtn.onclick = function () {
                if (list.length <= 1) return;
                list.splice(aIdx, 1);
                renderExtractedAxesTreePreview(list);
            };

            headerRow.appendChild(badge);
            headerRow.appendChild(axInput);
            headerRow.appendChild(addParaBtn);
            if (list.length > 1) headerRow.appendChild(delAxBtn);
            card.appendChild(headerRow);

            var parasContainer = document.createElement('div');
            parasContainer.style.cssText = 'display: flex; flex-direction: column; gap: 4px; padding-right: 14px;';

            var paras = Array.isArray(ax.paragraphs) ? ax.paragraphs : [];
            paras.forEach(function (p, pIdx) {
                var pRow = document.createElement('div');
                pRow.style.cssText = 'display: flex; align-items: center; gap: 6px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 3px 7px;';

                var pLabel = document.createElement('span');
                pLabel.style.cssText = 'font-size: 0.7rem; font-weight: 800; color: #047857; white-space: nowrap;';
                pLabel.textContent = 'فقرة ' + (pIdx + 1) + ':';

                var pInput = document.createElement('input');
                pInput.type = 'text';
                pInput.value = p.title || '';
                pInput.style.cssText = 'flex: 1; padding: 2px 6px; border-radius: 4px; border: 1px solid #cbd5e1; font-size: 0.74rem; font-weight: 700; color: #065f46; background: #ffffff; font-family: inherit;';
                pInput.onchange = function () {
                    p.title = pInput.value.trim();
                };

                var pCountBadge = document.createElement('span');
                pCountBadge.style.cssText = 'font-size: 0.67rem; font-weight: 800; color: #475569; background: #e2e8f0; padding: 1px 6px; border-radius: 99px; white-space: nowrap;';
                pCountBadge.textContent = ((p.items && p.items.length) || 4) + ' عناصر';

                pRow.appendChild(pLabel);
                pRow.appendChild(pInput);
                pRow.appendChild(pCountBadge);
                parasContainer.appendChild(pRow);
            });

            card.appendChild(parasContainer);
            axesBox.appendChild(card);
        });
    }

    window.addCustomAxisToExtractedPreview = function () {
        if (!_lastTranscriptionResult) {
            window.extractLessonStructureAutomaticallyFromInput();
            return;
        }
        if (!_lastTranscriptionResult.lessonPlan) _lastTranscriptionResult.lessonPlan = { axes: [] };
        if (!Array.isArray(_lastTranscriptionResult.lessonPlan.axes)) _lastTranscriptionResult.lessonPlan.axes = [];
        var nextIdx = _lastTranscriptionResult.lessonPlan.axes.length + 1;
        _lastTranscriptionResult.lessonPlan.axes.push({
            id: 'ax_' + nextIdx,
            title: 'المحور ' + nextIdx + ': عنوان المحور الجديد',
            paragraphs: [
                {
                    id: 'p_1',
                    title: '1) التأطير النظري والتعاريف والخاصيات',
                    items: ['نشاط بنائي واستكشاف', 'تعريف وخاصية أساسية', 'مثال توضيحي', 'تطبيق مباشر (م1)']
                },
                {
                    id: 'p_2',
                    title: '2) تقنيات الحساب والتأويل وتمارين تطبيقية',
                    items: ['خاصية ومبرهنة', 'مثال مشروح', 'تطبيق مباشر (م1)', 'تمرين توليفي (م2)']
                }
            ]
        });
        renderExtractedAxesTreePreview(_lastTranscriptionResult.lessonPlan.axes);
    };

    window.handleLessonDocFileUpload = function (event) {
        var file = event && event.target && event.target.files ? event.target.files[0] : null;
        if (!file) return;

        var reader = new FileReader();
        reader.onload = function (e) {
            var content = e && e.target ? String(e.target.result || '').trim() : '';
            if (!content) return;
            var hintEl = document.getElementById('cameraScannerCustomHintInput');
            if (hintEl) hintEl.value = content;
            var fileNameWithoutExt = String(file.name || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
            window.extractLessonStructureAutomaticallyFromInput(fileNameWithoutExt);
            if (window.notifySafeToast) {
                window.notifySafeToast('تم استيراد ملف الدرس «' + file.name + '» واستخراج محاوره وفقراته آلياً!');
            }
        };
        reader.readAsText(file, 'utf-8');
    };

    window.loadSampleImportedLessonTemplate = function (lang) {
        var hintEl = document.getElementById('cameraScannerCustomHintInput');
        if (!hintEl) return;
        if (lang === 'fr') {
            hintEl.value = [
                'Chapitre : Étude des fonctions et branches infinies',
                'Axe 1 : Concavité, convexité et points d\'inflexion',
                '1) Définition de la concavité et signe de la dérivée seconde f\'\'(x)',
                '2) Détermination des points d\'inflexion et interprétation géométrique',
                '- Activité : Exploration graphique de la concavité',
                '- Propriété : Signe de f\'\'(x) sur un intervalle I',
                '- Application : Étude de la concavité d\'un polynôme de degré 3',
                'Axe 2 : Branches infinies et éléments de symétrie',
                '1) Asymptotes parallèles aux axes et asymptote oblique y = ax + b',
                '2) Branches paraboliques et axe ou centre de symétrie',
                '- Propriété : Condition d\'axe de symétrie x = a et centre Ω(a,b)',
                '- Exercice : Étude complète et représentation graphique de (Cf)'
            ].join('\n');
        } else {
            hintEl.value = [
                'عنوان الدرس: الاتصال ومبرهنة القيم الوسيطية والدالة العكسية',
                'المحور الأول: الاتصال في نقطة والاتصال على مجال',
                '1) اتصال دالة عددية في نقطة والاتصال على اليمين واليسار',
                '2) الاتصال على مجال وعمليات على الدوال المتصلة',
                '- نشاط بنائي: استكشاف مفهوم الاتصال مبيانياً وتحليلياً',
                '- تعريف وترميز: lim_{x->x_0} f(x) = f(x_0)',
                '- تطبيق مباشر: دراسة اتصال دالة معرفة بأجزاء في نقطة',
                'المحور الثاني: صورة مجال ومبرهنة القيم الوسيطية (TVI)',
                '1) صورة قطعة ومجال بدالة متصلة ورتيبة قطعاً',
                '2) مبرهنة القيم الوسيطية وطريقة التفرع الثنائي (Dichotomie)',
                '- مبرهنة: وجود ووحدانية حل المعادلة f(x) = k على مجال [a,b]',
                '- تمرين تطبيقي: تأطير الحل الوحيد بتقريب 0.25',
                'المحور الثالث: الدالة العكسية ودالة الجذر من الرتبة n',
                '1) مبرهنة الدالة العكسية لدالة متصلة ورتيبة قطعاً وخاصيات f^{-1}',
                '2) دالة الجذر من الرتبة n والقوى الجذرية والعمليات عليها'
            ].join('\n');
        }
        window.extractLessonStructureAutomaticallyFromInput();
    };

    window.extractLessonStructureAutomaticallyFromInput = function (fallbackTitle) {
        var hintEl = document.getElementById('cameraScannerCustomHintInput');
        var rawText = hintEl ? String(hintEl.value || '').trim() : '';
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        var semSel = document.getElementById('cameraScannerSemesterSelect');
        var semKey = (semSel && semSel.value) ? semSel.value : 's1';

        if (!rawText) {
            setScannerStatus('الصق نص الدرس أو اختر ملفاً أولاً', 'warning');
            if (window.notifySafeToast) {
                window.notifySafeToast('يرجى لصق نص الدرس أو محاوره، أو الضغط على «استيراد ملف درس»، أو اختيار «نموذج عربي / Modèle BIOF».');
            }
            return null;
        }

        var lvl = (className && typeof window.getCurriculumLevelForClass === 'function')
            ? window.getCurriculumLevelForClass(className)
            : '2BAC_EXP';

        var extracted = null;
        if (window.StructuredCahier && typeof window.StructuredCahier.autoExtractLessonStructureFromText === 'function') {
            extracted = window.StructuredCahier.autoExtractLessonStructureFromText(rawText, {
                title: fallbackTitle || '',
                levelKey: lvl,
                semester: semKey
            });
        } else {
            extracted = {
                title: fallbackTitle || 'درس مستورد',
                semester: semKey,
                axes: normalizeAxesWithParagraphs([{ title: 'المحور الأول', content: rawText }], fallbackTitle, className)
            };
        }

        _extractedLessonStructure = extracted;

        var totalParas = (extracted.axes || []).reduce(function (acc, a) {
            return acc + (Array.isArray(a.paragraphs) ? a.paragraphs.length : 0);
        }, 0);

        var summaryLines = (extracted.axes || []).map(function (a, i) {
            var pNames = (a.paragraphs || []).map(function (p) { return p.title; }).join(' | ');
            return 'المحور ' + (i + 1) + ' (' + a.title + '): ' + pNames;
        });

        var resultPayload = {
            source: 'auto_structure_extractor',
            detectedType: 'lesson_plan',
            documentTitle: extracted.title,
            rawTranscription: rawText,
            organizedSummary: summaryLines.join('\n'),
            notes: [
                {
                    text: 'تم استيراد وهيكلة درس «' + extracted.title + '» (' + (extracted.axes || []).length + ' محاور و ' + totalParas + ' فقرات).',
                    category: 'pedagogical',
                    sentiment: 'positive',
                    studentName: ''
                }
            ],
            lessonPlan: {
                lessonTitle: extracted.title,
                sessionType: 'cours',
                duration: '2',
                semester: semKey,
                lang: extracted.lang || 'ar',
                axes: extracted.axes || [],
                summaryContent: summaryLines.join(' — '),
                homework: 'سلسلة تمارين تطبيقية حول محاور درس «' + extracted.title + '»'
            },
            homeworkItem: {
                title: 'سلسلة تمارين تطبيقية حول محاور درس «' + extracted.title + '»',
                type: 'homework',
                topic: extracted.title,
                dueDate: new Date().toISOString().split('T')[0]
            }
        };

        renderScannerResultsInModal(resultPayload);
        setScannerStatus('تم استخراج ' + (extracted.axes || []).length + ' محاور و ' + totalParas + ' فقرات آلياً ✓', 'success');
        return resultPayload;
    };

    window.reExtractStructureFromRawText = function () {
        var rawTextEl = document.getElementById('cameraScannerRawTranscriptionText');
        var hintEl = document.getElementById('cameraScannerCustomHintInput');
        if (rawTextEl && rawTextEl.value.trim()) {
            if (hintEl) hintEl.value = rawTextEl.value.trim();
            window.extractLessonStructureAutomaticallyFromInput();
        }
    };

    window.adoptExtractedLessonIntoStructuredCahier = function (saveSessionImmediately) {
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        var semSel = document.getElementById('cameraScannerSemesterSelect');
        var semKey = (semSel && semSel.value) ? semSel.value : 's1';
        var lessonTitle = document.getElementById('cameraScannerLessonTitleInput')?.value?.trim() ||
            (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan && _lastTranscriptionResult.lessonPlan.lessonTitle) ||
            'درس مستورد';
        var hwText = document.getElementById('cameraScannerHomeworkInput')?.value?.trim() || '';

        if (!_lastTranscriptionResult || !_lastTranscriptionResult.lessonPlan) {
            var autoRes = window.extractLessonStructureAutomaticallyFromInput(lessonTitle);
            if (!autoRes) return null;
        }

        var plan = (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan) || {};
        var normalizedAxes = normalizeAxesWithParagraphs(plan.axes || [], lessonTitle, className);

        var llClassSelect = document.getElementById('lessonLogClassSelect');
        if (llClassSelect && className && llClassSelect.value !== className) {
            llClassSelect.value = className;
            if (typeof window.onLessonLogClassSelectChanged === 'function') {
                window.onLessonLogClassSelectChanged(className);
            }
        }

        var adopted = null;
        if (window.StructuredCahier && typeof window.StructuredCahier.adoptImportedLessonStructure === 'function') {
            adopted = window.StructuredCahier.adoptImportedLessonStructure(
                {
                    title: lessonTitle,
                    semester: semKey,
                    lang: plan.lang || (!/[\u0600-\u06FF]/.test(lessonTitle) && /[a-zA-Z]{3,}/.test(lessonTitle) ? 'fr' : 'ar'),
                    axes: normalizedAxes
                },
                {
                    className: className,
                    semester: semKey,
                    preselectItems: true,
                    saveSessionImmediately: Boolean(saveSessionImmediately),
                    homework: hwText
                }
            );
        }

        if (Boolean(saveSessionImmediately) && typeof window.renderLessonLogs === 'function') {
            window.renderLessonLogs();
        }

        window.closeHandwrittenCameraScannerModal();
        if (typeof window.switchTab === 'function') {
            var llView = document.getElementById('lessonLogView');
            if (llView && llView.style.display === 'none') {
                window.switchTab('lessonLog');
            }
        }

        return adopted;
    };

    function renderScannerResultsInModal(data) {
        _lastTranscriptionResult = data || null;
        var emptyState = document.getElementById('cameraScannerResultsEmptyState');
        var container = document.getElementById('cameraScannerResultsContainer');
        var sourceBadge = document.getElementById('cameraScannerAiSourceBadge');

        if (!data) {
            if (emptyState) emptyState.style.display = 'flex';
            if (container) container.style.display = 'none';
            return;
        }

        if (emptyState) emptyState.style.display = 'none';
        if (container) container.style.display = 'flex';
        if (sourceBadge) {
            sourceBadge.style.display = 'inline-block';
            sourceBadge.textContent = data.source === 'gemini_vision_ai'
                ? '✨ Gemini Vision AI'
                : (data.source === 'auto_structure_extractor' ? '⚡ استخراج هيكلي آلي' : '⚡ تفريغ بيداغوجي ذكي');
        }

        var rawTextEl = document.getElementById('cameraScannerRawTranscriptionText');
        if (rawTextEl) {
            rawTextEl.value = data.rawTranscription || data.organizedSummary || '';
        }

        // Render extracted notes list
        var notesListEl = document.getElementById('cameraScannerExtractedNotesList');
        if (notesListEl) {
            notesListEl.innerHTML = '';
            var notesArr = Array.isArray(data.notes) && data.notes.length > 0
                ? data.notes
                : [{ text: data.organizedSummary || data.rawTranscription || '', category: 'pedagogical', sentiment: 'guidance', studentName: '' }];

            var catLabels = {
                pedagogical: '🎓 بيداغوجية',
                behavioral: '⚖️ سلوكية',
                administrative: '🏛️ إدارية'
            };

            notesArr.forEach(function (noteItem, idx) {
                var row = document.createElement('div');
                row.style.cssText = 'background: #ffffff; border: 1px solid #bbf7d0; border-radius: 8px; padding: 7px 10px; display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;';
                var catBadge = catLabels[noteItem.category] || '🎓 بيداغوجية';
                var studentTag = noteItem.studentName ? ' — 👤 ' + noteItem.studentName : ' — 👥 ملاحظة للقسم';

                var leftDiv = document.createElement('div');
                leftDiv.style.cssText = 'flex: 1; min-width: 180px; font-size: 0.78rem; color: #14532d; font-weight: 700; line-height: 1.45;';
                var metaSpan = document.createElement('div');
                metaSpan.style.cssText = 'font-size: 0.69rem; color: #15803d; font-weight: 800; margin-bottom: 2px;';
                metaSpan.textContent = catBadge + studentTag;
                var textSpan = document.createElement('div');
                textSpan.textContent = noteItem.text || '';
                leftDiv.appendChild(metaSpan);
                leftDiv.appendChild(textSpan);

                var useBtn = document.createElement('button');
                useBtn.type = 'button';
                useBtn.textContent = 'إدراج';
                useBtn.style.cssText = 'background: #dcfce7; color: #166534; border: 1px solid #86efac; padding: 3px 9px; border-radius: 6px; font-size: 0.72rem; font-weight: 800; cursor: pointer; white-space: nowrap;';
                useBtn.onclick = function () {
                    window.applySingleExtractedNoteToEditor(idx);
                };

                row.appendChild(leftDiv);
                row.appendChild(useBtn);
                notesListEl.appendChild(row);
            });
        }

        // Render extracted lesson plan with full Axes & Paragraphs hierarchy
        var plan = data.lessonPlan || {};
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        var lessonTitleVal = plan.lessonTitle || data.documentTitle || '';

        var titleInput = document.getElementById('cameraScannerLessonTitleInput');
        if (titleInput) titleInput.value = lessonTitleVal;

        var typeSelect = document.getElementById('cameraScannerSessionTypeSelect');
        if (typeSelect && plan.sessionType) {
            typeSelect.value = plan.sessionType;
        }

        plan.axes = normalizeAxesWithParagraphs(plan.axes || [], lessonTitleVal, className);
        data.lessonPlan = plan;
        renderExtractedAxesTreePreview(plan.axes);

        var summaryInput = document.getElementById('cameraScannerLessonSummaryInput');
        if (summaryInput) {
            summaryInput.value = plan.summaryContent || data.organizedSummary || data.rawTranscription || '';
        }

        var hwInput = document.getElementById('cameraScannerHomeworkInput');
        if (hwInput) {
            var hwText = plan.homework || (data.homeworkItem && data.homeworkItem.title) || '';
            hwInput.value = hwText;
        }
    }

    window.analyzeHandwrittenImageWithGemini = async function () {
        var hintEl = document.getElementById('cameraScannerCustomHintInput');
        var customHint = hintEl ? String(hintEl.value || '').trim() : '';
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        var modeSel = document.getElementById('cameraScannerTargetModeSelect');
        var targetMode = (modeSel && modeSel.value) ? modeSel.value : _activeScannerTargetMode;

        if (!_capturedImageBase64 && !customHint) {
            if (window.notifySafeToast) {
                window.notifySafeToast('يرجى لصق نص الدرس أو رفع ملف درس أو التقاط صورة بالكاميرا أولاً.');
            }
            setScannerStatus('يرجى إدخال نص الدرس أو اختيار صورة أولاً', 'warning');
            return;
        }

        // If user provided structured text without an image, run local automatic hierarchy extraction first
        if (!_capturedImageBase64 && customHint && customHint.split('\n').length >= 2) {
            window.extractLessonStructureAutomaticallyFromInput();
        }

        var analyzeBtn = document.getElementById('btnAnalyzeHandwrittenWithGemini');
        var origBtnText = analyzeBtn ? analyzeBtn.innerHTML : '';
        if (analyzeBtn) {
            analyzeBtn.disabled = true;
            analyzeBtn.innerHTML = '<span>⏳ جاري التحليل واستخراج المحاور والفقرات عبر Gemini AI...</span>';
        }
        setScannerStatus('جاري التحليل البصري والهيكلي عبر Gemini AI...', 'loading');

        try {
            var studentsList = getClassStudentsNamesList(className);
            var response = await fetch('/api/ai/transcribe-handwritten-notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    imageBase64: _capturedImageBase64,
                    mimeType: _capturedMimeType,
                    className: className,
                    targetMode: targetMode,
                    customHint: customHint,
                    studentsList: studentsList
                })
            });

            var result = await response.json();
            if (!response.ok || result.error) {
                throw new Error(result.error || 'تعذر تفريغ الصورة');
            }

            renderScannerResultsInModal(result);
            setScannerStatus('تم التفريغ والتنظيم البيداغوجي بنجاح ✓', 'success');
            if (window.notifySafeToast) {
                window.notifySafeToast('تم تفريغ وتنظيم الملاحظات والجذاذة بنجاح بواسطة Gemini AI!');
            }
        } catch (err) {
            setScannerStatus('تعذر الاتصال، تم تفعيل التفريغ المساند', 'warning');
            if (window.notifySafeToast) {
                window.notifySafeToast(err && err.message ? err.message : 'حدث خطأ أثناء معالجة الصورة.');
            }
        } finally {
            if (analyzeBtn) {
                analyzeBtn.disabled = false;
                analyzeBtn.innerHTML = origBtnText;
            }
        }
    };

    window.insertTranscribedTextIntoActiveNoteEditor = function () {
        var rawTextEl = document.getElementById('cameraScannerRawTranscriptionText');
        var text = rawTextEl ? String(rawTextEl.value || '').trim() : '';
        if (!text && _lastTranscriptionResult) {
            text = _lastTranscriptionResult.rawTranscription || _lastTranscriptionResult.organizedSummary || '';
        }
        if (!text) return;

        var noteTextarea = document.getElementById('newNoteText');
        if (noteTextarea) {
            noteTextarea.value = text;
            if (typeof window.onNewNoteCategoryOrTextChange === 'function') {
                window.onNewNoteCategoryOrTextChange();
            }
        }
        window.closeHandwrittenCameraScannerModal();
        if (typeof window.switchTab === 'function') {
            var notesView = document.getElementById('notesView');
            if (notesView && notesView.style.display === 'none') {
                window.switchTab('notes');
            }
        }
        if (window.notifySafeToast) {
            window.notifySafeToast('تم إدراج النص المفرغ في حقل الملاحظة التربوية.');
        }
    };

    window.applySingleExtractedNoteToEditor = function (noteIndex) {
        if (!_lastTranscriptionResult) return;
        var notesArr = Array.isArray(_lastTranscriptionResult.notes) ? _lastTranscriptionResult.notes : [];
        var item = notesArr[noteIndex];
        if (!item || !item.text) return;

        var noteTextarea = document.getElementById('newNoteText');
        if (noteTextarea) noteTextarea.value = item.text;

        var catSel = document.getElementById('newNoteCategorySelect');
        if (catSel && item.category) catSel.value = item.category;

        var sentSel = document.getElementById('newNoteSentimentSelect');
        if (sentSel && item.sentiment) sentSel.value = item.sentiment;

        if (typeof window.onNewNoteCategoryOrTextChange === 'function') {
            window.onNewNoteCategoryOrTextChange();
        }
        window.closeHandwrittenCameraScannerModal();
        if (window.notifySafeToast) {
            window.notifySafeToast('تم إدراج الملاحظة المصنفة في محرر الملاحظات.');
        }
    };

    window.saveAllExtractedNotesFromScanner = function () {
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        if (!className) {
            if (window.notifySafeToast) window.notifySafeToast('يرجى اختيار القسم أولاً.');
            return 0;
        }

        var rawTextEl = document.getElementById('cameraScannerRawTranscriptionText');
        var rawText = rawTextEl ? String(rawTextEl.value || '').trim() : '';

        var notesToSave = [];
        if (_lastTranscriptionResult && Array.isArray(_lastTranscriptionResult.notes) && _lastTranscriptionResult.notes.length > 0) {
            notesToSave = _lastTranscriptionResult.notes.filter(function (n) { return n && n.text && String(n.text).trim(); });
        } else if (rawText) {
            notesToSave = [{ text: rawText, category: 'pedagogical', sentiment: 'guidance', studentName: '' }];
        }

        if (notesToSave.length === 0) {
            if (window.notifySafeToast) window.notifySafeToast('لا توجد ملاحظات مستخرجة للحفظ.');
            return 0;
        }

        if (!window.db) window.db = { classes: {}, notes: {}, lessonLogs: {}, homeworkAgenda: {} };
        if (!window.db.notes) window.db.notes = {};
        if (!Array.isArray(window.db.notes[className])) window.db.notes[className] = [];

        var students = (window.db.classes && window.db.classes[className])
            ? extractStudentsArrayFromClass(window.db.classes[className])
            : [];
        var nowDate = new Date().toLocaleDateString('ar-MA');
        var baseId = Date.now();

        notesToSave.forEach(function (n, idx) {
            var matchedStudentId = 'all';
            if (n.studentName) {
                var targetName = String(n.studentName).trim();
                var found = students.find(function (s) {
                    return s && s.name && (s.name.indexOf(targetName) !== -1 || targetName.indexOf(s.name) !== -1);
                });
                if (found && found.id !== undefined) {
                    matchedStudentId = String(found.id);
                }
            }
            window.db.notes[className].push({
                id: baseId + idx,
                date: nowDate,
                text: String(n.text).trim(),
                studentId: matchedStudentId,
                category: n.category || 'pedagogical',
                sentiment: n.sentiment || 'guidance',
                followUpStatus: 'done',
                source: 'camera_gemini_ai'
            });
        });

        if (typeof window.saveDB === 'function') window.saveDB();
        var notesClassSel = document.getElementById('notesClassSelect');
        if (notesClassSel && notesClassSel.value !== className) {
            notesClassSel.value = className;
        }
        if (typeof window.renderNotes === 'function') window.renderNotes();

        if (window.notifySafeToast) {
            window.notifySafeToast('تم حفظ ' + notesToSave.length + ' ملاحظة تربوية مفرغة في سجل القسم (' + className + ') بنجاح!');
        }
        return notesToSave.length;
    };

    window.fillLessonLogFormFromScanner = function () {
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();

        var lessonTitle = document.getElementById('cameraScannerLessonTitleInput')?.value?.trim() || '';
        var sessionType = document.getElementById('cameraScannerSessionTypeSelect')?.value || 'cours';
        var summaryContent = document.getElementById('cameraScannerLessonSummaryInput')?.value?.trim() || '';
        var homeworkText = document.getElementById('cameraScannerHomeworkInput')?.value?.trim() || '';

        var llClassSelect = document.getElementById('lessonLogClassSelect');
        if (llClassSelect && className) {
            llClassSelect.value = className;
            if (typeof window.onLessonLogClassSelectChanged === 'function') {
                window.onLessonLogClassSelectChanged(className);
            }
        }

        var llDate = document.getElementById('lessonLogDate');
        if (llDate && !llDate.value) {
            llDate.value = new Date().toISOString().split('T')[0];
        }

        var llNumber = document.getElementById('lessonLogNumber');
        if (llNumber && lessonTitle) {
            llNumber.value = lessonTitle;
            if (typeof window.onLessonLogNumberChanged === 'function') {
                window.onLessonLogNumberChanged(lessonTitle);
            }
        }

        var llType = document.getElementById('lessonLogSessionType');
        if (llType && sessionType) {
            llType.value = sessionType;
            if (typeof window.onLessonLogSessionTypeChanged === 'function') {
                window.onLessonLogSessionTypeChanged(sessionType);
            }
        }

        var planAxes = (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan && Array.isArray(_lastTranscriptionResult.lessonPlan.axes))
            ? _lastTranscriptionResult.lessonPlan.axes
            : [];

        if (planAxes.length > 0 && typeof window.setLessonLogAxesFields === 'function') {
            var formattedAxes = planAxes.map(function (ax) {
                var paras = Array.isArray(ax.paragraphs) && ax.paragraphs.length > 0
                    ? ax.paragraphs.map(function (p) {
                        return {
                            title: p.title || ax.title || 'فقرة الدرس',
                            type: p.type || 'construct',
                            content: p.content || ax.content || ''
                        };
                    })
                    : [
                        {
                            title: ax.title || 'فقرة الدرس',
                            type: 'construct',
                            content: ax.content || ''
                        }
                    ];
                return {
                    title: ax.title || 'محور الحصة',
                    paragraphs: paras
                };
            });
            window.setLessonLogAxesFields(formattedAxes);
        }

        var llSummary = document.getElementById('lessonLogSummary');
        if (llSummary && summaryContent) {
            llSummary.value = summaryContent;
        }

        var llHomework = document.getElementById('lessonLogHomework');
        if (llHomework && homeworkText) {
            llHomework.value = homeworkText;
        }

        if (window.StructuredCahier && typeof window.StructuredCahier.setManualEditorOpen === 'function') {
            window.StructuredCahier.setManualEditorOpen(true);
        }

        window.closeHandwrittenCameraScannerModal();
        if (typeof window.switchTab === 'function') {
            var llView = document.getElementById('lessonLogView');
            if (llView && llView.style.display === 'none') {
                window.switchTab('lessonLog');
            }
        }
        if (window.notifySafeToast) {
            window.notifySafeToast('تم تعبئة جذاذة الحصة في استمارة دفتر النصوص بنجاح!');
        }
    };

    window.saveExtractedLessonPlanDirectly = function () {
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        if (!className) {
            if (window.notifySafeToast) window.notifySafeToast('يرجى اختيار القسم أولاً.');
            return null;
        }

        var lessonTitle = document.getElementById('cameraScannerLessonTitleInput')?.value?.trim() ||
            (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan && _lastTranscriptionResult.lessonPlan.lessonTitle) ||
            'درس مفرغ بالذكاء الاصطناعي';
        var sessionType = document.getElementById('cameraScannerSessionTypeSelect')?.value || 'cours';
        var summaryContent = document.getElementById('cameraScannerLessonSummaryInput')?.value?.trim() ||
            (_lastTranscriptionResult && (_lastTranscriptionResult.rawTranscription || _lastTranscriptionResult.organizedSummary)) ||
            lessonTitle;
        var homeworkText = document.getElementById('cameraScannerHomeworkInput')?.value?.trim() || '';

        if (!window.db) window.db = { classes: {}, notes: {}, lessonLogs: {}, homeworkAgenda: {} };
        if (!window.db.lessonLogs) window.db.lessonLogs = {};
        if (!Array.isArray(window.db.lessonLogs[className])) window.db.lessonLogs[className] = [];

        var planAxes = (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan && Array.isArray(_lastTranscriptionResult.lessonPlan.axes))
            ? _lastTranscriptionResult.lessonPlan.axes
            : [];

        var axesTitles = planAxes.map(function (a) { return a && a.title ? a.title : ''; }).filter(Boolean);
        var todayIso = new Date().toISOString().split('T')[0];

        var newSessionRecord = {
            id: Date.now(),
            date: todayIso,
            sessionNum: String(window.db.lessonLogs[className].length + 1),
            timeSlot: '08:00 - 10:00',
            duration: (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan && _lastTranscriptionResult.lessonPlan.duration) || '2',
            sessionType: sessionType,
            number: lessonTitle,
            title: axesTitles.join(' | ') || lessonTitle,
            axes: planAxes.length > 0 ? planAxes.map(function (ax) {
                var paras = Array.isArray(ax.paragraphs) && ax.paragraphs.length > 0
                    ? ax.paragraphs.map(function (p) {
                        return {
                            title: p.title || ax.title || '',
                            type: p.type || 'construct',
                            content: p.content || ax.content || ''
                        };
                    })
                    : [{ title: ax.title || '', type: 'construct', content: ax.content || '' }];
                return {
                    title: ax.title || 'محور الحصة',
                    paragraphs: paras
                };
            }) : [],
            summary: summaryContent,
            homework: homeworkText,
            homeworkDueDate: '',
            homeworkCompleted: false,
            notes: 'تم مسح وتفريغ الجذاذة عبر الكاميرا و Gemini Vision AI',
            source: 'camera_gemini_ai'
        };

        window.db.lessonLogs[className].push(newSessionRecord);
        if (typeof window.saveDB === 'function') window.saveDB();
        if (typeof window.renderLessonLogs === 'function') window.renderLessonLogs();

        if (window.notifySafeToast) {
            window.notifySafeToast('تم حفظ الجذاذة والحصة مباشرة في دفتر النصوص للقسم (' + className + ')!');
        }
        return newSessionRecord;
    };

    window.saveExtractedHomeworkToAgenda = function () {
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        if (!className) return null;

        var hwText = document.getElementById('cameraScannerHomeworkInput')?.value?.trim() ||
            (_lastTranscriptionResult && _lastTranscriptionResult.homeworkItem && _lastTranscriptionResult.homeworkItem.title) || '';
        if (!hwText) {
            if (window.notifySafeToast) window.notifySafeToast('يرجى إدخال نص الواجب المنزلي أولاً.');
            return null;
        }

        if (!window.db) window.db = { classes: {}, notes: {}, lessonLogs: {}, homeworkAgenda: {} };
        if (!window.db.homeworkAgenda) window.db.homeworkAgenda = {};
        if (!Array.isArray(window.db.homeworkAgenda[className])) window.db.homeworkAgenda[className] = [];

        var lessonTitle = document.getElementById('cameraScannerLessonTitleInput')?.value?.trim() || '';
        var hwItem = {
            id: 'hw_cam_' + Date.now(),
            title: hwText,
            type: (_lastTranscriptionResult && _lastTranscriptionResult.homeworkItem && _lastTranscriptionResult.homeworkItem.type) || 'homework',
            dueDate: (_lastTranscriptionResult && _lastTranscriptionResult.homeworkItem && _lastTranscriptionResult.homeworkItem.dueDate) || new Date().toISOString().split('T')[0],
            topic: lessonTitle,
            createdAt: new Date().toISOString(),
            studentChecks: {}
        };

        window.db.homeworkAgenda[className].unshift(hwItem);
        if (typeof window.saveDB === 'function') window.saveDB();
        if (typeof window.renderHomeworkAgenda === 'function') window.renderHomeworkAgenda();

        if (window.notifySafeToast) {
            window.notifySafeToast('تمت إضافة الواجب المنزلي المستخرج إلى أجندة القسم (' + className + ') بنجاح!');
        }
        return hwItem;
    };
})();
