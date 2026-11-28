/**
 * ============================================================================
 * محرك دفتر النصوص الهيكلي الذكي بدون كتابة (القوائم المنسدلة + وضع العلامة)
 * Structured Zero-Typing Cahier de Textes Engine (Cascading Dropdowns & Checklist Matrix)
 * المسار: /public/structured-cahier-selector.js
 * ============================================================================
 * مستوحى ومطابق للنموذج الرسمي المعتمد لدفتر النصوص (الثانوي التأهيلي — مسار عربي + خيار فرنسية BIOF):
 * - هيكلة رباعية دقيقة: الدرس ← المحور الرئيسي ← الفقرة المرقمة ← عناصر الإنجاز الديداكتيكية
 * - دعم الأجزاء الأربعة الرسمية لدفتر النصوص: انطلاق السنة، الدروس، المراقبة المستمرة، والملحق
 * - طريقتان متكاملتان لتجاوز الكتابة اليدوية:
 *   1) قوائم منسدلة مترابطة + وضع علامة (✓) للتدوين الفوري وحفظ الحصة لقسم أو عدة أقسام متوازية
 *   2) دفتر النصوص الشبكي التفاعلي بوضع العلامة وتاريخ الإنجاز وأسبوع الإنجاز للأقسام المتوازية
 * - طباعة وتصدير PDF مطابق للنموذج الرسمي مع تأشيرات المفتش والمدير/الناظر
 * ============================================================================
 */
(function (window) {
    'use strict';

    function esc(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function slug(str) {
        return String(str || '')
            .trim()
            .toLowerCase()
            .replace(/\s+/g, '_')
            .replace(/[^\w\u0600-\u06FF_-]/g, '')
            .slice(0, 48);
    }

    function detectClassIsBiof(className) {
        const s = String(className || '').trim().toUpperCase();
        if (!s) return false;
        return /(BIOF|TRCS\s*F|TRCS\s*BF|TC\s*SF|PCF|PC\s*F|PC\s*FR|SVT\s*F|SVT\s*FR|SEF|SMF|SM\s*F|FR\b|خ\s*ف|خيار\s*فرنس|فرنسية)/.test(s);
    }

    function computeSchoolWeekNumber(dateStr) {
        if (!dateStr) return 1;
        const d = new Date(dateStr + 'T00:00:00');
        if (isNaN(d.getTime())) return 1;
        const year = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
        const start = new Date(year, 8, 1); // Sept 1
        const diffDays = Math.floor((d.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
        return Math.max(1, Math.min(44, Math.floor(diffDays / 7) + 1));
    }

    function formatShortDate(isoDate) {
        if (!isoDate) return '';
        const parts = String(isoDate).split('-');
        if (parts.length !== 3) return isoDate;
        return `${parts[2]}/${parts[1]}`;
    }

    // =========================================================================
    // 1. قاعدة البيانات الهيكلية الرباعية للدروس (عربي + BIOF فرنسي)
    //    (مستخرجة بدقة من النموذجين المرفقين ومستكملة لكافة دروس الثانوي التأهيلي)
    // =========================================================================

    const STRUCTURED_2BAC_EXP_AR = [
        // -------------------- الأسدس الأول --------------------
        {
            id: '2bac_ar_s1_01',
            semester: 's1',
            order: 1,
            title: 'النهايات و الاتصال',
            frenchTitle: 'Limites et continuité',
            hours: 16,
            axes: [
                {
                    id: 'ax_1',
                    title: 'أنشطة وتذكير',
                    paragraphs: [
                        { id: 'p_1', title: 'تذكير بالنهايات', items: ['نشاط', 'خاصيات', 'تمارين في النهايات'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'الاتصال في نقطة - الاتصال على مجال',
                    paragraphs: [
                        { id: 'p_1', title: '1) الاتصال في نقطة', items: ['نشاط', 'تعريف', 'مثال', 'ملاحظة - تطبيق'] },
                        { id: 'p_2', title: '2) الاتصال على اليمين – الاتصال على اليسار', items: ['تعريف', 'خاصيات', 'تطبيق'] },
                        { id: 'p_3', title: '3) الاتصال على مجال', items: ['تعريف', 'ملاحظة', 'مثال', 'خاصيات', 'تطبيق'] },
                        { id: 'p_4', title: '4) قصور دالة عددية', items: ['تعريف', 'نتيجة ، مثال'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'العمليات على الدوال المتصلة',
                    paragraphs: [
                        { id: 'p_1', title: '1) العمليات الأربع على الدوال المتصلة', items: ['خاصيات', 'مثال', 'تطبيق 1 ، تطبيق 2'] },
                        { id: 'p_2', title: '2) اتصال مركب دالتين', items: ['نشاط', 'خاصية', 'تطبيق', 'نتيجة - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'صورة مجال بدالة متصلة',
                    paragraphs: [
                        { id: 'p_1', title: '1) صورة قطعة – صورة مجال', items: ['خاصية - مقبولة -', 'ملاحظة'] },
                        { id: 'p_2', title: '2) صورة مجال بدالة متصلة ورتيبة قطعا', items: ['خاصية', 'تطبيق'] },
                        { id: 'p_3', title: '3) مبرهنة القيم الوسيطية', items: ['مبرهنة', 'نتائج - تطبيق'] },
                        { id: 'p_4', title: '4) طريقة التفرع الثنائية', items: ['طريقة - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_5',
                    title: 'الدالة العكسية لدالة متصلة ورتيبة قطعا على مجال',
                    paragraphs: [
                        { id: 'p_1', title: 'الدالة العكسية وخاصياتها', items: ['خاصية - تعريف', 'نتائج', 'خاصيات - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_6',
                    title: 'دالة الجذر من الرتبة n',
                    paragraphs: [
                        { id: 'p_1', title: '1) دالة الجذر النوني', items: ['نشاط', 'تعريف', 'ملاحظة', 'خاصيات - نتائج'] },
                        { id: 'p_2', title: '2) العمليات على الجذور', items: ['خاصيات', 'تطبيق'] },
                        { id: 'p_3', title: '3) اتصال ونهاية مركب دالة ودالة الجذر النوني', items: ['خاصيات', 'تطبيق'] },
                        { id: 'p_4', title: '4) القوة الجذرية لعدد حقيقي', items: ['خاصيات', 'ملاحظة', 'تطبيق', 'تمارين'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s1_02',
            semester: 's1',
            order: 2,
            title: 'الاشتقاق – دراسة الدوال',
            frenchTitle: 'Dérivation et étude des fonctions',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'الاشتقاق في نقطة - تذكير',
                    paragraphs: [
                        { id: 'p_1', title: '1) العدد المشتق', items: ['تعريف – التأويل الهندسي', 'تطبيق'] },
                        { id: 'p_2', title: '2) الاشتقاق على اليمين – الاشتقاق على اليسار', items: ['خاصية', 'مبرهنة - تطبيق'] },
                        { id: 'p_3', title: '3) العدد المشتق والتأويل الهندسي - خطاطة', items: ['خطاطة', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'الاشتقاق على مجال – تذكير',
                    paragraphs: [
                        { id: 'p_1', title: '1) الاشتقاق على مجال', items: ['خاصية - تطبيق', 'مشتقة بعض الدوال الاعتيادية – جدول'] },
                        { id: 'p_2', title: '2) العمليات على الدوال المشتقة – تذكير', items: ['جدول العمليات على الدوال المشتقة', 'تطبيق'] },
                        { id: 'p_3', title: '3) مشتقة مركب دالتين', items: ['نشاط – مبرهنة', 'خاصية - تطبيق'] },
                        { id: 'p_4', title: '4) مشتقة الدالة العكسية', items: ['خاصية - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'تغيرات دالة عددية',
                    paragraphs: [
                        { id: 'p_1', title: '1) تغيرات دالة عددية', items: ['مبرهنة', 'ملاحظة – انعدام المشتقة في نقط معزولة', 'تطبيق'] },
                        { id: 'p_2', title: '2) مطاريف دالة', items: ['تعريف - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'الفروع اللانهائية',
                    paragraphs: [
                        { id: 'p_1', title: 'الفروع اللانهائية والمقاربات', items: ['خطاطة الفروع اللانهائية – تذكير', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_5',
                    title: 'نقطة الانعطاف – التقعر والتحدب',
                    paragraphs: [
                        { id: 'p_1', title: '1) نقطة الانعطاف', items: ['تعريف - مبرهنة'] },
                        { id: 'p_2', title: '2) تقعر وتحدب منحنى دالة عددية', items: ['تعريف - مبرهنة - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_6',
                    title: 'محور تماثل – مركز تماثل منحنى دالة عددية',
                    paragraphs: [
                        { id: 'p_1', title: '1) محور تماثل', items: ['مبرهنة - تطبيق'] },
                        { id: 'p_2', title: '2) مركز تماثل منحنى دالة عددية', items: ['مبرهنة - تطبيق', 'تمارين'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s1_03',
            semester: 's1',
            order: 3,
            title: 'المتتاليات العددية',
            frenchTitle: 'Les suites numériques',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'البرهان بالترجع - تذكير',
                    paragraphs: [
                        { id: 'p_1', title: 'مبدأ الترجع', items: ['مبدأ الترجع – تذكير', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'عموميات حول المتتاليات – تذكير',
                    paragraphs: [
                        { id: 'p_1', title: 'رتابة ومحدودية متتالية والمتتاليات الحسابية والهندسية', items: ['نشاط – خلاصة', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'نهاية متتالية',
                    paragraphs: [
                        { id: 'p_1', title: '1) نهاية متتاليات مرجعية', items: ['خاصية - تطبيق'] },
                        { id: 'p_2', title: '2) تقارب متتالية عددية', items: ['تعريف - خاصية'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'مصاديق التقارب',
                    paragraphs: [
                        { id: 'p_1', title: 'مصاديق التقارب والرتابة والمحدودية', items: ['خاصيات - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_5',
                    title: 'نهاية متتاليات خاصة',
                    paragraphs: [
                        { id: 'p_1', title: '1) نهاية المتتالية qⁿ والمتتالية nᵅ', items: ['خاصيات - تطبيق'] },
                        { id: 'p_2', title: '2) نهاية المتتالية u_{n+1} = f(u_n)', items: ['خاصيات – تطبيق', 'تمارين'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s1_04',
            semester: 's1',
            order: 4,
            title: 'الدوال الأصلية',
            frenchTitle: 'Fonctions primitives',
            hours: 6,
            axes: [
                {
                    id: 'ax_1',
                    title: 'الدوال الأصلية لدالة عددية',
                    paragraphs: [
                        { id: 'p_1', title: 'تعريف وخاصيات الدوال الأصلية', items: ['تعريف', 'مثال', 'خاصية 1', 'خاصية 2', 'مثال 2', 'خاصية 3', 'خاصية 4', 'تطبيقات'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'جدول دوال أصلية لدوال اعتيادية',
                    paragraphs: [
                        { id: 'p_1', title: 'الدوال الأصلية الاعتيادية', items: ['خاصيات', 'تطبيقات'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'الدوال الأصلية والعمليات',
                    paragraphs: [
                        { id: 'p_1', title: 'العمليات على الدوال الأصلية', items: ['خاصيات', 'تطبيقات'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s1_05',
            semester: 's1',
            order: 5,
            title: 'الدوال اللوغاريتمية',
            frenchTitle: 'Fonctions logarithmes',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'دالة اللوغاريتم النيبيري',
                    paragraphs: [
                        { id: 'p_1', title: 'تعريف وخاصيات الدالة ln', items: ['نشاط تقديمي', 'تعريف', 'خاصيات', 'ملاحظة', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'دراسة دالة اللوغاريتم النيبيري',
                    paragraphs: [
                        { id: 'p_1', title: '1) جدول تغيرات الدالة ln', items: ['جدول تغيرات ln', 'نتائج'] },
                        { id: 'p_2', title: '2) منحنى الدالة ln', items: ['تمثيل الدالة ln', 'الفروع اللانهائية'] },
                        { id: 'p_3', title: '3) نهايات اعتيادية لدالة ln', items: ['نشاط', 'خاصيات', 'تطبيق'] },
                        { id: 'p_4', title: '4) الاشتقاق', items: ['تعريف', 'مثال', 'خاصيات', 'مثال 2', 'تطبيقات'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'دالة اللوغاريتم للأساس a',
                    paragraphs: [
                        { id: 'p_1', title: '1) دراسة دالة اللوغاريتم للأساس a', items: ['تعريف', 'نتائج', 'خاصية', 'تطبيق'] },
                        { id: 'p_2', title: '2) دالة اللوغاريتم العشري', items: ['تعريف', 'نتائج', 'تطبيق', 'تمارين توليفية'] }
                    ]
                }
            ]
        },
        // -------------------- الأسدس الثاني --------------------
        {
            id: '2bac_ar_s2_01',
            semester: 's2',
            order: 6,
            title: 'الأعداد العقدية',
            frenchTitle: 'Nombres complexes',
            hours: 20,
            axes: [
                {
                    id: 'ax_1',
                    title: 'المجموعة ℂ',
                    paragraphs: [
                        { id: 'p_1', title: 'تعريف المجموعة ℂ', items: ['تعريف', 'مثال'] },
                        { id: 'p_2', title: 'الشكل الجبري لعدد عقدي', items: ['خاصية وتعريف', 'مثال', 'ملاحظة'] },
                        { id: 'p_3', title: 'تساوي عددين عقديين', items: ['خاصية', 'مثال', 'تمرين'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'التمثيل الهندسي لعدد عقدي',
                    paragraphs: [
                        { id: 'p_1', title: 'التمثيل الهندسي واللحق', items: ['تعريف', 'مثال', 'ملاحظة'] },
                        { id: 'p_2', title: 'لحق متجهة', items: ['تعريف', 'خاصية', 'مثال'] },
                        { id: 'p_3', title: 'لحق منتصف قطعة', items: ['خاصية', 'مثال', 'تمرين'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'العمليات على الأعداد العقدية',
                    paragraphs: [
                        {
                            id: 'p_1',
                            title: 'خاصيات العمليات الجبرية والتأويل الهندسي',
                            items: [
                                'مجموع وجداء عددين عقديين',
                                'مقلوب عدد عقدي غير منعدم - خارج عددين عقديين',
                                'ملاحظة',
                                'التأويل الهندسي لمجموع عددين عقديين',
                                'التأويل الهندسي لضرب عدد حقيقي في عدد عقدي'
                            ]
                        },
                        { id: 'p_2', title: 'تطبيقات هندسية للأعداد العقدية', items: ['خاصيات', 'ملاحظة', 'مثال', 'تطبيق'] },
                        { id: 'p_3', title: 'مرافق عدد عقدي', items: ['تعريف', 'مثال', 'خاصيات', 'تطبيق'] },
                        { id: 'p_4', title: 'معيار عدد عقدي', items: ['تعريف', 'مثال', 'خاصيات', 'ملاحظة', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'الشكل المثلثي لعدد عقدي',
                    paragraphs: [
                        { id: 'p_1', title: 'عمدة عدد عقدي', items: ['تعريف', 'خاصية', 'مثال', 'خاصيات'] },
                        { id: 'p_2', title: 'الشكل المثلثي لعدد عقدي غير منعدم', items: ['تعريف', 'خاصية', 'مثال'] },
                        { id: 'p_3', title: 'تساوي عددين عقديين ممثلين بشكلهما المثلثي', items: ['خاصية', 'مثال'] },
                        { id: 'p_4', title: 'العلاقة بين الشكل الجبري والشكل المثلثي لعدد عقدي', items: ['خاصية', 'مثال', 'نتائج', 'تطبيق', 'صيغة موافر: مثال'] },
                        { id: 'p_5', title: 'زاوية متجهتين وعمدة خارج لحقيهما', items: ['خاصية', 'نتائج', 'مثال', 'نتيجة - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_5',
                    title: 'حل المعادلات من الدرجة الثانية في ℂ',
                    paragraphs: [
                        { id: 'p_1', title: 'حل المعادلة z² = a', items: ['خاصية', 'مثال'] },
                        { id: 'p_2', title: 'حل المعادلة az² + bz + c = 0', items: ['تعريف', 'خاصية', 'مثال', 'نتائج', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_6',
                    title: 'الترميز الأسي لعدد عقدي غير منعدم',
                    paragraphs: [
                        { id: 'p_1', title: 'الترميز الأسي والعمليات', items: ['تعريف', 'خاصيات', 'مثال'] },
                        { id: 'p_2', title: 'صيغتا أولير', items: ['خاصية', 'مثال', 'ملاحظة'] },
                        { id: 'p_3', title: 'صيغة موافر والإخطاط', items: ['خاصية', 'تطبيق: الإخطاط'] }
                    ]
                },
                {
                    id: 'ax_7',
                    title: 'الصيغة العقدية للتحويلات الاعتيادية في المستوى',
                    paragraphs: [
                        { id: 'p_1', title: 'الإزاحة', items: ['خاصية', 'مثال'] },
                        { id: 'p_2', title: 'التحاكي', items: ['خاصية', 'مثال'] },
                        { id: 'p_3', title: 'الدوران', items: ['خاصية', 'مثال', 'تمارين توليفية'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s2_02',
            semester: 's2',
            order: 7,
            title: 'الدوال الأسية',
            frenchTitle: 'Fonctions exponentielles',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'الدالة الأسية النيبيرية exp',
                    paragraphs: [
                        { id: 'p_1', title: '1) تعريف وخاصيات جبرية', items: ['نشاط تقديمي', 'تعريف', 'خاصيات', 'مثال', 'تطبيق'] },
                        { id: 'p_2', title: '2) المعادلات والمتراجحات الأسية', items: ['خاصية', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'دراسة الدالة الأسية النيبيرية',
                    paragraphs: [
                        { id: 'p_1', title: '1) النهايات الأساسية والتزايد المقارن', items: ['خاصيات', 'مثال', 'تطبيق'] },
                        { id: 'p_2', title: '2) الاشتقاق والدوال الأصلية', items: ['خاصية', 'جدول تغيرات والمنحنى', 'تطبيقات'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'الدالة الأسية للأساس a',
                    paragraphs: [
                        { id: 'p_1', title: 'تعريف وخاصيات الدالة x ↦ aˣ', items: ['تعريف', 'خاصيات', 'تطبيق', 'تمارين توليفية'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s2_03',
            semester: 's2',
            order: 8,
            title: 'المعادلات التفاضلية',
            frenchTitle: 'Équations différentielles',
            hours: 6,
            axes: [
                {
                    id: 'ax_1',
                    title: 'المعادلة التفاضلية من الرتبة الأولى y\' = ay + b',
                    paragraphs: [
                        { id: 'p_1', title: 'الحل العام والحل الخاص بشرط بدئي', items: ['تعريف', 'خاصية', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'المعادلة التفاضلية من الرتبة الثانية y\'\' + ay\' + by = 0',
                    paragraphs: [
                        { id: 'p_1', title: 'المعادلة المميزة والحل العام حسب إشارة Δ', items: ['تعريف', 'مبرهنة', 'مثال', 'تطبيق', 'تمارين'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s2_04',
            semester: 's2',
            order: 9,
            title: 'الحساب التكاملي',
            frenchTitle: 'Calcul intégral',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'تكامل دالة متصلة على قطعة',
                    paragraphs: [
                        { id: 'p_1', title: '1) تعريف وتأويل هندسي', items: ['نشاط', 'تعريف', 'مثال', 'تطبيق'] },
                        { id: 'p_2', title: '2) خاصيات التكامل (علاقة شال، الخطانية، الترتيب، القيمة المتوسطة)', items: ['خاصيات', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'تقنيات حساب التكامل',
                    paragraphs: [
                        { id: 'p_1', title: 'المكاملة بالأجزاء', items: ['خاصية', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'تطبيقات الحساب التكاملي',
                    paragraphs: [
                        { id: 'p_1', title: '1) حساب المساحات', items: ['خاصية', 'مثال', 'تطبيق'] },
                        { id: 'p_2', title: '2) حساب الحجوم (مجسم دوراني)', items: ['خاصية', 'تطبيق', 'تمارين توليفية'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s2_05',
            semester: 's2',
            order: 10,
            title: 'الهندسة الفضائية (الجداء السلمي والجداء المتجهي)',
            frenchTitle: 'Géométrie dans l\'espace',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'الجداء السلمي في الفضاء وتطبيقاته',
                    paragraphs: [
                        { id: 'p_1', title: '1) الصيغة التحليلية للجداء السلمي والتعامد', items: ['تذكير - خاصيات', 'تطبيق'] },
                        { id: 'p_2', title: '2) معادلة مستوى ومسافة نقطة عن مستوى', items: ['خاصية', 'مثال', 'تطبيق'] },
                        { id: 'p_3', title: '3) دراسة الفلكة (الأوضاع النسبية مع مستوى ومستقيم)', items: ['تعريف', 'خاصيات', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'الجداء المتجهي في الفضاء وتطبيقاته',
                    paragraphs: [
                        { id: 'p_1', title: '1) تعريف وتعبير تحليلي للجداء المتجهي u ∧ v', items: ['تعريف', 'خاصيات', 'مثال', 'تطبيق'] },
                        { id: 'p_2', title: '2) تطبيقات: مساحة مثلث، معادلة مستوى، مسافة نقطة عن مستقيم', items: ['خاصيات', 'تطبيق', 'تمارين توليفية'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s2_06',
            semester: 's2',
            order: 11,
            title: 'حساب الاحتمالات',
            frenchTitle: 'Calcul des probabilités',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'تذكير بالتعداد',
                    paragraphs: [
                        { id: 'p_1', title: 'المبدأ الأساسي للتعداد وأنماط السحب (nᵖ، Aₙᵖ، Cₙᵖ)', items: ['تذكير - خطاطة', 'أمثلة', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'احتمال حدث',
                    paragraphs: [
                        { id: 'p_1', title: '1) مصطلحات وفرضية تساوي الاحتمالات', items: ['تعريف', 'خاصيات', 'تطبيق'] },
                        { id: 'p_2', title: '2) الاحتمال الشرطي، شجرة الاحتمالات، واستقلالية حدثين', items: ['تعريف', 'خاصيات', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'المتغيرات العشوائية والقانون الحدي',
                    paragraphs: [
                        { id: 'p_1', title: '1) قانون الاحتمال، الأمل الرياضي، المغايرة والانحراف الطرازي', items: ['تعريف', 'خاصيات', 'تطبيق'] },
                        { id: 'p_2', title: '2) تكرار تجربة والقانون الحدي (ثنائي الحدين)', items: ['خاصية', 'مثال', 'تطبيق', 'تمارين توليفية'] }
                    ]
                }
            ]
        }
    ];

    // النسخة الفرنسية (BIOF) للثانية باكالوريا علوم تجريبية
    const STRUCTURED_2BAC_EXP_FR = [
        {
            id: '2bac_fr_s1_01',
            semester: 's1',
            order: 1,
            title: 'Limites et continuité',
            arabicTitle: 'النهايات و الاتصال',
            hours: 16,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Activités et rappels sur les limites',
                    paragraphs: [
                        { id: 'p_1', title: 'Rappels sur les limites', items: ['Activité', 'Propriétés', 'Exercices sur les limites'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Continuité en un point — Continuité sur un intervalle',
                    paragraphs: [
                        { id: 'p_1', title: '1) Continuité en un point', items: ['Activité', 'Définition', 'Exemple', 'Remarque - Application'] },
                        { id: 'p_2', title: '2) Continuité à droite et à gauche', items: ['Définition', 'Propriétés', 'Application'] },
                        { id: 'p_3', title: '3) Continuité sur un intervalle', items: ['Définition', 'Remarque', 'Exemple', 'Propriétés', 'Application'] },
                        { id: 'p_4', title: '4) Restriction d\'une fonction numérique', items: ['Définition', 'Conséquence - Exemple'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Opérations sur les fonctions continues',
                    paragraphs: [
                        { id: 'p_1', title: '1) Opérations usuelles sur les fonctions continues', items: ['Propriétés', 'Exemple', 'Application 1 - Application 2'] },
                        { id: 'p_2', title: '2) Continuité de la composée de deux fonctions', items: ['Activité', 'Propriété', 'Application', 'Conséquence - Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Image d\'un intervalle par une fonction continue',
                    paragraphs: [
                        { id: 'p_1', title: '1) Image d\'un segment — Image d\'un intervalle', items: ['Propriété admise', 'Remarque'] },
                        { id: 'p_2', title: '2) Image d\'un intervalle par une fonction continue et strictement monotone', items: ['Propriété', 'Application'] },
                        { id: 'p_3', title: '3) Théorème des valeurs intermédiaires (TVI)', items: ['Théorème', 'Conséquences - Application'] },
                        { id: 'p_4', title: '4) Méthode de dichotomie', items: ['Méthode - Application'] }
                    ]
                },
                {
                    id: 'ax_5',
                    title: 'Fonction réciproque d\'une fonction continue et strictement monotone',
                    paragraphs: [
                        { id: 'p_1', title: 'Existence et propriétés de f⁻¹', items: ['Théorème - Définition', 'Conséquences', 'Propriétés - Application'] }
                    ]
                },
                {
                    id: 'ax_6',
                    title: 'Fonction racine n-ième et puissances rationnelles',
                    paragraphs: [
                        { id: 'p_1', title: '1) Fonction racine n-ième', items: ['Activité', 'Définition', 'Remarque', 'Propriétés - Conséquences'] },
                        { id: 'p_2', title: '2) Opérations sur les racines n-ièmes', items: ['Propriétés', 'Application'] },
                        { id: 'p_3', title: '3) Continuité et limite de ⁿ√(u(x))', items: ['Propriétés', 'Application'] },
                        { id: 'p_4', title: '4) Puissance rationnelle d\'un réel strictement positif', items: ['Propriétés', 'Remarque', 'Application', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s1_02',
            semester: 's1',
            order: 2,
            title: 'Dérivation et étude des fonctions',
            arabicTitle: 'الاشتقاق – دراسة الدوال',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Dérivabilité en un point — Rappels',
                    paragraphs: [
                        { id: 'p_1', title: '1) Nombre dérivé et interprétation géométrique', items: ['Définition - Interprétation géométrique', 'Application'] },
                        { id: 'p_2', title: '2) Dérivabilité à droite et à gauche', items: ['Propriété', 'Théorème - Application'] },
                        { id: 'p_3', title: '3) Tableau récapitulatif des tangentes', items: ['Schéma', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Dérivabilité sur un intervalle',
                    paragraphs: [
                        { id: 'p_1', title: '1) Dérivées des fonctions usuelles', items: ['Propriété - Application', 'Tableau des dérivées usuelles'] },
                        { id: 'p_2', title: '2) Opérations sur les fonctions dérivables', items: ['Tableau des opérations', 'Application'] },
                        { id: 'p_3', title: '3) Dérivée de la composée de deux fonctions', items: ['Activité - Théorème', 'Propriété - Application'] },
                        { id: 'p_4', title: '4) Dérivée de la fonction réciproque f⁻¹', items: ['Propriété - Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Variations d\'une fonction et extremums',
                    paragraphs: [
                        { id: 'p_1', title: '1) Sens de variation', items: ['Théorème', 'Remarque', 'Application'] },
                        { id: 'p_2', title: '2) Extremums d\'une fonction', items: ['Définition - Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Branches infinies, concavité et symétrie',
                    paragraphs: [
                        { id: 'p_1', title: '1) Branches infinies', items: ['Schéma récapitulatif', 'Application'] },
                        { id: 'p_2', title: '2) Concavité, convexité et points d\'inflexion', items: ['Définition - Théorème', 'Application'] },
                        { id: 'p_3', title: '3) Axe et centre de symétrie', items: ['Théorème - Application', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s1_03',
            semester: 's1',
            order: 3,
            title: 'Les suites numériques',
            arabicTitle: 'المتتاليات العددية',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Raisonnement par récurrence et généralités (Rappels)',
                    paragraphs: [
                        { id: 'p_1', title: 'Rappels : récurrence, monotonie et suites usuelles', items: ['Principe de récurrence - Application', 'Activité - Résumé', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Limite et convergence d\'une suite',
                    paragraphs: [
                        { id: 'p_1', title: '1) Limites de suites de référence', items: ['Propriété - Application'] },
                        { id: 'p_2', title: '2) Convergence et critères de convergence', items: ['Définition - Propriétés', 'Théorèmes de comparaison', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Suites particulières',
                    paragraphs: [
                        { id: 'p_1', title: '1) Limites de qⁿ et nᵅ', items: ['Propriétés - Application'] },
                        { id: 'p_2', title: '2) Suite récurrente u_{n+1} = f(u_n)', items: ['Propriétés - Application', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s1_04',
            semester: 's1',
            order: 4,
            title: 'Fonctions primitives',
            arabicTitle: 'الدوال الأصلية',
            hours: 6,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Primitives d\'une fonction continue',
                    paragraphs: [
                        { id: 'p_1', title: 'Définition, existence et opérations', items: ['Définition', 'Exemple', 'Propriétés', 'Tableau des primitives usuelles', 'Applications'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s1_05',
            semester: 's1',
            order: 5,
            title: 'Fonctions logarithmes',
            arabicTitle: 'الدوال اللوغاريتمية',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Fonction logarithme népérien (ln)',
                    paragraphs: [
                        { id: 'p_1', title: 'Définition et propriétés algébriques', items: ['Activité introductive', 'Définition', 'Propriétés', 'Remarque', 'Exemple', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Étude de la fonction ln',
                    paragraphs: [
                        { id: 'p_1', title: '1) Variations et courbe de ln', items: ['Tableau de variations', 'Courbe représentative et branches infinies'] },
                        { id: 'p_2', title: '2) Limites usuelles de ln', items: ['Activité', 'Propriétés', 'Application'] },
                        { id: 'p_3', title: '3) Dérivation de ln(|u(x)|) et primitives', items: ['Propriétés', 'Exemple', 'Applications'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Logarithme de base a et logarithme décimal',
                    paragraphs: [
                        { id: 'p_1', title: '1) Fonction log_a', items: ['Définition', 'Conséquences', 'Application'] },
                        { id: 'p_2', title: '2) Logarithme décimal log', items: ['Définition', 'Application', 'Exercices de synthèse'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s2_01',
            semester: 's2',
            order: 6,
            title: 'Nombres complexes',
            arabicTitle: 'الأعداد العقدية',
            hours: 20,
            axes: [
                {
                    id: 'ax_1',
                    title: 'L\'ensemble ℂ et forme algébrique',
                    paragraphs: [
                        { id: 'p_1', title: '1) Ensemble ℂ et écriture algébrique', items: ['Définition', 'Exemple', 'Égalité de deux complexes', 'Application'] },
                        { id: 'p_2', title: '2) Représentation géométrique et affixe', items: ['Définition', 'Affixe d\'un vecteur et d\'un milieu', 'Application'] },
                        { id: 'p_3', title: '3) Opérations, conjugué et module', items: ['Propriétés des opérations', 'Conjugué d\'un complexe', 'Module et distance', 'Applications géométriques'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Forme trigonométrique et notation exponentielle',
                    paragraphs: [
                        { id: 'p_1', title: '1) Argument et forme trigonométrique', items: ['Définition', 'Propriétés', 'Exemple', 'Application'] },
                        { id: 'p_2', title: '2) Angle orienté de deux vecteurs', items: ['Propriété', 'Conséquences', 'Application'] },
                        { id: 'p_3', title: '3) Notation exponentielle, Moivre et Euler', items: ['Définition', 'Formules d\'Euler', 'Formule de Moivre', 'Application : Linéarisation'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Équations du 2nd degré et transformations usuelles',
                    paragraphs: [
                        { id: 'p_1', title: '1) Résolution de az² + bz + c = 0 dans ℂ', items: ['Propriété', 'Exemple', 'Application'] },
                        { id: 'p_2', title: '2) Écriture complexe : Translation, Homothétie, Rotation', items: ['Translation', 'Homothétie', 'Rotation', 'Exercices de synthèse'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s2_02',
            semester: 's2',
            order: 7,
            title: 'Fonctions exponentielles',
            arabicTitle: 'الدوال الأسية',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Fonction exponentielle népérienne (exp)',
                    paragraphs: [
                        { id: 'p_1', title: '1) Définition et propriétés algébriques', items: ['Activité', 'Définition', 'Propriétés', 'Application'] },
                        { id: 'p_2', title: '2) Limites usuelles, dérivation et étude', items: ['Limites usuelles', 'Dérivée et primitives', 'Étude et courbe', 'Application'] },
                        { id: 'p_3', title: '3) Exponentielle de base a', items: ['Définition', 'Propriétés', 'Exercices de synthèse'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s2_03',
            semester: 's2',
            order: 8,
            title: 'Équations différentielles',
            arabicTitle: 'المعادلات التفاضلية',
            hours: 6,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Équations différentielles du 1er et 2nd ordre',
                    paragraphs: [
                        { id: 'p_1', title: '1) Équation y\' = ay + b', items: ['Définition', 'Propriété', 'Application'] },
                        { id: 'p_2', title: '2) Équation y\'\' + ay\' + by = 0', items: ['Équation caractéristique', 'Théorème', 'Application', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s2_04',
            semester: 's2',
            order: 9,
            title: 'Calcul intégral',
            arabicTitle: 'الحساب التكاملي',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Intégrale d\'une fonction continue',
                    paragraphs: [
                        { id: 'p_1', title: '1) Définition et propriétés', items: ['Définition', 'Relation de Chasles et linéarité', 'Intégrale et ordre', 'Valeur moyenne', 'Application'] },
                        { id: 'p_2', title: '2) Intégration par parties', items: ['Propriété', 'Exemple', 'Application'] },
                        { id: 'p_3', title: '3) Calcul d\'aires et de volumes', items: ['Aire d\'un domaine plan', 'Volume d\'un solide de révolution', 'Exercices de synthèse'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s2_05',
            semester: 's2',
            order: 10,
            title: 'Géométrie dans l\'espace (Produit scalaire et vectoriel)',
            arabicTitle: 'الهندسة الفضائية',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Produit scalaire et étude de la sphère',
                    paragraphs: [
                        { id: 'p_1', title: '1) Expression analytique, plan et distance', items: ['Propriétés', 'Équation d\'un plan', 'Distance point-plan', 'Application'] },
                        { id: 'p_2', title: '2) Étude analytique de la sphère', items: ['Définition', 'Intersection sphère-plan / sphère-droite', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Produit vectoriel dans l\'espace',
                    paragraphs: [
                        { id: 'p_1', title: 'Définition, coordonnées et applications', items: ['Définition', 'Expression analytique', 'Aire d\'un triangle et distance point-droite', 'Exercices de synthèse'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s2_06',
            semester: 's2',
            order: 11,
            title: 'Calcul des probabilités',
            arabicTitle: 'حساب الاحتمالات',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Dénombrement et probabilité d\'un événement',
                    paragraphs: [
                        { id: 'p_1', title: '1) Rappels de dénombrement (nᵖ, Aₙᵖ, Cₙᵖ)', items: ['Rappel - Schéma', 'Application'] },
                        { id: 'p_2', title: '2) Probabilité, conditionnement et indépendance', items: ['Définition', 'Équiprobabilité', 'Probabilité conditionnelle', 'Arbre pondéré et indépendance', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Variables aléatoires et loi binomiale',
                    paragraphs: [
                        { id: 'p_1', title: 'Loi de probabilité, espérance, variance et loi binomiale', items: ['Définition', 'E(X), V(X), σ(X)', 'Loi binomiale', 'Exercices de synthèse'] }
                    ]
                }
            ]
        }
    ];

    // النسخة الفرنسية (BIOF) للجذع المشترك العلمي — مطابقة حرفياً لصفحات 35–56 من الملف المرفق الثاني!
    const STRUCTURED_TCS_FR = [
        {
            id: 'tcs_fr_s1_01',
            semester: 's1',
            order: 1,
            title: 'Ensemble des nombres entiers Naturels ℕ — Notions d\'Arithmétique',
            arabicTitle: 'الحسابيات في المجموعة IN',
            hours: 7,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Notation et vocabulaires — Diviseurs et multiples dans ℕ',
                    paragraphs: [
                        { id: 'p_1', title: '1. Division Euclidienne', items: ['Notation et vocabulaires', 'Définition', 'Exemple'] },
                        { id: 'p_2', title: '2. Les Diviseurs et les Multiples dans ℕ', items: ['Définition', 'Remarque', 'Exemple'] },
                        { id: 'p_3', title: '3. Critères de divisibilité', items: ['Propriété', 'Exemple'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Les nombres pairs et impairs — La parité',
                    paragraphs: [
                        { id: 'p_1', title: 'Parité d\'un entier naturel', items: ['Activité', 'Définition', 'Exemple', 'Application', 'Remarque'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Les nombres premiers',
                    paragraphs: [
                        { id: 'p_1', title: '1. Nombres premiers', items: ['Définition', 'Exemple', 'Remarque'] },
                        { id: 'p_2', title: '2. Décomposition en produit de facteurs premiers', items: ['Exemple', 'Théorème', 'Remarque', 'Méthode', 'Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Le PGCD et Le PPCM',
                    paragraphs: [
                        { id: 'p_1', title: '1. Le plus grand commun diviseur PGCD', items: ['Définition', 'Propriété', 'Exemple', 'Théorème', 'Application'] },
                        { id: 'p_2', title: '2. Le plus petit commun multiple PPCM', items: ['Définition', 'Exemple', 'Propriété', 'Théorème', 'Application', 'Exercice'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_02',
            semester: 's1',
            order: 2,
            title: 'Calcul vectoriel',
            arabicTitle: 'الحساب المتجهي في المستوى',
            hours: 7,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Égalité de deux vecteurs — Somme de deux vecteurs',
                    paragraphs: [
                        { id: 'p_1', title: 'Égalité et somme de vecteurs (Relation de Chasles)', items: ['Activité', 'Propriété', 'Exemple', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Multiplication d\'un vecteur par un nombre réel',
                    paragraphs: [
                        { id: 'p_1', title: 'Produit d\'un vecteur par un réel', items: ['Activité', 'Définition', 'Application', 'Propriété', 'Exemple - Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Colinéarité de deux vecteurs — Alignement de trois points',
                    paragraphs: [
                        { id: 'p_1', title: 'Colinéarité et alignement', items: ['Activité', 'Définition et propriété', 'Exemple', 'Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Milieu d\'un segment',
                    paragraphs: [
                        { id: 'p_1', title: 'Caractérisation vectorielle du milieu', items: ['Propriétés', 'Exercice'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_03',
            semester: 's1',
            order: 3,
            title: 'La projection dans le plan',
            arabicTitle: 'الإسقاط في المستوى',
            hours: 5,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Projection sur une droite',
                    paragraphs: [
                        { id: 'p_1', title: '1. Projection sur une droite parallèlement à une droite', items: ['Activité', 'Définition', 'Remarque'] },
                        { id: 'p_2', title: '2. Cas particulier : projection orthogonale', items: ['Définition', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Théorème de Thalès',
                    paragraphs: [
                        { id: 'p_1', title: '1. Théorème de Thalès direct', items: ['Propriétés', 'Application'] },
                        { id: 'p_2', title: '2. Réciproque du théorème de Thalès', items: ['Propriétés', 'Exemples'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Conservation du coefficient de colinéarité',
                    paragraphs: [
                        { id: 'p_1', title: 'Conservation par projection', items: ['Propriétés', 'Application', 'Exercice'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_04',
            semester: 's1',
            order: 4,
            title: 'Ensemble des nombres réels et sous-ensembles',
            arabicTitle: 'المجموعات IR و Q و D و Z و IN',
            hours: 8,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Les ensembles des nombres ℕ ; ℤ ; ID ; ℚ et ℝ',
                    paragraphs: [
                        { id: 'p_1', title: '1. L\'ensemble des entiers naturels ℕ', items: ['Activité', 'Définition', 'Notation'] },
                        { id: 'p_2', title: '2. L\'ensemble des entiers relatifs ℤ', items: ['Définition', 'Remarque'] },
                        { id: 'p_3', title: '3. L\'ensemble des décimaux ID', items: ['Définition', 'Exemples'] },
                        { id: 'p_4', title: '4. L\'ensemble des rationnels ℚ', items: ['Définition', 'Exemple'] },
                        { id: 'p_5', title: '5. L\'ensemble des réels ℝ et la droite graduée', items: ['Définition', 'Remarque', 'La droite graduée', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Opérations dans ℝ — Puissances — Racines — Identités remarquables',
                    paragraphs: [
                        { id: 'p_1', title: '1. Opérations dans ℝ', items: ['Propriétés', 'Application'] },
                        { id: 'p_2', title: '2. Les Puissances et notation scientifique', items: ['Propriétés', 'Application', 'Puissances de 10 - Définition', 'Notation scientifique'] },
                        { id: 'p_3', title: '3. Racine carrée d\'un nombre positif', items: ['Définition', 'Exemple', 'Propriété et opérations sur les racines carrées', 'Application'] },
                        { id: 'p_4', title: '4. Les identités remarquables', items: ['Application 1', 'Application 2', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_05',
            semester: 's1',
            order: 5,
            title: 'L\'Ordre dans ℝ',
            arabicTitle: 'الترتيب في المجموعة IR',
            hours: 8,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Ordre et opérations',
                    paragraphs: [
                        { id: 'p_1', title: '1. Ordre dans ℝ', items: ['Activité', 'Définition', 'Propriétés', 'Application', 'Exemples'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Les intervalles de ℝ',
                    paragraphs: [
                        { id: 'p_1', title: '1. Intervalles bornés et non bornés', items: ['Intervalles bornés', 'Intervalles non bornés', 'Remarques', 'Application'] },
                        { id: 'p_2', title: '2. Intersection et réunion de deux intervalles', items: ['Définition', 'Exemples', 'Application'] },
                        { id: 'p_3', title: '3. Amplitude, centre et rayon d\'un intervalle', items: ['Définition', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'La Valeur absolue',
                    paragraphs: [
                        { id: 'p_1', title: '1. La valeur absolue', items: ['Activité', 'Définition', 'Remarques', 'Exemples'] },
                        { id: 'p_2', title: '2. Distance entre deux réels', items: ['Définition', 'Propriétés', 'Application'] },
                        { id: 'p_3', title: '3. Valeur absolue et intervalles', items: ['Propriétés', 'Exemples', 'Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Approximations — Approximations décimales',
                    paragraphs: [
                        { id: 'p_1', title: '1. Approximation par excès — Approximation par défaut', items: ['Définition', 'Exemples'] },
                        { id: 'p_2', title: '2. Valeur approchée', items: ['Définition', 'Exemples', 'Remarque'] },
                        { id: 'p_3', title: '3. Approximation décimale', items: ['Définition', 'Exemples', 'Application', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_06',
            semester: 's1',
            order: 6,
            title: 'La droite dans le plan',
            arabicTitle: 'المستقيم في المستوى',
            hours: 10,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Repère du plan — Coordonnées d\'un point et d\'un vecteur',
                    paragraphs: [
                        { id: 'p_1', title: '1) Repère du plan', items: ['Définition'] },
                        {
                            id: 'p_2',
                            title: '2) Coordonnées d\'un point — Coordonnées d\'un vecteur',
                            items: [
                                'Activité',
                                'Définition et propriété',
                                'Multiplication d\'un vecteur par un scalaire',
                                'Coordonnées d\'une somme de deux vecteurs',
                                'Coordonnées du milieu et distance entre deux points',
                                'Égalité de deux vecteurs',
                                'Application'
                            ]
                        }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Colinéarité de deux vecteurs',
                    paragraphs: [
                        { id: 'p_1', title: '1) Déterminant de deux vecteurs', items: ['Définition - Exemple', 'Remarque'] },
                        { id: 'p_2', title: '2) Colinéarité de deux vecteurs', items: ['Propriété', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Droite définie par un point et un vecteur',
                    paragraphs: [
                        { id: 'p_1', title: '1. Vecteur directeur d\'une droite', items: ['Définition', 'Remarque - Exemple'] },
                        { id: 'p_2', title: '2. Équation cartésienne d\'une droite', items: ['Activité - Définition', 'Remarque - Propriété', 'Exemple - Application'] },
                        { id: 'p_3', title: '3. Représentation paramétrique d\'une droite', items: ['Activité - Définition', 'Remarque - Application'] },
                        { id: 'p_4', title: '4. Équation réduite et coefficient directeur', items: ['Propriété - Exemple'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Positions relatives et droites particulières',
                    paragraphs: [
                        { id: 'p_1', title: '1. Positions relatives de deux droites', items: ['Propriété - Exemple'] },
                        { id: 'p_2', title: '2. Droites particulières : parallèles à (OX) ou (OY)', items: ['Propriété', 'Exercice'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_07',
            semester: 's1',
            order: 7,
            title: 'Les polynômes',
            arabicTitle: 'الحدوديات',
            hours: 6,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Définition d\'un polynôme',
                    paragraphs: [
                        { id: 'p_1', title: 'Notion et degré d\'un polynôme', items: ['Activité', 'Définition - Exemple', 'Remarque', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Les opérations sur les polynômes',
                    paragraphs: [
                        { id: 'p_1', title: '1. Égalité de deux polynômes', items: ['Propriétés', 'Application'] },
                        { id: 'p_2', title: '2. Somme de deux polynômes', items: ['Définition', 'Exemple', 'Propriétés'] },
                        { id: 'p_3', title: '3. Produit de deux polynômes', items: ['Définition', 'Exemple', 'Propriétés', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'La division par (x - α)',
                    paragraphs: [
                        { id: 'p_1', title: '1. Division euclidienne par (x - α)', items: ['Définition et Propriétés', 'Exemple', 'Remarque et Application'] },
                        { id: 'p_2', title: '2. Racine d\'un polynôme', items: ['Définition', 'Application'] },
                        { id: 'p_3', title: '3. La divisibilité par (x - α)', items: ['Définition', 'Exercice'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_08',
            semester: 's1',
            order: 8,
            title: 'Les équations, les inéquations et les systèmes',
            arabicTitle: 'المعادلات والمتراجحات والنظمات',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Équations et inéquations du premier degré à une inconnue',
                    paragraphs: [
                        { id: 'p_1', title: '1. Équations du premier degré — Rappel', items: ['Activité', 'Définition', 'Exemple', 'Application'] },
                        { id: 'p_2', title: '2. Inéquations du premier degré — Signe du binôme ax + b', items: ['Activité', 'Définition - Exemple', 'Tableau de signe', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Équation du second degré à une inconnue',
                    paragraphs: [
                        { id: 'p_1', title: '1. Définition et forme canonique du trinôme ax² + bx + c', items: ['Définition - Exemple', 'Forme canonique - Activité', 'Propriété', 'Application'] },
                        { id: 'p_2', title: '2. Résolution par le discriminant Δ', items: ['Définition du discriminant - Exemple', 'Ensemble des solutions - Propriété', 'Application'] },
                        { id: 'p_3', title: '3. Somme et produit des solutions', items: ['Propriété', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Factorisation et signe du trinôme ax² + bx + c',
                    paragraphs: [
                        { id: 'p_1', title: '1. Factorisation du trinôme', items: ['Propriété', 'Application'] },
                        { id: 'p_2', title: '2. Signe du trinôme ax² + bx + c', items: ['Propriété', 'Exemple', 'Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Système de deux équations du premier degré à deux inconnues',
                    paragraphs: [
                        { id: 'p_1', title: '1. Équation du 1er degré à deux inconnues', items: ['Définition', 'Exemple'] },
                        { id: 'p_2', title: '2. Système de deux équations — Méthode de Cramer', items: ['Activité', 'Propriété', 'Application'] }
                    ]
                }
            ]
        },
        // -------------------- الأسدس الثاني (TCS BIOF) --------------------
        {
            id: 'tcs_fr_s2_01',
            semester: 's2',
            order: 9,
            title: 'Trigonométrie',
            arabicTitle: 'الحساب المثلثي',
            hours: 20,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Le cercle trigonométrique — Les abscisses curvilignes',
                    paragraphs: [
                        { id: 'p_1', title: '1. Le cercle trigonométrique et unités de mesure des angles', items: ['Orientation et cercle trigonométrique', 'Unités de mesure (Radian, Degré, Grade)', 'Activité - Définition', 'Remarque - Application'] },
                        { id: 'p_2', title: '2. Abscisse curviligne — Abscisse curviligne principale', items: ['Définition', 'Remarque', 'Exemple'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Angles orientés',
                    paragraphs: [
                        { id: 'p_1', title: '1. Angles orientés par deux demi-droites et mesures', items: ['Définition', 'Notion - Remarque'] },
                        { id: 'p_2', title: '2. Propriété (Relation de Chasles)', items: ['Propriété', 'Conséquences', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Les lignes trigonométriques',
                    paragraphs: [
                        { id: 'p_1', title: '1. Cosinus, Sinus et Tangente — Signe et relations', items: ['Définition - Remarque - Propriété', 'Signe de cos(x), sin(x), tan(x) - Application', 'Relations entre lignes trigonométriques - Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Équations et inéquations trigonométriques',
                    paragraphs: [
                        { id: 'p_1', title: '1. Équations cos(x)=a, sin(x)=a, tan(x)=a', items: ['cos(x) = a et sin(x) = a', 'Remarque - Application', 'tan(x) = a - Application'] },
                        { id: 'p_2', title: '2. Inéquations trigonométriques', items: ['Propriété', 'Exemple', 'Application'] },
                        { id: 'p_3', title: '3. Angles inscrits, quadrilatères inscriptibles et loi des sinus', items: ['Angle inscrit - Angle au centre', 'Quadrilatères inscriptibles', 'Loi des sinus dans un triangle - Application'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s2_02',
            semester: 's2',
            order: 10,
            title: 'Les fonctions numériques — Généralités',
            arabicTitle: 'عموميات حول الدوال العددية والدوال المرجعية',
            hours: 20,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Généralités sur les fonctions numériques',
                    paragraphs: [
                        { id: 'p_1', title: '1. Fonction numérique d\'une variable réelle', items: ['Définition', 'Vocabulaire', 'Exemple', 'Application'] },
                        { id: 'p_2', title: '2. Ensemble de définition d\'une fonction', items: ['Activité', 'Définition', 'Remarque', 'Techniques', 'Application'] },
                        { id: 'p_3', title: '3. Égalité et représentation graphique', items: ['Égalité de deux fonctions - Exemple', 'Représentation graphique - Remarque - Exemple'] },
                        { id: 'p_4', title: '4. Fonction paire — Fonction impaire', items: ['Fonction paire - Interprétation graphique - Application', 'Fonction impaire - Interprétation graphique - Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Variations, extremums et résolution graphique',
                    paragraphs: [
                        { id: 'p_1', title: '1. Sens de variation et taux de variation', items: ['Activité - Propriété - Application', 'Taux de variation - Définition - Exemple'] },
                        { id: 'p_2', title: '2. Monotonie et parité — Maximums et minimums', items: ['Monotonie et parité - Applications', 'Extremums - Définition - Applications'] },
                        { id: 'p_3', title: '3. Résolution graphique des équations et inéquations', items: ['Propriété', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Fonctions usuelles',
                    paragraphs: [
                        { id: 'p_1', title: '1. Fonction affine et Parabole (ax² et ax²+bx+c)', items: ['Fonction affine - Définition', 'Parabole x ↦ ax² - Propriété - Application', 'Parabole x ↦ ax² + bx + c - Propriété - Application'] },
                        { id: 'p_2', title: '2. Hyperbole (a/x) et Fonction Homographique (ax+b)/(cx+d)', items: ['Hyperbole x ↦ a/x - Propriété - Application', 'Fonction homographique - Définition - Propriétés - Application'] },
                        { id: 'p_3', title: '3. Les fonctions cosinus et sinus', items: ['Définition - Remarque', 'Variations de sin et cos', 'Courbes représentatives de sin et cos'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s2_03',
            semester: 's2',
            order: 11,
            title: 'Produit scalaire dans le plan',
            arabicTitle: 'الجداء السلمي في المستوى',
            hours: 10,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Produit scalaire de deux vecteurs',
                    paragraphs: [
                        { id: 'p_1', title: '1. Définition par projeté orthogonal', items: ['Définition', 'Application'] },
                        { id: 'p_2', title: '2. Formule trigonométrique du produit scalaire', items: ['Définition', 'Exemple'] },
                        { id: 'p_3', title: '3. Propriétés et orthogonalité de deux vecteurs', items: ['Propriétés - Application - Méthode', 'Orthogonalité - Propriétés - Remarque - Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Applications du produit scalaire',
                    paragraphs: [
                        { id: 'p_1', title: '1. Théorème d\'Al-Kashi', items: ['Théorème', 'Résultats', 'Application'] },
                        { id: 'p_2', title: '2. Théorème de la médiane', items: ['Théorème', 'Application'] },
                        { id: 'p_3', title: '3. Relations métriques dans un triangle rectangle', items: ['Théorème', 'Application', 'Exercice'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s2_04',
            semester: 's2',
            order: 12,
            title: 'Les transformations usuelles dans le plan',
            arabicTitle: 'التحويلات الاعتيادية في المستوى',
            hours: 8,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Symétries, Translation et Homothétie',
                    paragraphs: [
                        { id: 'p_1', title: '1. Symétrie axiale, centrale et translation', items: ['Définition', 'Propriétés caractéristiques', 'Application'] },
                        { id: 'p_2', title: '2. Homothétie et conservation des propriétés géométriques', items: ['Définition', 'Propriété caractéristique', 'Images de figures usuelles', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s2_05',
            semester: 's2',
            order: 13,
            title: 'Statistique descriptive',
            arabicTitle: 'الإحصاء الوصفي',
            hours: 6,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Paramètres de position et de dispersion',
                    paragraphs: [
                        { id: 'p_1', title: '1. Effectifs, fréquences et diagrammes', items: ['Définition', 'Tableau statistique', 'Application'] },
                        { id: 'p_2', title: '2. Mode, moyenne, médiane et dispersion', items: ['Paramètres de position', 'Variance et écart-type', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s2_06',
            semester: 's2',
            order: 14,
            title: 'Géométrie dans l\'espace',
            arabicTitle: 'الهندسة الفضائية',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Positions relatives, parallélisme et orthogonalité dans l\'espace',
                    paragraphs: [
                        { id: 'p_1', title: '1. Axiomes et positions relatives', items: ['Définition', 'Propriétés', 'Exemple'] },
                        { id: 'p_2', title: '2. Parallélisme dans l\'espace', items: ['Théorèmes du parallélisme', 'Application'] },
                        { id: 'p_3', title: '3. Orthogonalité dans l\'espace', items: ['Définition', 'Propriétés', 'Exercices'] }
                    ]
                }
            ]
        }
    ];

    // الأجزاء الرسمية الثلاثة المكملة لدفتر النصوص (الجزء الأول، الثالث، والرابع — مطابق للملف الثاني)
    const OFFICIAL_PARTS_TEMPLATES = {
        startup: {
            ar: [
                {
                    id: 'part1_startup_ar',
                    semester: 's1',
                    order: 0,
                    title: 'الجزء الأول: انطلاق السنة الدراسية والتقويم التشخيصي',
                    axes: [
                        {
                            id: 'ax_1',
                            title: 'الإجراءات الافتتاحية لانطلاق الموسم الدراسي',
                            paragraphs: [
                                { id: 'p_1', title: '1) الالتحاق والتعاقد الديداكتيكي', items: ['الالتحاق بمقر العمل وتوقيع محضر الدخول', 'الاجتماعات التحضيرية ومجالس المؤسسة', 'استقبال التلاميذ وتقديم البرنامج السنوي', 'التعاقد الديداكتيكي وتحديد منهجية العمل'] }
                            ]
                        },
                        {
                            id: 'ax_2',
                            title: 'التقويم التشخيصي والدعم الاستدراكي',
                            paragraphs: [
                                { id: 'p_1', title: '1) تمرير وتصحيح رائز التقويم التشخيصي', items: ['تمرير رائز التقويم التشخيصي', 'تصحيح جماعي واستثمار نتائج الرائز', 'تفييء المتعلمين حسب مواطن التعثر'] },
                                { id: 'p_2', title: '2) حصص التذكير والدعم الوقائي', items: ['تذكير بالمكتسبات القبلية الأساسية', 'تمارين داعمة واستدراكية', 'ملاحظات عامة حول انطلاق الدروس'] }
                            ]
                        }
                    ]
                }
            ],
            fr: [
                {
                    id: 'part1_startup_fr',
                    semester: 's1',
                    order: 0,
                    title: 'Partie 1 : Rentrée scolaire et Évaluation diagnostique',
                    axes: [
                        {
                            id: 'ax_1',
                            title: 'Démarrage de l\'année scolaire',
                            paragraphs: [
                                { id: 'p_1', title: '1) Prise de service et contrat didactique', items: ['Prise de service et réunions préparatoires', 'Accueil des élèves et présentation du programme', 'Contrat didactique et méthodologie'] }
                            ]
                        },
                        {
                            id: 'ax_2',
                            title: 'Évaluation diagnostique et remédiation',
                            paragraphs: [
                                { id: 'p_1', title: '1) Test diagnostique et remédiation', items: ['Passation du test diagnostique', 'Correction et exploitation des résultats', 'Séances de rappel et soutien préventif'] }
                            ]
                        }
                    ]
                }
            ]
        },
        exams: {
            ar: [
                {
                    id: 'part3_exams_s1_ar',
                    semester: 's1',
                    order: 1,
                    title: 'المراقبة المستمرة — الأسدس الأول (الفروض والتقارير)',
                    axes: [
                        {
                            id: 'ax_1',
                            title: 'الفرض المحروس رقم 1 (الدورة الأولى)',
                            paragraphs: [
                                { id: 'p_1', title: 'محطات الفرض المحروس 1', items: ['توزيع ومناقشة الفرض المنزلي رقم 1', 'إنجاز وتمرير الفرض المحروس رقم 1 (ساعتان)', 'تصحيح الفرض المحروس رقم 1 وعناصر الإجابة', 'تقييم وإحصاء نقط الفرض وتقرير الفرض'] }
                            ]
                        },
                        {
                            id: 'ax_2',
                            title: 'الفرض المحروس رقم 2 (الدورة الأولى)',
                            paragraphs: [
                                { id: 'p_1', title: 'محطات الفرض المحروس 2', items: ['توزيع ومناقشة الفرض المنزلي رقم 2', 'إنجاز وتمرير الفرض المحروس رقم 2 (ساعتان)', 'تصحيح الفرض المحروس رقم 2 وعناصر الإجابة', 'تقييم وإحصاء نقط الفرض وتقرير الفرض'] }
                            ]
                        },
                        {
                            id: 'ax_3',
                            title: 'الفرض المحروس رقم 3 (الدورة الأولى)',
                            paragraphs: [
                                { id: 'p_1', title: 'محطات الفرض المحروس 3', items: ['توزيع ومناقشة الفرض المنزلي رقم 3', 'إنجاز وتمرير الفرض المحروس رقم 3 (ساعتان)', 'تصحيح الفرض المحروس رقم 3 وعناصر الإجابة', 'تقييم وإحصاء نقط الفرض وتقرير الفرض'] }
                            ]
                        }
                    ]
                },
                {
                    id: 'part3_exams_s2_ar',
                    semester: 's2',
                    order: 2,
                    title: 'المراقبة المستمرة — الأسدس الثاني (الفروض والتقارير)',
                    axes: [
                        {
                            id: 'ax_1',
                            title: 'الفرض المحروس رقم 1 (الدورة الثانية)',
                            paragraphs: [
                                { id: 'p_1', title: 'محطات الفرض المحروس 1', items: ['توزيع ومناقشة الفرض المنزلي رقم 1', 'إنجاز وتمرير الفرض المحروس رقم 1 (ساعتان)', 'تصحيح الفرض المحروس رقم 1 وعناصر الإجابة', 'تقييم وإحصاء نقط الفرض وتقرير الفرض'] }
                            ]
                        },
                        {
                            id: 'ax_2',
                            title: 'الفرض المحروس رقم 2 (الدورة الثانية)',
                            paragraphs: [
                                { id: 'p_1', title: 'محطات الفرض المحروس 2', items: ['توزيع ومناقشة الفرض المنزلي رقم 2', 'إنجاز وتمرير الفرض المحروس رقم 2 (ساعتان)', 'تصحيح الفرض المحروس رقم 2 وعناصر الإجابة', 'تقييم وإحصاء نقط الفرض وتقرير الفرض'] }
                            ]
                        },
                        {
                            id: 'ax_3',
                            title: 'الفرض المحروس رقم 3 (الدورة الثانية)',
                            paragraphs: [
                                { id: 'p_1', title: 'محطات الفرض المحروس 3', items: ['توزيع ومناقشة الفرض المنزلي رقم 3', 'إنجاز وتمرير الفرض المحروس رقم 3 (ساعتان)', 'تصحيح الفرض المحروس رقم 3 وعناصر الإجابة', 'تقييم وإحصاء نقط الفرض وتقرير الفرض'] }
                            ]
                        }
                    ]
                }
            ],
            fr: [
                {
                    id: 'part3_exams_s1_fr',
                    semester: 's1',
                    order: 1,
                    title: 'Contrôle Continu — Semestre 1 (DS & Rapports)',
                    axes: [
                        { id: 'ax_1', title: 'Devoir Surveillé n° 1 (S1)', paragraphs: [{ id: 'p_1', title: 'Étapes du DS 1', items: ['Correction du Devoir Libre n° 1', 'Passation du Devoir Surveillé n° 1 (2h)', 'Correction du DS n° 1 et éléments de réponse', 'Analyse statistique et rapport du DS n° 1'] }] },
                        { id: 'ax_2', title: 'Devoir Surveillé n° 2 (S1)', paragraphs: [{ id: 'p_1', title: 'Étapes du DS 2', items: ['Correction du Devoir Libre n° 2', 'Passation du Devoir Surveillé n° 2 (2h)', 'Correction du DS n° 2 et éléments de réponse', 'Analyse statistique et rapport du DS n° 2'] }] },
                        { id: 'ax_3', title: 'Devoir Surveillé n° 3 (S1)', paragraphs: [{ id: 'p_1', title: 'Étapes du DS 3', items: ['Correction du Devoir Libre n° 3', 'Passation du Devoir Surveillé n° 3 (2h)', 'Correction du DS n° 3 et éléments de réponse', 'Analyse statistique et rapport du DS n° 3'] }] }
                    ]
                },
                {
                    id: 'part3_exams_s2_fr',
                    semester: 's2',
                    order: 2,
                    title: 'Contrôle Continu — Semestre 2 (DS & Rapports)',
                    axes: [
                        { id: 'ax_1', title: 'Devoir Surveillé n° 1 (S2)', paragraphs: [{ id: 'p_1', title: 'Étapes du DS 1', items: ['Correction du Devoir Libre n° 1', 'Passation du Devoir Surveillé n° 1 (2h)', 'Correction du DS n° 1 et éléments de réponse', 'Analyse statistique et rapport du DS n° 1'] }] },
                        { id: 'ax_2', title: 'Devoir Surveillé n° 2 (S2)', paragraphs: [{ id: 'p_1', title: 'Étapes du DS 2', items: ['Correction du Devoir Libre n° 2', 'Passation du Devoir Surveillé n° 2 (2h)', 'Correction du DS n° 2 et éléments de réponse', 'Analyse statistique et rapport du DS n° 2'] }] },
                        { id: 'ax_3', title: 'Devoir Surveillé n° 3 (S2)', paragraphs: [{ id: 'p_1', title: 'Étapes du DS 3', items: ['Correction du Devoir Libre n° 3', 'Passation du Devoir Surveillé n° 3 (2h)', 'Correction du DS n° 3 et éléments de réponse', 'Analyse statistique et rapport du DS n° 3'] }] }
                    ]
                }
            ]
        },
        appendix: {
            ar: [
                {
                    id: 'part4_appendix_ar',
                    semester: 's2',
                    order: 1,
                    title: 'الجزء الرابع: الملحق — سلسلات التمارين والنماذج التجريبية',
                    axes: [
                        {
                            id: 'ax_1',
                            title: 'سلسلات التمارين والدعم التربوي',
                            paragraphs: [
                                { id: 'p_1', title: 'إنجاز وتصحيح سلسلات التمارين', items: ['سلسلة تمارين تطبيقية', 'سلسلة تمارين توليفية', 'حصة دعم ومعالجة التعثرات', 'أولمبياد الرياضيات وتنمية التفوق'] }
                            ]
                        },
                        {
                            id: 'ax_2',
                            title: 'النماذج التجريبية والإعداد للامتحان الوطني/الجهوي',
                            paragraphs: [
                                { id: 'p_1', title: 'نماذج تجريبية وتدريب على الامتحانات', items: ['تمرير نموذج امتحان تجريبي رقم 1', 'تصحيح نموذج الامتحان التجريبي ومناقشة السلم', 'حل مواضيع دورات سابقة للامتحان الوطني', 'حصة الإعداد الجماعي والمراجعة الشاملة'] }
                            ]
                        }
                    ]
                }
            ],
            fr: [
                {
                    id: 'part4_appendix_fr',
                    semester: 's2',
                    order: 1,
                    title: 'Partie 4 : Annexe — Séries d\'exercices et Examens blancs',
                    axes: [
                        {
                            id: 'ax_1',
                            title: 'Séries d\'exercices et soutien',
                            paragraphs: [
                                { id: 'p_1', title: 'Séries thématiques', items: ['Série d\'exercices d\'application', 'Série d\'exercices de synthèse', 'Séance de soutien et remédiation', 'Préparation aux Olympiades de Mathématiques'] }
                            ]
                        },
                        {
                            id: 'ax_2',
                            title: 'Examens blancs et préparation certificative',
                            paragraphs: [
                                { id: 'p_1', title: 'Sujets blancs', items: ['Passation d\'un examen blanc', 'Correction et barème détaillé', 'Résolution d\'annales d\'examens nationaux', 'Séance de révision générale'] }
                            ]
                        }
                    ]
                }
            ]
        }
    };

    // =========================================================================
    // 2. مولّد الهيكل الرباعي لكافة المسالك الأخرى من المقرر الوزاري
    // =========================================================================
    const _generatedSyllabusCache = {};

    function buildPart3ExamsForTrack(levelKey, effLang) {
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackObj = cur[levelKey];
        const baseList = (OFFICIAL_PARTS_TEMPLATES.exams && (OFFICIAL_PARTS_TEMPLATES.exams[effLang] || OFFICIAL_PARTS_TEMPLATES.exams.ar)) || [];
        if (!trackObj || !trackObj.semesters) return baseList;

        const isFr = effLang === 'fr';
        return ['s1', 's2'].map((semKey, sIdx) => {
            const semObj = trackObj.semesters[semKey];
            const sched = (semObj && Array.isArray(semObj.examSchedule)) ? semObj.examSchedule : [];
            if (sched.length === 0) return baseList[sIdx] || baseList[0];

            const axes = sched.map((ex, eIdx) => {
                const exNum = ex.examNumber || (eIdx + 1);
                const topicsInfo = ex.topics ? (isFr ? `Contenus : ${ex.topics}` : `المضامين: ${ex.topics}`) : '';
                const weightsInfo = ex.officialWeights ? (isFr ? `Barème (Note 142-08) : ${ex.officialWeights}` : `الأوزان (المذكرة 142-08): ${ex.officialWeights}`) : '';
                const subHeader = [topicsInfo, weightsInfo].filter(Boolean).join(' — ');
                return {
                    id: `ax_${eIdx + 1}`,
                    title: isFr
                        ? `Devoir Surveillé n° ${exNum} (${semKey.toUpperCase()})${ex.examWeek ? ' — Semaine ' + ex.examWeek : ''}`
                        : `${ex.title || ('الفرض المحروس رقم ' + exNum)}${ex.examWeek ? ' — الأسبوع ' + ex.examWeek : ''}`,
                    paragraphs: [
                        {
                            id: 'p_1',
                            title: subHeader || (isFr ? `Étapes du DS n° ${exNum}` : `محطات الفرض المحروس رقم ${exNum}`),
                            items: isFr
                                ? [
                                    `Distribution et discussion du Devoir Libre n° ${exNum}${ex.homeworkWeek ? ' (S' + ex.homeworkWeek + ')' : ''}`,
                                    `Correction du Devoir Libre n° ${exNum} au tableau${ex.homeworkCorrectionWeek ? ' (S' + ex.homeworkCorrectionWeek + ')' : ''}`,
                                    `Passation du Devoir Surveillé n° ${exNum} en classe (${ex.durationHours || 2}h)`,
                                    `Correction du DS n° ${exNum} et barème détaillé${ex.correctionWeek ? ' (S' + ex.correctionWeek + ')' : ''}`,
                                    `Statistiques des notes, rapport du DS n° ${exNum} et remédiation`
                                ]
                                : [
                                    `توزيع ومناقشة الفرض المنزلي رقم ${exNum}${ex.homeworkWeek ? ' (الأسبوع ' + ex.homeworkWeek + ')' : ''}`,
                                    `تصحيح الفرض المنزلي رقم ${exNum} على السبورة${ex.homeworkCorrectionWeek ? ' (الأسبوع ' + ex.homeworkCorrectionWeek + ')' : ''}`,
                                    `إنجاز وتمرير الفرض المحروس رقم ${exNum} في القسم (${ex.durationHours || 2} س)`,
                                    `تصحيح الفرض المحروس رقم ${exNum} وسلم التنقيط وعناصر الإجابة${ex.correctionWeek ? ' (الأسبوع ' + ex.correctionWeek + ')' : ''}`,
                                    `تقييم وإحصاء نقط الفرض رقم ${exNum} وتقرير الفرض والدعم المندمج`
                                ]
                        }
                    ]
                };
            });

            return {
                id: `part3_exams_${levelKey}_${effLang}_${semKey}`,
                semester: semKey,
                order: sIdx + 1,
                title: isFr
                    ? `Contrôle Continu — Semestre ${sIdx + 1} (${trackObj.shortName || levelKey})`
                    : `المراقبة المستمرة — ${sIdx === 0 ? 'الأسدس الأول' : 'الأسدس الثاني'} (${trackObj.shortName || levelKey})`,
                axes
            };
        });
    }

    function applyCustomParagraphItems(lessonsList) {
        const store = ensureChecklistStore();
        const customMap = store.__customItems;
        if (!customMap || typeof customMap !== 'object') return lessonsList;
        return (lessonsList || []).map(ls => ({
            ...ls,
            axes: (ls.axes || []).map(ax => ({
                ...ax,
                paragraphs: (ax.paragraphs || []).map(p => {
                    const pKey = `${ls.id}::${ax.id}::${p.id}`;
                    const extras = Array.isArray(customMap[pKey]) ? customMap[pKey] : [];
                    if (extras.length === 0) return p;
                    const merged = [...(p.items || [])];
                    extras.forEach(itemText => {
                        if (itemText && !merged.includes(itemText)) merged.push(itemText);
                    });
                    return { ...p, items: merged };
                })
            }))
        }));
    }

    function getStructuredLessonsForTrack(levelKey, lang, part) {
        const effLang = lang === 'fr' ? 'fr' : 'ar';
        const effPart = part || 'lessons';

        if (effPart === 'exams') {
            return applyCustomParagraphItems(buildPart3ExamsForTrack(levelKey, effLang));
        }

        if (effPart !== 'lessons') {
            const partData = OFFICIAL_PARTS_TEMPLATES[effPart];
            return applyCustomParagraphItems((partData && (partData[effLang] || partData.ar)) || []);
        }

        if (levelKey === '2BAC_EXP') {
            return applyCustomParagraphItems(effLang === 'fr' ? STRUCTURED_2BAC_EXP_FR : STRUCTURED_2BAC_EXP_AR);
        }
        if (levelKey === 'TCS' && effLang === 'fr') {
            return applyCustomParagraphItems(STRUCTURED_TCS_FR);
        }

        const cacheKey = `${levelKey}__${effLang}`;
        if (_generatedSyllabusCache[cacheKey]) return applyCustomParagraphItems(_generatedSyllabusCache[cacheKey]);

        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackObj = cur[levelKey] || cur.TCS || cur['2BAC_EXP'];
        if (!trackObj || !trackObj.semesters) return [];

        const defaultStepsAr = ['نشاط تقديمي', 'تعريف', 'خاصيات', 'مثال', 'ملاحظة', 'تطبيق', 'تمارين'];
        const defaultStepsFr = ['Activité', 'Définition', 'Propriétés', 'Exemple', 'Remarque', 'Application', 'Exercices'];

        const lessons = [];
        ['s1', 's2'].forEach(semKey => {
            const sem = trackObj.semesters[semKey];
            if (!sem || !Array.isArray(sem.lessons)) return;
            sem.lessons.forEach((ls, lsIdx) => {
                const rawAxes = Array.isArray(ls.axes) ? ls.axes : [];
                const builtAxes = rawAxes.map((ax, axIdx) => {
                    const axTitle = ax.title || `المحور ${axIdx + 1}`;
                    const descParts = String(ax.desc || '')
                        .split(/[،,;]+/)
                        .map(s => s.trim())
                        .filter(s => s.length >= 4);

                    const paragraphs = [];
                    if (descParts.length >= 2) {
                        descParts.slice(0, 4).forEach((subP, pIdx) => {
                            const items = effLang === 'fr'
                                ? (pIdx === 0 ? ['Activité', 'Définition', 'Exemple', 'Application'] : ['Propriété', 'Exemple', 'Remarque', 'Application'])
                                : (pIdx === 0 ? ['نشاط', 'تعريف', 'مثال', 'تطبيق'] : ['خاصية / مبرهنة', 'مثال', 'ملاحظة', 'تطبيق']);
                            if (pIdx === Math.min(descParts.length, 4) - 1 && axIdx === rawAxes.length - 1) {
                                items.push(effLang === 'fr' ? 'Exercices de synthèse' : 'تمارين توليفية');
                            }
                            paragraphs.push({
                                id: `p_${pIdx + 1}`,
                                title: `${pIdx + 1}) ${subP}`,
                                items
                            });
                        });
                    } else {
                        paragraphs.push({
                            id: 'p_1',
                            title: ax.desc ? `1) ${ax.desc}` : `1) ${axTitle}`,
                            items: effLang === 'fr' ? [...defaultStepsFr] : [...defaultStepsAr]
                        });
                    }

                    return {
                        id: `ax_${axIdx + 1}`,
                        title: axTitle,
                        paragraphs
                    };
                });

                lessons.push({
                    id: `${levelKey}_${effLang}_${semKey}_${ls.id || (lsIdx + 1)}`,
                    semester: semKey,
                    order: ls.order || (lessons.length + 1),
                    title: (effLang === 'fr' && ls.frenchTitle) ? ls.frenchTitle : ls.title,
                    frenchTitle: ls.frenchTitle || '',
                    arabicTitle: ls.title || '',
                    hours: ls.hours || ls.plannedHours || 8,
                    axes: builtAxes
                });
            });
        });

        _generatedSyllabusCache[cacheKey] = lessons;
        return applyCustomParagraphItems(lessons);
    }

    // =========================================================================
    // 3. طبقة التخزين والمزامنة الثنائية مع db.cahierChecklist و db.lessonLogs
    // =========================================================================
    function ensureChecklistStore() {
        if (!window.db || typeof window.db !== 'object') return {};
        if (!window.db.cahierChecklist || typeof window.db.cahierChecklist !== 'object') {
            window.db.cahierChecklist = {};
        }
        return window.db.cahierChecklist;
    }

    function makeItemKey(lessonId, axisId, paraId, itemIdx) {
        return `${lessonId}::${axisId}::${paraId}::${itemIdx}`;
    }

    function getClassCheckRecord(className, itemKey) {
        const store = ensureChecklistStore();
        const clsMap = store[className];
        if (!clsMap || typeof clsMap !== 'object') return null;
        return clsMap[itemKey] || null;
    }

    function setClassCheckRecord(className, itemKey, recordOrNull) {
        const store = ensureChecklistStore();
        if (!store[className] || typeof store[className] !== 'object') {
            store[className] = {};
        }
        if (recordOrNull) {
            store[className][itemKey] = recordOrNull;
        } else {
            delete store[className][itemKey];
        }
    }

    function getItemMetaNote(levelKey, itemKey) {
        const store = ensureChecklistStore();
        const notesKey = `__notes_${levelKey}`;
        return (store[notesKey] && store[notesKey][itemKey]) || '';
    }

    function setItemMetaNote(levelKey, itemKey, noteText) {
        const store = ensureChecklistStore();
        const notesKey = `__notes_${levelKey}`;
        if (!store[notesKey] || typeof store[notesKey] !== 'object') {
            store[notesKey] = {};
        }
        if (noteText && String(noteText).trim()) {
            store[notesKey][itemKey] = String(noteText).trim();
        } else {
            delete store[notesKey][itemKey];
        }
    }

    function getItemWeekStamp(levelKey, itemKey) {
        const store = ensureChecklistStore();
        const weeksKey = `__weeks_${levelKey}`;
        return (store[weeksKey] && store[weeksKey][itemKey]) || '';
    }

    function setItemWeekStamp(levelKey, itemKey, weekVal) {
        const store = ensureChecklistStore();
        const weeksKey = `__weeks_${levelKey}`;
        if (!store[weeksKey] || typeof store[weeksKey] !== 'object') {
            store[weeksKey] = {};
        }
        if (weekVal) {
            store[weeksKey][itemKey] = String(weekVal);
        } else {
            delete store[weeksKey][itemKey];
        }
    }

    function getParallelClassesForLevel(levelKey, activeClass) {
        const classesObj = (window.db && window.db.classes) ? window.db.classes : {};
        const allNames = Object.keys(classesObj);
        const getLvl = typeof window.getCurriculumLevelForClass === 'function'
            ? window.getCurriculumLevelForClass
            : () => 'TCS';
        const matched = allNames.filter(c => getLvl(c) === levelKey);
        if (activeClass && !matched.includes(activeClass) && allNames.includes(activeClass)) {
            matched.unshift(activeClass);
        }
        if (matched.length === 0 && activeClass) return [activeClass];
        if (matched.length === 0 && allNames.length > 0) return [allNames[0]];
        return matched;
    }

    function countLessonCompletedItems(className, lesson) {
        let total = 0;
        let done = 0;
        (lesson.axes || []).forEach(ax => {
            (ax.paragraphs || []).forEach(p => {
                (p.items || []).forEach((_, idx) => {
                    total++;
                    if (className && getClassCheckRecord(className, makeItemKey(lesson.id, ax.id, p.id, idx))) {
                        done++;
                    }
                });
            });
        });
        return { total, done };
    }

    // مزامنة العناصر المؤشر عليها (✓) إلى سجل الحصص الرسمي db.lessonLogs[className]
    function resolveOfficialParagraphType(paraTitle, pickedItems) {
        const joined = `${paraTitle || ''} ${(pickedItems || []).join(' ')}`;
        if (/فرض|مراقبة|تقويم|رائز|تشخيصي|تفييئ|contrôle|devoir|évaluation|diagnostique|test/i.test(joined)) {
            return 'evaluation';
        }
        if (/توليف|مسألة|امتحان|وطني|تجريبي|تعمق|synthèse|problème|examen|approfondissement/i.test(joined)) {
            return 'synthesis';
        }
        if (/ملخص|خلاصة|تذكير|مكتسبات|قواعد|résumé|rappel|bilan|prérequis/i.test(joined) && !/تعريف|خاصية|مبرهنة|définition|propriété|théorème/i.test(joined)) {
            return 'summary';
        }
        const hasConcept = (pickedItems || []).some(t => /تعريف|نشاط|خاصية|مبرهنة|نتيجة|برهان|تأويل|مبيان|définition|activité|propriété|théorème|corollaire|interprétation/i.test(t));
        const hasApplication = (pickedItems || []).some(t => /تمارين|تمرين|تطبيق|مثال|أمثلة|سلسلة|تصحيح|exercice|application|exemple|série|correction/i.test(t));
        if (hasApplication && !hasConcept) {
            return 'application';
        }
        return 'construct';
    }

    function buildStructuredAxesFromSelection(lesson, selectedItemKeysSet) {
        const axesResult = [];
        (lesson.axes || []).forEach(ax => {
            const paraResult = [];
            (ax.paragraphs || []).forEach(p => {
                const pickedItems = [];
                (p.items || []).forEach((itemLabel, idx) => {
                    const key = makeItemKey(lesson.id, ax.id, p.id, idx);
                    if (selectedItemKeysSet.has(key)) {
                        pickedItems.push(itemLabel);
                    }
                });
                if (pickedItems.length > 0) {
                    paraResult.push({
                        title: p.title,
                        type: resolveOfficialParagraphType(p.title, pickedItems),
                        content: pickedItems.join(' • '),
                        techContent: ''
                    });
                }
            });
            if (paraResult.length > 0) {
                axesResult.push({
                    title: ax.title,
                    color: '#f8fafc',
                    techNotes: '',
                    paragraphs: paraResult
                });
            }
        });
        return axesResult;
    }

    function buildSummaryFromStructuredAxes(lesson, structuredAxes, lang) {
        const lines = [];
        const isFr = lang === 'fr';
        lines.push(`${isFr ? 'Chapitre' : 'الدرس'}: ${lesson.title}`);
        structuredAxes.forEach((ax, aIdx) => {
            lines.push(`${aIdx + 1}. ${ax.title}:`);
            (ax.paragraphs || []).forEach(p => {
                lines.push(`   - ${p.title}: ${p.content}`);
            });
        });
        return lines.join('\n');
    }

    function persistDbSafely() {
        if (typeof window.saveDB === 'function') {
            try { window.saveDB(); } catch (e) {}
        }
        if (window.PedagogicalStore && typeof window.PedagogicalStore.notifyPedagogicalStoreUpdated === 'function') {
            try { window.PedagogicalStore.notifyPedagogicalStoreUpdated('structured-cahier-update'); } catch (e) {}
        }
    }

    function syncCheckedItemsToLessonLog(className, lesson, itemKeysArray, options) {
        if (!className || !lesson || !Array.isArray(itemKeysArray) || itemKeysArray.length === 0) return null;
        if (!window.db) return null;
        if (!window.db.lessonLogs) window.db.lessonLogs = {};
        if (!Array.isArray(window.db.lessonLogs[className])) window.db.lessonLogs[className] = [];

        const opts = options || {};
        const date = opts.date || document.getElementById('lessonLogDate')?.value || new Date().toISOString().slice(0, 10);
        const timeSlotSel = document.getElementById('lessonLogTimeSlot')?.value || '08:00 - 10:00';
        const timeSlot = opts.timeSlot || (timeSlotSel === 'custom' ? (document.getElementById('lessonLogCustomTime')?.value || 'توقيت مخصص') : timeSlotSel);
        const duration = opts.duration || document.getElementById('lessonLogDuration')?.value || '2';
        const sessionType = opts.sessionType || (opts.part === 'exams' ? 'controle' : (document.getElementById('lessonLogSessionType')?.value || 'cours'));
        const homework = opts.homework !== undefined ? opts.homework : (document.getElementById('lessonLogHomework')?.value?.trim() || '');
        const notes = opts.notes !== undefined ? opts.notes : (document.getElementById('lessonLogNotes')?.value?.trim() || '');
        const weekNum = opts.weekNum || computeSchoolWeekNumber(date);

        // Mark all itemKeys in db.cahierChecklist for this class
        itemKeysArray.forEach(k => {
            setClassCheckRecord(className, k, {
                date,
                week: weekNum,
                sessionType,
                updatedAt: new Date().toISOString()
            });
        });

        // If matrix quick-sync on same date & lesson, merge with existing auto-synced log for that date & lesson
        const logs = window.db.lessonLogs[className];
        let existingIdx = -1;
        if (opts.mergeSameDateLesson) {
            existingIdx = logs.findIndex(l =>
                l && l.date === date &&
                l.structuredLessonId === lesson.id &&
                l.source === 'STRUCTURED_CAHIER_CHECKLIST'
            );
        }

        const mergedKeys = new Set(itemKeysArray);
        if (existingIdx >= 0 && Array.isArray(logs[existingIdx].cahierItemIds)) {
            logs[existingIdx].cahierItemIds.forEach(k => mergedKeys.add(k));
        }

        const structuredAxes = buildStructuredAxesFromSelection(lesson, mergedKeys);
        const axesTitles = structuredAxes.map(a => a.title);
        const summary = buildSummaryFromStructuredAxes(lesson, structuredAxes, opts.lang || 'ar');

        const record = {
            id: existingIdx >= 0 ? logs[existingIdx].id : `sc_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            date,
            weekNum,
            sessionNum: existingIdx >= 0 ? logs[existingIdx].sessionNum : String(logs.length + 1),
            timeSlot,
            duration,
            sessionType,
            number: lesson.title,
            title: axesTitles.join(' | '),
            axes: structuredAxes,
            summary,
            homework,
            homeworkDueDate: opts.homeworkDueDate || document.getElementById('lessonLogHomeworkDueDate')?.value || '',
            homeworkCompleted: false,
            notes,
            structuredLessonId: lesson.id,
            cahierPart: opts.part || 'lessons',
            cahierItemIds: Array.from(mergedKeys),
            source: 'STRUCTURED_CAHIER_CHECKLIST',
            updatedAt: new Date().toISOString()
        };

        if (typeof window.resolveLessonLegalReference === 'function') {
            record.legalReference = window.resolveLessonLegalReference(className, record, sessionType);
        }

        if (existingIdx >= 0) {
            logs[existingIdx] = record;
        } else {
            logs.push(record);
        }

        return record;
    }

    function removeItemFromAutoSyncedLog(className, lesson, itemKey, dateStr) {
        if (!window.db || !window.db.lessonLogs || !Array.isArray(window.db.lessonLogs[className])) return;
        const logs = window.db.lessonLogs[className];
        const idx = logs.findIndex(l =>
            l &&
            l.source === 'STRUCTURED_CAHIER_CHECKLIST' &&
            l.structuredLessonId === lesson.id &&
            (!dateStr || l.date === dateStr) &&
            Array.isArray(l.cahierItemIds) &&
            l.cahierItemIds.includes(itemKey)
        );
        if (idx < 0) return;
        const remaining = logs[idx].cahierItemIds.filter(k => k !== itemKey);
        if (remaining.length === 0) {
            logs.splice(idx, 1);
        } else {
            const set = new Set(remaining);
            const structuredAxes = buildStructuredAxesFromSelection(lesson, set);
            logs[idx].cahierItemIds = remaining;
            logs[idx].axes = structuredAxes;
            logs[idx].title = structuredAxes.map(a => a.title).join(' | ');
            logs[idx].summary = buildSummaryFromStructuredAxes(lesson, structuredAxes, state.lang);
            logs[idx].updatedAt = new Date().toISOString();
        }
    }

    // =========================================================================
    // 4. الحالة الداخلية للمكوّن (UI State)
    // =========================================================================
    const state = {
        mode: 'selector', // 'selector' | 'matrix'
        part: 'lessons',  // 'lessons' | 'startup' | 'exams' | 'appendix'
        levelKey: '2BAC_EXP',
        lang: 'ar',       // 'ar' | 'fr'
        semester: 's1',   // 's1' | 's2' | 'all'
        selectedLessonId: '',
        selectedAxisId: 'all',
        selectedParagraphId: 'all',
        pendingChecks: new Set(),
        parallelTargets: new Set(),
        showManualEditor: false,
        matrixDate: new Date().toISOString().slice(0, 10),
        matrixLessonId: 'all',
        matrixSearch: '',
        matrixNotebookStyle: true,
        matrixFullBinderPrint: false,
        customElementText: '',
        lastSyncedClass: ''
    };

    function reconstructChecklistFromExistingLogs(className) {
        if (!className || !window.db || !window.db.lessonLogs) return 0;
        const logs = Array.isArray(window.db.lessonLogs[className]) ? window.db.lessonLogs[className] : [];
        if (logs.length === 0) return 0;

        const lessonsAr = getStructuredLessonsForTrack(state.levelKey, 'ar', 'lessons');
        const lessonsFr = getStructuredLessonsForTrack(state.levelKey, 'fr', 'lessons');
        const allCatalog = [...lessonsAr, ...lessonsFr];
        let syncedCount = 0;

        const normStr = (s) => String(s || '').trim().toLowerCase().replace(/[\s\-_،,.:;()[\]«»]+/g, ' ');

        logs.forEach(log => {
            if (!log) return;
            const date = log.date || new Date().toISOString().slice(0, 10);
            const weekNum = log.weekNum || computeSchoolWeekNumber(date);
            const sType = log.sessionType || 'cours';

            if (Array.isArray(log.cahierItemIds) && log.cahierItemIds.length > 0) {
                log.cahierItemIds.forEach(itemKey => {
                    if (!getClassCheckRecord(className, itemKey)) {
                        setClassCheckRecord(className, itemKey, { date, week: weekNum, sessionType: sType, updatedAt: new Date().toISOString() });
                        syncedCount++;
                    }
                });
                return;
            }

            const logLessonTitle = normStr(log.number || log.lesson || log.title || '');
            if (!logLessonTitle) return;

            const matchedLesson = allCatalog.find(ls => {
                const t1 = normStr(ls.title);
                const t2 = normStr(ls.arabicTitle);
                const t3 = normStr(ls.frenchTitle);
                return (t1 && (logLessonTitle.includes(t1) || t1.includes(logLessonTitle))) ||
                       (t2 && (logLessonTitle.includes(t2) || t2.includes(logLessonTitle))) ||
                       (t3 && (logLessonTitle.includes(t3) || t3.includes(logLessonTitle)));
            });
            if (!matchedLesson) return;

            const logAxes = Array.isArray(log.axes) ? log.axes : [];
            const fullLogText = normStr(`${log.title || ''} ${log.summary || ''} ${logAxes.map(a => (typeof a === 'object' ? `${a.title || ''} ${(a.paragraphs || []).map(p => `${p.title || ''} ${p.content || ''}`).join(' ')}` : a)).join(' ')}`);

            (matchedLesson.axes || []).forEach(ax => {
                const axNorm = normStr(ax.title);
                const axisMentioned = axNorm && fullLogText.includes(axNorm);
                (ax.paragraphs || []).forEach(p => {
                    const pNorm = normStr(p.title.replace(/^\d+[\s)\-.]+/, ''));
                    const paraMentioned = pNorm && pNorm.length >= 4 && fullLogText.includes(pNorm);
                    if (axisMentioned || paraMentioned) {
                        (p.items || []).forEach((itemLabel, idx) => {
                            const key = makeItemKey(matchedLesson.id, ax.id, p.id, idx);
                            if (paraMentioned || fullLogText.includes(normStr(itemLabel))) {
                                if (!getClassCheckRecord(className, key)) {
                                    setClassCheckRecord(className, key, { date, week: weekNum, sessionType: sType, updatedAt: new Date().toISOString() });
                                    setItemWeekStamp(state.levelKey, key, weekNum);
                                    syncedCount++;
                                }
                            }
                        });
                    }
                });
            });
        });

        return syncedCount;
    }

    function syncStateWithActiveClass(forceClass) {
        const cls = forceClass || document.getElementById('lessonLogClassSelect')?.value || '';
        if (!cls) return;
        if (state.lastSyncedClass !== cls) {
            state.lastSyncedClass = cls;
            if (typeof window.getCurriculumLevelForClass === 'function') {
                const detectedLvl = window.getCurriculumLevelForClass(cls);
                if (detectedLvl) state.levelKey = detectedLvl;
            }
            state.lang = detectClassIsBiof(cls) ? 'fr' : 'ar';
            state.parallelTargets = new Set([cls]);
            state.pendingChecks.clear();
            state.selectedLessonId = '';
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            reconstructChecklistFromExistingLogs(cls);
        }
    }

    function getFilteredLessons() {
        const all = getStructuredLessonsForTrack(state.levelKey, state.lang, state.part);
        if (state.part !== 'lessons' || state.semester === 'all') return all;
        const filtered = all.filter(l => l.semester === state.semester);
        return filtered.length > 0 ? filtered : all;
    }

    function getActiveLesson() {
        const list = getFilteredLessons();
        if (list.length === 0) return null;
        let found = list.find(l => l.id === state.selectedLessonId);
        if (!found) {
            // اختر تلقائياً أول درس غير مكتمل للقسم الحالي
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            found = list.find(l => {
                const c = countLessonCompletedItems(cls, l);
                return c.total > 0 && c.done < c.total;
            }) || list[0];
            state.selectedLessonId = found.id;
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
        }
        return found;
    }

    // استخراج المعطيات التربوية الرسمية للدرس (التوجيهات التربوية 2007 + المذكرة 142-08)
    function getLessonOfficialMeta(levelKey, lesson, className) {
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const track = cur[levelKey] || cur.TCS || {};
        const s1Lessons = (track.semesters && track.semesters.s1 && track.semesters.s1.lessons) || [];
        const s2Lessons = (track.semesters && track.semesters.s2 && track.semesters.s2.lessons) || [];
        const allOfficial = [...s1Lessons, ...s2Lessons];

        let matched = null;
        if (lesson) {
            const norm = (s) => String(s || '').trim().toLowerCase();
            const t1 = norm(lesson.title);
            const t2 = norm(lesson.arabicTitle);
            matched = allOfficial.find(ol => {
                const ot = norm(ol.title);
                return (lesson.order && ol.order === lesson.order) ||
                       (ot && (ot === t1 || ot === t2 || ot.includes(t1) || t1.includes(ot)));
            });
        }

        const plannedHours = (matched && Number(matched.hours)) || (lesson && Number(lesson.hours)) || 8;
        const examTarget = (matched && matched.examTarget) || (lesson && lesson.examTarget) || 'الفرض المحروس المبرمج وفق المذكرة 142-08';
        const competency = (matched && matched.competency) || (lesson && lesson.competency) || 'تملك المفاهيم الرياضية وتوظيفها في حل مسائل وتطبيقات وفق التوجيهات التربوية 2007.';

        let loggedHours = 0;
        if (className && lesson && window.db && window.db.lessonLogs && Array.isArray(window.db.lessonLogs[className])) {
            const norm = (s) => String(s || '').trim().toLowerCase();
            const lt = norm(lesson.title);
            const la = norm(lesson.arabicTitle);
            window.db.lessonLogs[className].forEach(l => {
                if (!l) return;
                const lNum = norm(l.number || l.lesson || '');
                if (l.structuredLessonId === lesson.id ||
                    (lt && (lNum === lt || lNum.includes(lt) || lt.includes(lNum))) ||
                    (la && (lNum === la || lNum.includes(la) || la.includes(lNum)))) {
                    const dur = parseFloat(String(l.duration || '1').replace(/[^\d.]/g, ''));
                    loggedHours += (Number.isFinite(dur) && dur > 0) ? dur : 1;
                }
            });
        }

        return {
            trackName: track.shortName || track.name || levelKey,
            coefficient: track.coefficient || 5,
            weeklyHours: track.weeklyHours || 5,
            note142Summary: track.note142Summary || 'تطبيق مباشر (40%) · استحضار وتطبيق (45%) · توليف وتعمق (15%)',
            plannedHours,
            loggedHours,
            examTarget,
            competency
        };
    }

    // =========================================================================
    // 5. تصيير الواجهة 1: شريط تبديل الوضع + مُختار القوائم المنسدلة والعلامة
    // =========================================================================
    function renderModeSwitcher() {
        const host = document.getElementById('structuredCahierModeBarHost');
        if (!host) return;

        const cls = document.getElementById('lessonLogClassSelect')?.value || '';
        const lessons = getStructuredLessonsForTrack(state.levelKey, state.lang, 'lessons');
        let totalItems = 0;
        let doneItems = 0;
        lessons.forEach(l => {
            const c = countLessonCompletedItems(cls, l);
            totalItems += c.total;
            doneItems += c.done;
        });
        const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

        host.innerHTML = `
            <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; background:#ffffff; border:1px solid #cbd5e1; border-radius:12px; padding:10px 14px; margin-bottom:14px;">
                <div style="display:inline-flex; background:#f1f5f9; padding:4px; border-radius:10px; gap:4px; flex-wrap:wrap;">
                    <button type="button" onclick="window.StructuredCahier.setMode('selector')" style="padding:8px 16px; border-radius:8px; border:none; cursor:pointer; font-family:'Cairo',sans-serif; font-size:0.83rem; font-weight:800; white-space:nowrap; transition:all 0.15s; background:${state.mode === 'selector' ? '#1e3a8a' : 'transparent'}; color:${state.mode === 'selector' ? '#ffffff' : '#334155'};">
                        تدوين سريع بالقوائم المنسدلة والعلامة
                    </button>
                    <button type="button" onclick="window.StructuredCahier.setMode('matrix')" style="padding:8px 16px; border-radius:8px; border:none; cursor:pointer; font-family:'Cairo',sans-serif; font-size:0.83rem; font-weight:800; white-space:nowrap; transition:all 0.15s; background:${state.mode === 'matrix' ? '#047857' : 'transparent'}; color:${state.mode === 'matrix' ? '#ffffff' : '#334155'};">
                        دفتر النصوص الشبكي التفاعلي (وضع العلامة المباشر)
                    </button>
                </div>

                <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; font-size:0.78rem; color:#475569; font-weight:700; font-variant-numeric:tabular-nums;">
                    <span>القسم: <strong style="color:#0f172a;">${esc(cls || 'غير محدد')}</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>العناصر المنجزة: <strong style="color:#047857;">${doneItems} / ${totalItems}</strong> (${pct}%)</span>
                    <button type="button" onclick="window.StructuredCahier.printStructuredMatrix(false)" style="padding:6px 11px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-family:'Cairo',sans-serif; font-size:0.76rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                        طباعة الجزء الحالي PDF
                    </button>
                    <button type="button" onclick="window.StructuredCahier.printStructuredMatrix(true)" style="padding:6px 11px; border-radius:8px; border:1px solid #1e3a8a; background:#eff6ff; color:#1e3a8a; font-family:'Cairo',sans-serif; font-size:0.76rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                        طباعة الدفتر الرسمي (الأجزاء 4)
                    </button>
                </div>
            </div>
        `;
    }

    function applyModeVisibility() {
        const mainLayout = document.querySelector('#lessonLogView .lesson-log-layout');
        const matrixHost = document.getElementById('structuredCahierMatrixHost');
        if (mainLayout) {
            mainLayout.style.display = state.mode === 'matrix' ? 'none' : '';
        }
        if (matrixHost) {
            matrixHost.style.display = state.mode === 'matrix' ? 'block' : 'none';
        }
        applyManualEditorVisibility();
    }

    function applyManualEditorVisibility() {
        const manualWrap = document.getElementById('lessonLogManualAdvancedWrapper');
        if (manualWrap) {
            manualWrap.style.display = state.showManualEditor ? 'block' : 'none';
        }
    }

    function renderCascadingSelectorPanel() {
        const host = document.getElementById('structuredCahierSelectorHost');
        if (!host) return;

        const cls = document.getElementById('lessonLogClassSelect')?.value || '';
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackKeys = Object.keys(cur);
        const lessons = getFilteredLessons();
        const activeLesson = getActiveLesson();
        const isFr = state.lang === 'fr';
        const parallelClasses = getParallelClassesForLevel(state.levelKey, cls);
        if (cls && state.parallelTargets.size === 0) state.parallelTargets.add(cls);

        const axesList = activeLesson ? (activeLesson.axes || []) : [];
        const visibleAxes = state.selectedAxisId === 'all'
            ? axesList
            : axesList.filter(a => a.id === state.selectedAxisId);

        // إحصاء الفقرات المحددة حالياً في الجلسة
        const checkedCount = state.pendingChecks.size;

        // بناء خيارات المسالك
        const trackOptions = trackKeys.map(k => {
            const label = (cur[k] && (cur[k].shortName || cur[k].name)) || k;
            return `<option value="${esc(k)}" ${k === state.levelKey ? 'selected' : ''}>${esc(label)}</option>`;
        }).join('');

        // بناء خيارات الدروس
        const lessonOptions = lessons.map(ls => {
            const st = countLessonCompletedItems(cls, ls);
            const marker = st.total > 0 && st.done >= st.total
                ? '✓ مكتمل'
                : (st.done > 0 ? `${st.done}/${st.total}` : `0/${st.total}`);
            return `<option value="${esc(ls.id)}" ${activeLesson && ls.id === activeLesson.id ? 'selected' : ''}>${ls.order ? ls.order + '. ' : ''}${esc(ls.title)} (${marker})</option>`;
        }).join('');

        // بناء خيارات المحاور
        const axisOptions = [
            `<option value="all" ${state.selectedAxisId === 'all' ? 'selected' : ''}>جميع المحاور (${axesList.length} محور)</option>`,
            ...axesList.map((ax, idx) => `<option value="${esc(ax.id)}" ${state.selectedAxisId === ax.id ? 'selected' : ''}>${idx + 1}. ${esc(ax.title)}</option>`)
        ].join('');

        // بناء خيارات الفقرات (القائمة المنسدلة الخامسة)
        const availableParagraphs = [];
        visibleAxes.forEach(ax => {
            (ax.paragraphs || []).forEach(p => {
                availableParagraphs.push({ axisId: ax.id, axisTitle: ax.title, id: p.id, title: p.title });
            });
        });
        if (state.selectedParagraphId !== 'all' && !availableParagraphs.some(p => p.id === state.selectedParagraphId)) {
            state.selectedParagraphId = 'all';
        }
        const paragraphOptions = [
            `<option value="all" ${state.selectedParagraphId === 'all' ? 'selected' : ''}>جميع الفقرات (${availableParagraphs.length} فقرة)</option>`,
            ...availableParagraphs.map(p => `<option value="${esc(p.id)}" ${state.selectedParagraphId === p.id ? 'selected' : ''}>${esc(p.title)}</option>`)
        ].join('');

        // المعطيات البيداغوجية الرسمية للدرس (التوجيهات التربوية 2007 + المذكرة 142-08)
        const officialMeta = getLessonOfficialMeta(state.levelKey, activeLesson, cls);
        const lessonCompletion = activeLesson ? countLessonCompletedItems(cls, activeLesson) : { total: 0, done: 0 };
        const lessonPct = lessonCompletion.total > 0 ? Math.round((lessonCompletion.done / lessonCompletion.total) * 100) : 0;

        // بناء شجرة المحاور والفقرات وعناصر الإنجاز بوضع العلامة
        let treeHtml = '';
        if (!activeLesson) {
            treeHtml = `<div style="padding:24px; text-align:center; color:#64748b; font-size:0.84rem; font-weight:700;">لا توجد دروس مبرمجة في هذا القسم حالياً.</div>`;
        } else {
            treeHtml = visibleAxes.map((ax, axIdx) => {
                const filteredParas = state.selectedParagraphId === 'all'
                    ? (ax.paragraphs || [])
                    : (ax.paragraphs || []).filter(p => p.id === state.selectedParagraphId);
                if (filteredParas.length === 0) return '';

                // حساب حالة التحديد للمحور
                const axItemKeys = [];
                (ax.paragraphs || []).forEach(p => {
                    (p.items || []).forEach((_, iIdx) => axItemKeys.push(makeItemKey(activeLesson.id, ax.id, p.id, iIdx)));
                });
                const axSelectedCount = axItemKeys.filter(k => state.pendingChecks.has(k)).length;
                const axDoneCount = axItemKeys.filter(k => cls && getClassCheckRecord(cls, k)).length;
                const allAxSelected = axItemKeys.length > 0 && axSelectedCount === axItemKeys.length;

                const parasHtml = filteredParas.map(p => {
                    const pKeys = (p.items || []).map((_, iIdx) => makeItemKey(activeLesson.id, ax.id, p.id, iIdx));
                    const pSelectedCount = pKeys.filter(k => state.pendingChecks.has(k)).length;
                    const pDoneCount = pKeys.filter(k => cls && getClassCheckRecord(cls, k)).length;
                    const allPSelected = pKeys.length > 0 && pSelectedCount === pKeys.length;
                    const customInputId = `scCustomItem_${activeLesson.id}_${ax.id}_${p.id}`.replace(/[^a-zA-Z0-9_-]/g, '_');

                    const itemsHtml = (p.items || []).map((itemLabel, iIdx) => {
                        const key = makeItemKey(activeLesson.id, ax.id, p.id, iIdx);
                        const isChecked = state.pendingChecks.has(key);
                        const prevRec = cls ? getClassCheckRecord(cls, key) : null;

                        const bg = isChecked
                            ? '#ecfdf5'
                            : (prevRec ? '#f8fafc' : '#ffffff');
                        const border = isChecked
                            ? '#059669'
                            : (prevRec ? '#cbd5e1' : '#e2e8f0');
                        const textColor = isChecked
                            ? '#065f46'
                            : (prevRec ? '#64748b' : '#0f172a');

                        return `
                            <label style="display:inline-flex; align-items:center; gap:7px; padding:7px 11px; min-height:36px; border-radius:8px; border:1.5px solid ${border}; background:${bg}; color:${textColor}; cursor:pointer; font-size:0.81rem; font-weight:700; transition:background 0.15s, border-color 0.15s; user-select:none;">
                                <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="window.StructuredCahier.togglePendingItem('${esc(key)}')" style="width:16px; height:16px; accent-color:#059669; cursor:pointer; margin:0; flex-shrink:0;" />
                                <span dir="${isFr ? 'ltr' : 'rtl'}" style="${prevRec && !isChecked ? 'text-decoration:line-through; opacity:0.85;' : ''}">${esc(itemLabel)}</span>
                                ${prevRec ? `<span style="font-size:0.69rem; color:#047857; font-weight:800; font-variant-numeric:tabular-nums;">✓ ${esc(formatShortDate(prevRec.date))}</span>` : ''}
                            </label>
                        `;
                    }).join('');

                    return `
                        <div style="padding:10px 12px; border-top:1px solid #f1f5f9;">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
                                <label style="display:inline-flex; align-items:center; gap:8px; cursor:pointer; font-size:0.85rem; font-weight:800; color:#047857;">
                                    <input type="checkbox" ${allPSelected ? 'checked' : ''} onchange="window.StructuredCahier.toggleParagraphItems('${esc(activeLesson.id)}', '${esc(ax.id)}', '${esc(p.id)}', this.checked)" style="width:16px; height:16px; accent-color:#047857; cursor:pointer; margin:0;" />
                                    <span dir="${isFr ? 'ltr' : 'rtl'}" style="text-decoration:underline; text-underline-offset:4px;">${esc(p.title)}</span>
                                </label>
                                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                    <span style="font-size:0.72rem; color:#64748b; font-weight:700; font-variant-numeric:tabular-nums;">
                                        ${pSelectedCount > 0 ? `مختار: ${pSelectedCount}/${pKeys.length}` : ''}
                                        ${pSelectedCount > 0 && pDoneCount > 0 ? ' · ' : ''}
                                        ${pDoneCount > 0 ? `منجز سابقاً: ${pDoneCount}/${pKeys.length}` : ''}
                                    </span>
                                    <div style="display:inline-flex; align-items:center; gap:4px;">
                                        <input type="text" id="${esc(customInputId)}" placeholder="${isFr ? '+ Ex. 4 p.38...' : '+ تمرين 4 ص 38...'}" onkeydown="if(event.key==='Enter'){event.preventDefault();window.StructuredCahier.addCustomItemFromInput('${esc(activeLesson.id)}','${esc(ax.id)}','${esc(p.id)}','${esc(customInputId)}');}" style="width:128px; padding:3px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.72rem; color:#0f172a;" />
                                        <button type="button" onclick="window.StructuredCahier.addCustomItemFromInput('${esc(activeLesson.id)}','${esc(ax.id)}','${esc(p.id)}','${esc(customInputId)}')" title="إضافة عنصر أو تمرين مخصص لهذه الفقرة وتحديده فوراً" style="padding:3px 8px; border-radius:6px; border:1px solid #a7f3d0; background:#ecfdf5; color:#047857; font-family:'Cairo',sans-serif; font-size:0.72rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                                            + إضافة
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div style="display:flex; flex-wrap:wrap; gap:7px; padding-right:22px;">
                                ${itemsHtml}
                            </div>
                        </div>
                    `;
                }).join('');

                return `
                    <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; overflow:hidden; margin-bottom:10px;">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; padding:10px 14px; background:#fef2f2; border-bottom:1px solid #fecaca;">
                            <label style="display:inline-flex; align-items:center; gap:8px; cursor:pointer; font-size:0.9rem; font-weight:900; color:#991b1b;">
                                <input type="checkbox" ${allAxSelected ? 'checked' : ''} onchange="window.StructuredCahier.toggleAxisItems('${esc(activeLesson.id)}', '${esc(ax.id)}', this.checked)" style="width:17px; height:17px; accent-color:#991b1b; cursor:pointer; margin:0;" />
                                <span dir="${isFr ? 'ltr' : 'rtl'}">${axIdx + 1}. ${esc(ax.title)}</span>
                            </label>
                            <div style="display:flex; align-items:center; gap:10px; font-size:0.73rem; font-weight:800; color:#7f1d1d; font-variant-numeric:tabular-nums;">
                                <span>منجز: ${axDoneCount}/${axItemKeys.length}</span>
                                <button type="button" onclick="window.StructuredCahier.selectRemainingInAxis('${esc(activeLesson.id)}', '${esc(ax.id)}')" style="padding:3px 9px; border-radius:6px; border:1px solid #fca5a5; background:#ffffff; color:#991b1b; font-family:'Cairo',sans-serif; font-size:0.72rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                                    تحديد المتبقي غير المنجز
                                </button>
                            </div>
                        </div>
                        <div>${parasHtml}</div>
                    </div>
                `;
            }).join('');
        }

        // شريط التأطير البيداغوجي الرسمي (التوجيهات التربوية 2007 + المذكرة 142-08)
        const pedagogicalReferenceStripHtml = (state.part === 'lessons' && activeLesson) ? `
            <div style="background:#ffffff; border:1px solid #cbd5e1; border-right:4px solid #1e3a8a; border-radius:9px; padding:9px 12px; margin-bottom:12px;">
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; font-size:0.76rem; color:#334155; font-weight:700; font-variant-numeric:tabular-nums; margin-bottom:5px;">
                    <span>الغلاف الزمني الرسمي للدرس: <strong style="color:#0f172a;">${officialMeta.loggedHours} س منجزة / ${officialMeta.plannedHours} س مقررة</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>تقدم فقرات الدرس: <strong style="color:#047857;">${lessonCompletion.done}/${lessonCompletion.total} (${lessonPct}%)</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>المعامل والحصص: <strong style="color:#1e3a8a;">معامل ${officialMeta.coefficient} (${officialMeta.weeklyHours} س/أسبوع)</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>المذكرة 142-08: <strong style="color:#b45309;">${esc(officialMeta.examTarget)}</strong></span>
                </div>
                <div style="font-size:0.74rem; color:#475569; line-height:1.45;">
                    <strong style="color:#0f172a;">الكفاية التربوية المستهدفة (التوجيهات التربوية 2007):</strong> ${esc(officialMeta.competency)}
                </div>
            </div>
        ` : '';

        // شريط الأقسام المتوازية
        const parallelClassesHtml = parallelClasses.length > 1 ? `
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; padding:8px 12px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:10px;">
                <span style="font-size:0.77rem; font-weight:800; color:#334155;">تطبيق الحصة على الأقسام:</span>
                ${parallelClasses.map(cName => {
                    const checked = state.parallelTargets.has(cName);
                    return `
                        <label style="display:inline-flex; align-items:center; gap:5px; padding:4px 10px; border-radius:6px; border:1px solid ${checked ? '#2563eb' : '#cbd5e1'}; background:${checked ? '#eff6ff' : '#ffffff'}; color:${checked ? '#1d4ed8' : '#334155'}; font-size:0.76rem; font-weight:800; cursor:pointer;">
                            <input type="checkbox" ${checked ? 'checked' : ''} onchange="window.StructuredCahier.toggleParallelTarget('${esc(cName)}')" style="accent-color:#2563eb; margin:0; cursor:pointer;" />
                            <span>${esc(cName)}</span>
                        </label>
                    `;
                }).join('')}
            </div>
        ` : '';

        host.innerHTML = `
            <div style="background:#f8fafc; border:1.5px solid #cbd5e1; border-radius:12px; padding:14px; margin-bottom:14px;">
                <!-- Header row: Part selector + Language toggle -->
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; padding-bottom:10px; margin-bottom:12px; border-bottom:1px solid #e2e8f0;">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <span style="font-size:0.9rem; font-weight:900; color:#0f172a;">الاختيار الهيكلي للدرس والمحاور والفقرات (بدون كتابة)</span>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <div style="display:inline-flex; background:#e2e8f0; padding:3px; border-radius:8px; gap:2px;">
                            <button type="button" onclick="window.StructuredCahier.setLang('ar')" style="padding:4px 11px; border-radius:6px; border:none; font-family:'Cairo',sans-serif; font-size:0.75rem; font-weight:800; cursor:pointer; background:${state.lang === 'ar' ? '#ffffff' : 'transparent'}; color:${state.lang === 'ar' ? '#0f172a' : '#475569'};">العربية</button>
                            <button type="button" onclick="window.StructuredCahier.setLang('fr')" style="padding:4px 11px; border-radius:6px; border:none; font-family:'Cairo',sans-serif; font-size:0.75rem; font-weight:800; cursor:pointer; background:${state.lang === 'fr' ? '#ffffff' : 'transparent'}; color:${state.lang === 'fr' ? '#0f172a' : '#475569'};">BIOF (Français)</button>
                        </div>
                    </div>
                </div>

                <!-- 4-Part Official Cahier Tabs -->
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:12px;">
                    ${[
                        { id: 'lessons', label: 'الجزء 2: الدروس والمحاور' },
                        { id: 'startup', label: 'الجزء 1: انطلاق السنة والتشخيصي' },
                        { id: 'exams', label: 'الجزء 3: المراقبة المستمرة (مذكرة 142-08)' },
                        { id: 'appendix', label: 'الجزء 4: السلسلات والنماذج التجريبية' }
                    ].map(tab => `
                        <button type="button" onclick="window.StructuredCahier.setPart('${tab.id}')" style="padding:6px 12px; border-radius:7px; border:1px solid ${state.part === tab.id ? '#1d4ed8' : '#cbd5e1'}; background:${state.part === tab.id ? '#eff6ff' : '#ffffff'}; color:${state.part === tab.id ? '#1d4ed8' : '#475569'}; font-family:'Cairo',sans-serif; font-size:0.77rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            ${tab.label}
                        </button>
                    `).join('')}
                </div>

                <!-- 5 Cascading Dropdowns Row -->
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px; margin-bottom:12px;">
                    ${state.part === 'lessons' ? `
                        <div>
                            <label style="display:block; font-size:0.76rem; font-weight:800; color:#334155; margin-bottom:4px;">1. المسلك والمستوى:</label>
                            <select onchange="window.StructuredCahier.setLevel(this.value)" style="width:100%; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.82rem; font-weight:700; color:#0f172a;">
                                ${trackOptions}
                            </select>
                        </div>
                        <div>
                            <label style="display:block; font-size:0.76rem; font-weight:800; color:#334155; margin-bottom:4px;">2. الأسدس (الدورة):</label>
                            <select onchange="window.StructuredCahier.setSemester(this.value)" style="width:100%; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.82rem; font-weight:700; color:#0f172a;">
                                <option value="s1" ${state.semester === 's1' ? 'selected' : ''}>الأسدس الأول</option>
                                <option value="s2" ${state.semester === 's2' ? 'selected' : ''}>الأسدس الثاني</option>
                                <option value="all" ${state.semester === 'all' ? 'selected' : ''}>جميع دروس السنة</option>
                            </select>
                        </div>
                    ` : ''}
                    <div>
                        <label style="display:block; font-size:0.76rem; font-weight:800; color:#991b1b; margin-bottom:4px;">${state.part === 'lessons' ? '3. اختيار الدرس:' : 'اختيار الموضوع:'}</label>
                        <select onchange="window.StructuredCahier.setLesson(this.value)" style="width:100%; padding:8px 10px; border-radius:8px; border:1.5px solid #fca5a5; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.83rem; font-weight:800; color:#0f172a;">
                            ${lessonOptions}
                        </select>
                    </div>
                    <div>
                        <label style="display:block; font-size:0.76rem; font-weight:800; color:#047857; margin-bottom:4px;">${state.part === 'lessons' ? '4. اختيار المحور:' : 'تصفية المحور:'}</label>
                        <select onchange="window.StructuredCahier.setAxis(this.value)" style="width:100%; padding:8px 10px; border-radius:8px; border:1.5px solid #6ee7b7; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.82rem; font-weight:700; color:#0f172a;">
                            ${axisOptions}
                        </select>
                    </div>
                    <div>
                        <label style="display:block; font-size:0.76rem; font-weight:800; color:#1d4ed8; margin-bottom:4px;">${state.part === 'lessons' ? '5. اختيار الفقرة:' : 'تصفية الفقرة:'}</label>
                        <select onchange="window.StructuredCahier.setParagraph(this.value)" style="width:100%; padding:8px 10px; border-radius:8px; border:1.5px solid #93c5fd; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.82rem; font-weight:700; color:#0f172a;">
                            ${paragraphOptions}
                        </select>
                    </div>
                </div>

                ${pedagogicalReferenceStripHtml}

                <!-- Quick Selection Toolbar -->
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:10px; padding:7px 10px; background:#ffffff; border:1px solid #e2e8f0; border-radius:8px;">
                    <div style="font-size:0.78rem; font-weight:800; color:#334155; font-variant-numeric:tabular-nums;">
                        ضع علامة (✓) على الفقرات وعناصر الإنجاز المقررة في هذه الحصة —
                        <span style="color:${checkedCount > 0 ? '#059669' : '#64748b'};">المحدد حالياً: ${checkedCount} عنصر</span>
                    </div>
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <button type="button" onclick="window.StructuredCahier.selectNextPendingBatch()" style="padding:5px 10px; border-radius:6px; border:1px solid #86efac; background:#f0fdf4; color:#15803d; font-family:'Cairo',sans-serif; font-size:0.74rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            اقتراح الفقرة الموالية تلقائياً
                        </button>
                        <button type="button" onclick="window.StructuredCahier.clearPendingChecks()" style="padding:5px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#f8fafc; color:#475569; font-family:'Cairo',sans-serif; font-size:0.74rem; font-weight:700; cursor:pointer; white-space:nowrap;">
                            مسح العلامات
                        </button>
                    </div>
                </div>

                <!-- Interactive 3-Level Checklist Tree (Axis -> Paragraph -> Didactic Items) -->
                <div style="max-height:420px; overflow-y:auto; padding-left:4px; margin-bottom:12px;">
                    ${treeHtml}
                </div>

                <!-- Zero-Typing Homework & Observation Presets -->
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-bottom:12px;">
                    <div>
                        <label style="display:block; font-size:0.75rem; font-weight:800; color:#92400e; margin-bottom:4px;">الواجب المنزلي (اختيار سريع بدون كتابة):</label>
                        <select id="scQuickHomeworkSelect" onchange="window.StructuredCahier.applyQuickHomework(this.value)" style="width:100%; padding:7px 10px; border-radius:8px; border:1px solid #fde68a; background:#fffbeb; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700; color:#78350f;">
                            <option value="">— بدون واجب منزلي محدد —</option>
                            <option value="إنجاز التمارين التطبيقية المقترحة في السلسلة">إنجاز التمارين التطبيقية المقترحة في السلسلة</option>
                            <option value="إنجاز تمارين التثبيت من الكتاب المدرسي">إنجاز تمارين التثبيت من الكتاب المدرسي</option>
                            <option value="تحضير النشاط التمهيدي للفقرة الموالية">تحضير النشاط التمهيدي للفقرة الموالية</option>
                            <option value="إنجاز الفرض المنزلي في الآجال المحددة">إنجاز الفرض المنزلي في الآجال المحددة</option>
                            <option value="مراجعة الدرس استعداداً للفرض المحروس">مراجعة الدرس استعداداً للفرض المحروس</option>
                            <option value="Exercices d'application de la série">Exercices d'application de la série (BIOF)</option>
                            <option value="Préparer le devoir libre à domicile">Préparer le devoir libre à domicile (BIOF)</option>
                        </select>
                    </div>
                    <div>
                        <label style="display:block; font-size:0.75rem; font-weight:800; color:#334155; margin-bottom:4px;">ملاحظة الحصة (اختيار سريع بدون كتابة):</label>
                        <select id="scQuickNotesSelect" onchange="window.StructuredCahier.applyQuickNote(this.value)" style="width:100%; padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700; color:#334155;">
                            <option value="">— بدون ملاحظة —</option>
                            <option value="إنجاز وفق التوزيع السنوي وبوتيرة منتظمة">إنجاز وفق التوزيع السنوي وبوتيرة منتظمة</option>
                            <option value="تفاعل إيجابي واستيعاب جيد للمفاهيم">تفاعل إيجابي واستيعاب جيد للمفاهيم</option>
                            <option value="استكمال التطبيقات في الحصة الموالية">استكمال التطبيقات في الحصة الموالية</option>
                            <option value="يستلزم حصة دعم وتثبيت إضافية">يستلزم حصة دعم وتثبيت إضافية</option>
                            <option value="Séance réalisée conformément à la progression annuelle">Séance réalisée conformément à la progression (BIOF)</option>
                        </select>
                    </div>
                </div>

                ${parallelClassesHtml}

                <!-- Action Bar -->
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; padding-top:10px; border-top:1px solid #e2e8f0;">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <button type="button" onclick="window.StructuredCahier.saveCheckedSessionDirectly()" style="padding:9px 18px; border-radius:8px; border:none; background:#059669; color:#ffffff; font-family:'Cairo',sans-serif; font-size:0.85rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            ✓ اعتماد وحفظ الحصة فوراً (${checkedCount > 0 ? checkedCount + ' عنصر' : 'حدد العناصر'})
                        </button>
                        <button type="button" onclick="window.StructuredCahier.fillManualFormFromChecks()" style="padding:9px 14px; border-radius:8px; border:1px solid #93c5fd; background:#eff6ff; color:#1d4ed8; font-family:'Cairo',sans-serif; font-size:0.82rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            تعبئة النموذج للمراجعة أو إضافة LaTeX
                        </button>
                    </div>
                    <button type="button" onclick="window.StructuredCahier.toggleManualEditor()" style="padding:7px 12px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#475569; font-family:'Cairo',sans-serif; font-size:0.78rem; font-weight:700; cursor:pointer; white-space:nowrap;">
                        ${state.showManualEditor ? 'إخفاء التحرير اليدوي المتقدم ▲' : 'إظهار التحرير اليدوي المتقدم (LaTeX / كتابة حرة) ▼'}
                    </button>
                </div>
            </div>
        `;
    }

    // =========================================================================
    // 6. تصيير الواجهة 2: دفتر النصوص الشبكي التفاعلي (مطابق حرفياً للملف المرفق)
    // =========================================================================
    function renderInteractiveMatrixView() {
        const host = document.getElementById('structuredCahierMatrixHost');
        if (!host) return;

        const cls = document.getElementById('lessonLogClassSelect')?.value || '';
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackKeys = Object.keys(cur);
        const trackObj = cur[state.levelKey] || cur.TCS || {};
        const trackTitle = trackObj.shortName || trackObj.name || state.levelKey;
        const parallelClasses = getParallelClassesForLevel(state.levelKey, cls);
        const lessons = getFilteredLessons();
        const isFr = state.lang === 'fr';
        const activeWeek = computeSchoolWeekNumber(state.matrixDate);
        const searchQ = String(state.matrixSearch || '').trim().toLowerCase();

        const displayedLessons = state.matrixLessonId === 'all'
            ? lessons
            : lessons.filter(l => l.id === state.matrixLessonId);

        // إحصائيات التقدم لكل قسم متوازي
        const classProgressBadges = parallelClasses.map(cName => {
            let tot = 0, dn = 0;
            lessons.forEach(l => {
                const c = countLessonCompletedItems(cName, l);
                tot += c.total;
                dn += c.done;
            });
            const pct = tot > 0 ? Math.round((dn / tot) * 100) : 0;
            return `
                <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; padding:8px 12px; min-width:135px;">
                    <div style="font-size:0.78rem; font-weight:800; color:#0f172a; margin-bottom:4px;">${esc(cName)}</div>
                    <div style="display:flex; align-items:center; justify-content:space-between; font-size:0.73rem; font-weight:700; color:#047857; font-variant-numeric:tabular-nums; margin-bottom:4px;">
                        <span>${dn}/${tot} عنصر</span>
                        <span>${pct}%</span>
                    </div>
                    <div style="height:5px; background:#e2e8f0; border-radius:4px; overflow:hidden;">
                        <div style="width:${pct}%; height:100%; background:#059669;"></div>
                    </div>
                </div>
            `;
        }).join('');

        // بناء صفوف الجدول الشبكي المطابق للملف المرفق
        const rowsHtml = [];
        displayedLessons.forEach(lesson => {
            // صف عنوان الدرس (أحمر عريض متوسط مثل الملف المرفق)
            rowsHtml.push(`
                <tr style="background:#fef2f2; border-top:2px solid #991b1b; border-bottom:1.5px solid #fecaca;">
                    <td colspan="${parallelClasses.length + 3}" style="padding:11px 14px; text-align:center;">
                        <div style="font-size:1.05rem; font-weight:900; color:#b91c1c;" dir="${isFr ? 'ltr' : 'rtl'}">
                            ${lesson.order ? lesson.order + ' — ' : ''}${esc(lesson.title)}
                        </div>
                    </td>
                </tr>
            `);

            (lesson.axes || []).forEach(ax => {
                // صف المحور الرئيسي (أحمر داكن عريض)
                rowsHtml.push(`
                    <tr style="background:#fff7ed; border-bottom:1px solid #fed7aa;">
                        <td style="padding:7px 8px; text-align:center; font-size:0.72rem; color:#9a3412; font-weight:800; border-left:1px dashed #cbd5e1;">—</td>
                        <td style="padding:8px 12px; font-size:0.9rem; font-weight:900; color:#991b1b; border-left:1px dashed #cbd5e1;" dir="${isFr ? 'ltr' : 'rtl'}">
                            ${esc(ax.title)}
                        </td>
                        ${parallelClasses.map(cName => {
                            const axKeys = [];
                            (ax.paragraphs || []).forEach(p => (p.items || []).forEach((_, idx) => axKeys.push(makeItemKey(lesson.id, ax.id, p.id, idx))));
                            const doneCnt = axKeys.filter(k => getClassCheckRecord(cName, k)).length;
                            const allDone = axKeys.length > 0 && doneCnt === axKeys.length;
                            return `
                                <td style="padding:6px; text-align:center; border-left:1px dashed #cbd5e1; font-variant-numeric:tabular-nums;">
                                    <button type="button" onclick="window.StructuredCahier.toggleMatrixAxisForClass('${esc(cName)}', '${esc(lesson.id)}', '${esc(ax.id)}', ${!allDone})" title="تحديد / إلغاء كافة عناصر هذا المحور للقسم ${esc(cName)}" style="padding:3px 7px; border-radius:5px; border:1px solid ${allDone ? '#059669' : '#cbd5e1'}; background:${allDone ? '#d1fae5' : '#ffffff'}; color:${allDone ? '#065f46' : '#64748b'}; font-family:'Cairo',sans-serif; font-size:0.7rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                                        ${allDone ? '✓ الكل' : `${doneCnt}/${axKeys.length}`}
                                    </button>
                                </td>
                            `;
                        }).join('')}
                        <td style="padding:6px 8px; font-size:0.72rem; color:#9a3412; font-weight:700;">محور رئيسي</td>
                    </tr>
                `);

                (ax.paragraphs || []).forEach(p => {
                    // فلتر البحث إن وجد
                    if (searchQ) {
                        const hay = `${lesson.title} ${ax.title} ${p.title} ${(p.items || []).join(' ')}`.toLowerCase();
                        if (!hay.includes(searchQ)) return;
                    }

                    // صف الفقرة المرقمة (أخضر مسطر مطابق للملف المرفق)
                    rowsHtml.push(`
                        <tr style="background:#f0fdf4; border-bottom:1px solid #bbf7d0;">
                            <td style="padding:6px 8px; text-align:center; font-size:0.72rem; color:#047857; font-weight:700; border-left:1px dashed #cbd5e1;"></td>
                            <td style="padding:7px 14px; font-size:0.85rem; font-weight:800; color:#047857; text-decoration:underline; text-underline-offset:4px; border-left:1px dashed #cbd5e1;" dir="${isFr ? 'ltr' : 'rtl'}">
                                ${esc(p.title)}
                            </td>
                            ${parallelClasses.map(cName => {
                                const pKeys = (p.items || []).map((_, idx) => makeItemKey(lesson.id, ax.id, p.id, idx));
                                const doneCnt = pKeys.filter(k => getClassCheckRecord(cName, k)).length;
                                const allDone = pKeys.length > 0 && doneCnt === pKeys.length;
                                return `
                                    <td style="padding:5px; text-align:center; border-left:1px dashed #cbd5e1;">
                                        <button type="button" onclick="window.StructuredCahier.toggleMatrixParagraphForClass('${esc(cName)}', '${esc(lesson.id)}', '${esc(ax.id)}', '${esc(p.id)}', ${!allDone})" title="تأشير / إلغاء الفقرة كاملة للقسم ${esc(cName)}" style="padding:2px 7px; border-radius:5px; border:1px solid ${allDone ? '#047857' : '#a7f3d0'}; background:${allDone ? '#059669' : '#ffffff'}; color:${allDone ? '#ffffff' : '#047857'}; font-family:'Cairo',sans-serif; font-size:0.7rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                                            ${allDone ? '✓ منجز' : '✓ الفقرة'}
                                        </button>
                                    </td>
                                `;
                            }).join('')}
                            <td style="padding:6px 8px; font-size:0.7rem; color:#047857;"></td>
                        </tr>
                    `);

                    // صفوف العناصر الديداكتيكية (نشاط، تعريف، خاصية، مثال، تطبيق، تمارين...)
                    (p.items || []).forEach((itemLabel, iIdx) => {
                        const itemKey = makeItemKey(lesson.id, ax.id, p.id, iIdx);
                        const savedNote = getItemMetaNote(state.levelKey, itemKey);
                        let weekVal = getItemWeekStamp(state.levelKey, itemKey);
                        if (!weekVal) {
                            for (const cName of parallelClasses) {
                                const rec = getClassCheckRecord(cName, itemKey);
                                if (rec && rec.week) { weekVal = String(rec.week); break; }
                            }
                        }

                        rowsHtml.push(`
                            <tr style="border-bottom:1px solid ${state.matrixNotebookStyle ? '#bae6fd' : '#e2e8f0'}; background:${state.matrixNotebookStyle ? 'rgba(255,255,255,0.82)' : '#ffffff'};">
                                <td style="padding:6px 6px; text-align:center; font-size:0.75rem; font-weight:800; color:#1e40af; border-left:1px dashed #94a3b8; font-variant-numeric:tabular-nums;">
                                    ${weekVal ? `أ ${esc(weekVal)}` : '—'}
                                </td>
                                <td style="padding:7px 22px 7px 10px; font-size:0.83rem; font-weight:700; color:#0f172a; border-left:1px dashed #94a3b8;" dir="${isFr ? 'ltr' : 'rtl'}">
                                    <span style="text-decoration:underline; text-decoration-color:#cbd5e1; text-underline-offset:3px;">${isFr ? '☞ ' : '• '}${esc(itemLabel)}</span>
                                </td>
                                ${parallelClasses.map(cName => {
                                    const rec = getClassCheckRecord(cName, itemKey);
                                    return `
                                        <td style="padding:5px 6px; text-align:center; border-left:1px dashed #94a3b8; vertical-align:middle;">
                                            <div style="display:inline-flex; align-items:center; justify-content:center; gap:5px;">
                                                <input type="checkbox" ${rec ? 'checked' : ''} onchange="window.StructuredCahier.toggleMatrixCell('${esc(cName)}', '${esc(lesson.id)}', '${esc(ax.id)}', '${esc(p.id)}', ${iIdx}, this.checked)" aria-label="${esc(itemLabel)} - ${esc(cName)}" style="width:17px; height:17px; accent-color:#059669; cursor:pointer; margin:0;" />
                                                ${rec ? `
                                                    <input type="date" value="${esc(rec.date || '')}" onchange="window.StructuredCahier.updateMatrixCellDate('${esc(cName)}', '${esc(lesson.id)}', '${esc(itemKey)}', this.value)" title="تعديل تاريخ الإنجاز" style="width:106px; padding:2px 4px; border:1px solid #a7f3d0; border-radius:5px; background:#ecfdf5; color:#065f46; font-size:0.71rem; font-weight:800; font-variant-numeric:tabular-nums;" />
                                                ` : `<span style="font-size:0.7rem; color:#cbd5e1;">—</span>`}
                                            </div>
                                        </td>
                                    `;
                                }).join('')}
                                <td style="padding:4px 6px;">
                                    <select onchange="window.StructuredCahier.updateMatrixNote('${esc(itemKey)}', this.value)" style="width:100%; min-width:105px; padding:4px 6px; border-radius:6px; border:1px solid #e2e8f0; background:#f8fafc; font-family:'Cairo',sans-serif; font-size:0.73rem; font-weight:700; color:#334155;">
                                        <option value="" ${!savedNote ? 'selected' : ''}>—</option>
                                        <option value="تم الإنجاز" ${savedNote === 'تم الإنجاز' ? 'selected' : ''}>تم الإنجاز</option>
                                        <option value="قيد الاستكمال" ${savedNote === 'قيد الاستكمال' ? 'selected' : ''}>قيد الاستكمال</option>
                                        <option value="حصة تمارين" ${savedNote === 'حصة تمارين' ? 'selected' : ''}>حصة تمارين</option>
                                        <option value="دعم ومعالجة" ${savedNote === 'دعم ومعالجة' ? 'selected' : ''}>دعم ومعالجة</option>
                                        <option value="فرض محروس" ${savedNote === 'فرض محروس' ? 'selected' : ''}>فرض محروس</option>
                                    </select>
                                </td>
                            </tr>
                        `);
                    });
                });
            });
        });

        const notebookBgStyle = state.matrixNotebookStyle
            ? 'background-color:#ffffff; background-image: linear-gradient(to right, rgba(56,189,248,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.14) 1px, transparent 1px); background-size: 20px 20px;'
            : 'background-color:#ffffff;';

        host.innerHTML = `
            <div class="card" style="border:1.5px solid #cbd5e1; border-radius:14px; padding:16px; background:#ffffff;">
                <!-- Matrix Toolbar -->
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; padding-bottom:12px; margin-bottom:12px; border-bottom:1px solid #e2e8f0;">
                    <div>
                        <h3 style="margin:0; font-size:1.05rem; font-weight:900; color:#0f172a;">
                            دفتر النصوص الشبكي التفاعلي — ${esc(trackTitle)}
                        </h3>
                        <p style="margin:2px 0 0 0; font-size:0.78rem; color:#64748b;">
                            انقر على أي خانة لوضع علامة (✓) وختم تاريخ الإنجاز مباشرة للأقسام المتوازية مع مزامنة فورية لأرشيف الحصص
                        </p>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.78rem; font-weight:800; color:#0f172a; background:#f8fafc; border:1px solid #cbd5e1; padding:6px 10px; border-radius:8px;">
                            <span>تاريخ الختم السريع:</span>
                            <input type="date" value="${esc(state.matrixDate)}" onchange="window.StructuredCahier.setMatrixDate(this.value)" style="border:none; background:transparent; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:800; color:#1d4ed8;" />
                            <span style="color:#047857; font-size:0.73rem;">(أسبوع ${activeWeek})</span>
                        </label>
                        <button type="button" onclick="window.StructuredCahier.toggleMatrixNotebookStyle()" style="padding:7px 11px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-family:'Cairo',sans-serif; font-size:0.77rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            ${state.matrixNotebookStyle ? 'خلفية ورق الدفتر ✓' : 'خلفية بيضاء نظيفة'}
                        </button>
                        <button type="button" onclick="window.StructuredCahier.printStructuredMatrix(false)" style="padding:8px 13px; border-radius:8px; border:none; background:#059669; color:#ffffff; font-family:'Cairo',sans-serif; font-size:0.79rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            طباعة الجزء المعروض PDF
                        </button>
                        <button type="button" onclick="window.StructuredCahier.printStructuredMatrix(true)" style="padding:8px 13px; border-radius:8px; border:1px solid #1e3a8a; background:#1e3a8a; color:#ffffff; font-family:'Cairo',sans-serif; font-size:0.79rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            طباعة الدفتر الكامل (4 أجزاء)
                        </button>
                    </div>
                </div>

                <!-- Filters Row -->
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:8px; margin-bottom:12px;">
                    <select onchange="window.StructuredCahier.setPart(this.value)" style="padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700;">
                        <option value="lessons" ${state.part === 'lessons' ? 'selected' : ''}>الجزء 2: الدروس</option>
                        <option value="startup" ${state.part === 'startup' ? 'selected' : ''}>الجزء 1: انطلاق السنة</option>
                        <option value="exams" ${state.part === 'exams' ? 'selected' : ''}>الجزء 3: المراقبة المستمرة</option>
                        <option value="appendix" ${state.part === 'appendix' ? 'selected' : ''}>الجزء 4: الملحق</option>
                    </select>
                    <select onchange="window.StructuredCahier.setLevel(this.value)" style="padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700;">
                        ${trackKeys.map(k => `<option value="${esc(k)}" ${k === state.levelKey ? 'selected' : ''}>${esc((cur[k] && (cur[k].shortName || cur[k].name)) || k)}</option>`).join('')}
                    </select>
                    <select onchange="window.StructuredCahier.setLang(this.value)" style="padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700;">
                        <option value="ar" ${state.lang === 'ar' ? 'selected' : ''}>المسار العام (العربية)</option>
                        <option value="fr" ${state.lang === 'fr' ? 'selected' : ''}>مسار دولي خيار فرنسية (BIOF)</option>
                    </select>
                    <select onchange="window.StructuredCahier.setSemester(this.value)" style="padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700;">
                        <option value="s1" ${state.semester === 's1' ? 'selected' : ''}>الأسدس الأول</option>
                        <option value="s2" ${state.semester === 's2' ? 'selected' : ''}>الأسدس الثاني</option>
                        <option value="all" ${state.semester === 'all' ? 'selected' : ''}>جميع الدروس</option>
                    </select>
                    <select onchange="window.StructuredCahier.setMatrixLesson(this.value)" style="padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700;">
                        <option value="all" ${state.matrixLessonId === 'all' ? 'selected' : ''}>عرض جميع الدروس (${lessons.length})</option>
                        ${lessons.map(l => `<option value="${esc(l.id)}" ${state.matrixLessonId === l.id ? 'selected' : ''}>${l.order ? l.order + '. ' : ''}${esc(l.title)}</option>`).join('')}
                    </select>
                    <input type="text" value="${esc(state.matrixSearch)}" oninput="window.StructuredCahier.setMatrixSearch(this.value)" placeholder="بحث في المحاور والفقرات..." style="padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Cairo',sans-serif; font-size:0.8rem;" />
                </div>

                <!-- Parallel Classes Progress Strip -->
                <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
                    ${classProgressBadges}
                </div>

                <!-- Authentic Structured Cahier Grid -->
                <div style="overflow-x:auto; border:1.5px solid #94a3b8; border-radius:10px; ${notebookBgStyle}">
                    <table style="width:100%; border-collapse:collapse; min-width:760px;">
                        <thead>
                            <tr style="background:#e0f2fe; border-bottom:2px solid #64748b;">
                                <th rowspan="2" style="width:72px; padding:10px 6px; font-size:0.78rem; font-weight:900; color:#0f172a; text-align:center; border-left:1.5px solid #64748b;">أسبوع الإنجاز</th>
                                <th rowspan="2" style="padding:10px 14px; font-size:0.9rem; font-weight:900; color:#0f172a; text-align:center; border-left:1.5px solid #64748b;">المحتوى (موضوع الدرس والمحاور والفقرات)</th>
                                <th colspan="${Math.max(1, parallelClasses.length)}" style="padding:7px 10px; font-size:0.84rem; font-weight:900; color:#0f172a; text-align:center; border-left:1.5px solid #64748b; border-bottom:1px dashed #64748b;">تاريخ الإنجاز حسب الأقسام المسندة</th>
                                <th rowspan="2" style="width:130px; padding:8px; font-size:0.8rem; font-weight:900; color:#0f172a; text-align:center;">
                                    <div>${state.semester === 's2' ? 'الأسدس: الثاني' : (state.semester === 's1' ? 'الأسدس: الأول' : 'الموسم الدراسي')}</div>
                                    <div style="font-size:0.76rem; border-top:1px dashed #64748b; margin-top:4px; padding-top:4px;">ملاحظات</div>
                                </th>
                            </tr>
                            <tr style="background:#f0f9ff; border-bottom:2px solid #64748b;">
                                ${parallelClasses.map(cName => `
                                    <th style="padding:7px 8px; font-size:0.8rem; font-weight:900; color:#1e3a8a; text-align:center; border-left:1px dashed #64748b; min-width:132px;">
                                        ${esc(cName)}
                                    </th>
                                `).join('')}
                            </tr>
                        </thead>
                        <tbody>
                            ${rowsHtml.join('')}
                        </tbody>
                    </table>
                </div>

                <!-- Official Visas Footer (مطابق لأسفل صفحات الملف المرفق) -->
                <div style="display:grid; grid-template-columns:1fr 1fr; margin-top:12px; border:1.5px solid #94a3b8; border-radius:8px; overflow:hidden; background:#fff7ed;">
                    <div style="padding:12px 16px; border-left:1.5px solid #94a3b8; min-height:68px;">
                        <div style="font-size:0.82rem; font-weight:900; color:#0f172a; text-align:center; text-decoration:underline; text-underline-offset:4px;">
                            ملاحظات السيد مفتش المادة
                        </div>
                    </div>
                    <div style="padding:12px 16px; min-height:68px;">
                        <div style="font-size:0.82rem; font-weight:900; color:#0f172a; text-align:center; text-decoration:underline; text-underline-offset:4px;">
                            ملاحظات السيد مدير المؤسسة / الناظر
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // =========================================================================
    // 7. طباعة وتصدير PDF دفتر النصوص الشبكي الرسمي (مطابق للملفين المرفقين)
    // =========================================================================
    function buildPrintableRowsForLessonsList(lessonsList, parallelClasses, isFr) {
        const rows = [];
        lessonsList.forEach(lesson => {
            rows.push(`
                <tr class="lesson-row">
                    <td colspan="${parallelClasses.length + 3}" class="lesson-title-cell" dir="${isFr ? 'ltr' : 'rtl'}">${lesson.order ? lesson.order + ' — ' : ''}${esc(lesson.title)}</td>
                </tr>
            `);
            (lesson.axes || []).forEach(ax => {
                rows.push(`
                    <tr class="axis-row">
                        <td class="week-cell"></td>
                        <td class="axis-title-cell" dir="${isFr ? 'ltr' : 'rtl'}">${esc(ax.title)}</td>
                        ${parallelClasses.map(() => '<td class="date-cell"></td>').join('')}
                        <td class="note-cell"></td>
                    </tr>
                `);
                (ax.paragraphs || []).forEach(p => {
                    rows.push(`
                        <tr class="para-row">
                            <td class="week-cell"></td>
                            <td class="para-title-cell" dir="${isFr ? 'ltr' : 'rtl'}">${esc(p.title)}</td>
                            ${parallelClasses.map(() => '<td class="date-cell"></td>').join('')}
                            <td class="note-cell"></td>
                        </tr>
                    `);
                    (p.items || []).forEach((itemLabel, iIdx) => {
                        const itemKey = makeItemKey(lesson.id, ax.id, p.id, iIdx);
                        const savedNote = getItemMetaNote(state.levelKey, itemKey);
                        let weekVal = getItemWeekStamp(state.levelKey, itemKey);
                        if (!weekVal) {
                            for (const cName of parallelClasses) {
                                const rec = getClassCheckRecord(cName, itemKey);
                                if (rec && rec.week) { weekVal = String(rec.week); break; }
                            }
                        }
                        rows.push(`
                            <tr class="item-row">
                                <td class="week-cell">${weekVal ? 'أ ' + esc(weekVal) : ''}</td>
                                <td class="item-title-cell" dir="${isFr ? 'ltr' : 'rtl'}">${isFr ? '☞ ' : '• '}${esc(itemLabel)}</td>
                                ${parallelClasses.map(cName => {
                                    const rec = getClassCheckRecord(cName, itemKey);
                                    return `<td class="date-cell">${rec ? esc(formatShortDate(rec.date)) : ''}</td>`;
                                }).join('')}
                                <td class="note-cell">${esc(savedNote)}</td>
                            </tr>
                        `);
                    });
                });
            });
        });
        return rows.join('');
    }

    function printStructuredMatrix(fullBinderMode) {
        const cls = document.getElementById('lessonLogClassSelect')?.value || '';
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackObj = cur[state.levelKey] || {};
        const trackTitle = trackObj.shortName || trackObj.name || state.levelKey;
        const parallelClasses = getParallelClassesForLevel(state.levelKey, cls);
        const isFr = state.lang === 'fr';
        const tp = (window.db && window.db.teacherProfile) || {};
        const st = (window.db && window.db.settings) || {};
        const teacherName = tp.name || st.teacherName || 'أستاذ مادة الرياضيات';
        const teacherPpr = tp.ppr ? ` (تأجير: ${tp.ppr})` : '';
        const academyName = tp.academy || st.academy || 'الأكاديمية الجهوية للتربية والتكوين';
        const directorateName = tp.directorate || st.directorate || 'المديرية الإقليمية';
        const schoolName = tp.school || st.schoolName || 'الثانوية التأهيلية';
        const schoolYear = tp.academicYear || st.schoolYear || '2025 / 2026';

        let bodyTablesHtml = '';
        if (fullBinderMode) {
            const partsOrder = [
                { id: 'startup', title: 'الجزء الأول: انطلاق السنة الدراسية والتقويم التشخيصي والدعم الوقائي' },
                { id: 'lessons', title: 'الجزء الثاني: إنجاز الدروس المقررة والمحاور والفقرات (التوجيهات التربوية 2007)' },
                { id: 'exams', title: 'الجزء الثالث: المراقبة المستمرة — الفروض المنزلية والمحروسة وحصص التصحيح (المذكرة 142-08)' },
                { id: 'appendix', title: 'الجزء الرابع: الملحق التربوي — السلسلات والامتحانات التجريبية والدعم العام' }
            ];
            bodyTablesHtml = partsOrder.map((pt, idx) => {
                const ptLessons = getStructuredLessonsForTrack(state.levelKey, state.lang, pt.id);
                const rowsStr = buildPrintableRowsForLessonsList(ptLessons, parallelClasses, isFr);
                return `
                    <div class="part-section" style="${idx > 0 ? 'page-break-before: always;' : ''}">
                        <div class="part-divider">${esc(pt.title)}</div>
                        <table>
                            <thead>
                                <tr>
                                    <th rowspan="2">أسبوع</th>
                                    <th rowspan="2">المحتوى (الموضوع والمحاور والفقرات)</th>
                                    <th colspan="${Math.max(1, parallelClasses.length)}">تاريخ الإنجاز حسب الأقسام</th>
                                    <th rowspan="2">ملاحظات</th>
                                </tr>
                                <tr>
                                    ${parallelClasses.map(c => `<th>${esc(c)}</th>`).join('')}
                                </tr>
                            </thead>
                            <tbody>${rowsStr}</tbody>
                        </table>
                        <div class="visas">
                            <div>ملاحظات وتوقيع السيد مفتش المادة</div>
                            <div>ملاحظات وتوقيع السيد مدير المؤسسة / الناظر</div>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            const lessons = getFilteredLessons();
            const displayedLessons = state.matrixLessonId === 'all'
                ? lessons
                : lessons.filter(l => l.id === state.matrixLessonId);
            const rowsStr = buildPrintableRowsForLessonsList(displayedLessons, parallelClasses, isFr);
            bodyTablesHtml = `
                <table>
                    <thead>
                        <tr>
                            <th rowspan="2">أسبوع</th>
                            <th rowspan="2">المحتوى (موضوع الدرس)</th>
                            <th colspan="${Math.max(1, parallelClasses.length)}">تاريخ الإنجاز</th>
                            <th rowspan="2">ملاحظات</th>
                        </tr>
                        <tr>
                            ${parallelClasses.map(c => `<th>${esc(c)}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>${rowsStr}</tbody>
                </table>
                <div class="visas">
                    <div>ملاحظات وتوقيع السيد مفتش المادة</div>
                    <div>ملاحظات وتوقيع السيد مدير المؤسسة / الناظر</div>
                </div>
            `;
        }

        const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<title>دفتر النصوص — ${esc(trackTitle)}</title>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
<style>
  @page { size: A4 portrait; margin: 10mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Cairo', sans-serif; margin: 0; color: #0f172a; background: #fff; }
  .header-banner { border: 2px solid #0284c7; border-radius: 10px; padding: 8px 14px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; background: #f0f9ff; }
  .header-banner h1 { margin: 0; font-size: 15.5px; color: #0f172a; }
  .header-meta { font-size: 10.5px; font-weight: 700; color: #334155; line-height: 1.5; }
  .part-divider { background: #1e3a8a; color: #ffffff; font-size: 13px; font-weight: 900; padding: 6px 12px; border-radius: 6px; margin: 8px 0; text-align: center; }
  table { width: 100%; border-collapse: collapse; ${state.matrixNotebookStyle ? 'background-image: linear-gradient(to right, rgba(56,189,248,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.16) 1px, transparent 1px); background-size: 18px 18px;' : ''} }
  th, td { border: 1px solid #64748b; }
  thead th { background: #e0f2fe; font-size: 11px; font-weight: 900; padding: 6px; text-align: center; }
  .lesson-title-cell { text-align: center; font-size: 14.5px; font-weight: 900; color: #b91c1c; background: #fef2f2; padding: 7px; }
  .axis-title-cell { font-size: 12px; font-weight: 900; color: #991b1b; padding: 5px 8px; background: rgba(255,247,237,0.85); }
  .para-title-cell { font-size: 11px; font-weight: 800; color: #047857; text-decoration: underline; padding: 4px 12px; background: rgba(240,253,244,0.85); }
  .item-title-cell { font-size: 10.5px; font-weight: 700; color: #0f172a; padding: 3px 18px; }
  .week-cell { width: 42px; text-align: center; font-size: 10.5px; font-weight: 800; color: #1e40af; font-variant-numeric: tabular-nums; }
  .date-cell { width: 68px; text-align: center; font-size: 10.5px; font-weight: 800; color: #065f46; border-left: 1px dashed #64748b; font-variant-numeric: tabular-nums; }
  .note-cell { width: 88px; font-size: 10px; font-weight: 700; color: #334155; padding: 3px 5px; }
  .visas { display: grid; grid-template-columns: 1fr 1fr; border: 1.5px solid #475569; margin-top: 10px; background: #fff7ed; page-break-inside: avoid; }
  .visas > div { padding: 8px 12px; min-height: 72px; text-align: center; font-size: 11.5px; font-weight: 900; text-decoration: underline; }
  .visas > div:first-child { border-left: 1.5px solid #475569; }
  .footer { margin-top: 6px; display: flex; justify-content: space-between; font-size: 10px; font-weight: 800; color: #64748b; border-top: 2px solid #be185d; padding-top: 4px; }
</style>
</head>
<body>
  <div class="header-banner">
    <div>
      <h1>${esc(trackTitle)} — دفتر النصوص الرسمي (Cahier de Textes)</h1>
      <div class="header-meta">${esc(academyName)} · ${esc(directorateName)} · ${esc(schoolName)}</div>
      <div class="header-meta">الأستاذ(ة): ${esc(teacherName + teacherPpr)} · الأقسام: ${esc(parallelClasses.join(' ، '))} · الموسم الدراسي: ${esc(schoolYear)}</div>
    </div>
    <div class="header-meta" style="text-align:left;">
      <div>${fullBinderMode ? 'الدفتر الكامل (الأجزاء الأربعة)' : (state.semester === 's2' ? 'الأسدس الثاني' : (state.semester === 's1' ? 'الأسدس الأول' : 'السنة الكاملة'))}</div>
      <div>المعامل: ${esc(trackObj.coefficient || 5)} · الحصص: ${esc(trackObj.weeklyHours || 5)} س/أسبوع</div>
    </div>
  </div>
  ${bodyTablesHtml}
  <div class="footer">
    <span>دفتر النصوص المطابق للتوجيهات التربوية 2007 والمذكرة الوزارية 142-08 — مادة الرياضيات</span>
    <span>Cahier de Textes — Mathématiques</span>
  </div>
</body>
</html>`;

        let iframe = document.getElementById('structuredCahierPrintIframe');
        if (!iframe) {
            iframe = document.createElement('iframe');
            iframe.id = 'structuredCahierPrintIframe';
            iframe.style.cssText = 'position:fixed; left:-9999px; top:-9999px; width:210mm; height:297mm; border:0;';
            document.body.appendChild(iframe);
        }
        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(html);
        doc.close();
        setTimeout(() => {
            try {
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
            } catch (e) {
                window.print();
            }
        }, 450);
    }

    // =========================================================================
    // 8. واجهة الأحداث التفاعلية العامة (Public Controller API)
    // =========================================================================
    function renderAll() {
        syncStateWithActiveClass();
        renderModeSwitcher();
        renderCascadingSelectorPanel();
        if (state.mode === 'matrix') {
            renderInteractiveMatrixView();
        }
        applyModeVisibility();
    }

    const StructuredCahier = {
        getStructuredLessonsForTrack,

        refresh(forceClass) {
            syncStateWithActiveClass(forceClass);
            renderAll();
        },

        setMode(mode) {
            state.mode = mode === 'matrix' ? 'matrix' : 'selector';
            renderAll();
        },

        setPart(part) {
            state.part = part || 'lessons';
            state.selectedLessonId = '';
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            state.matrixLessonId = 'all';
            state.pendingChecks.clear();
            renderAll();
        },

        setLevel(levelKey) {
            state.levelKey = levelKey || '2BAC_EXP';
            state.selectedLessonId = '';
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            state.matrixLessonId = 'all';
            state.pendingChecks.clear();
            renderAll();
        },

        setLang(lang) {
            state.lang = lang === 'fr' ? 'fr' : 'ar';
            state.selectedLessonId = '';
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            state.matrixLessonId = 'all';
            state.pendingChecks.clear();
            renderAll();
        },

        setSemester(sem) {
            state.semester = sem || 's1';
            state.selectedLessonId = '';
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            state.matrixLessonId = 'all';
            state.pendingChecks.clear();
            renderAll();
        },

        setLesson(lessonId) {
            state.selectedLessonId = lessonId;
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            state.pendingChecks.clear();
            renderCascadingSelectorPanel();
        },

        setAxis(axisId) {
            state.selectedAxisId = axisId || 'all';
            state.selectedParagraphId = 'all';
            renderCascadingSelectorPanel();
        },

        setParagraph(paraId) {
            state.selectedParagraphId = paraId || 'all';
            renderCascadingSelectorPanel();
        },

        addCustomItemFromInput(lessonId, axisId, paraId, inputId) {
            const inputEl = document.getElementById(inputId);
            const rawVal = inputEl ? String(inputEl.value || '').trim() : '';
            if (!rawVal) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('أدخل نص التمرين أو العنصر أولاً (مثال: تمرين 4 ص 38)', 'warning');
                }
                return;
            }
            const store = ensureChecklistStore();
            if (!store.__customItems || typeof store.__customItems !== 'object') {
                store.__customItems = {};
            }
            const cKey = `${lessonId}::${axisId}::${paraId}`;
            if (!Array.isArray(store.__customItems[cKey])) {
                store.__customItems[cKey] = [];
            }
            if (!store.__customItems[cKey].includes(rawVal)) {
                store.__customItems[cKey].push(rawVal);
            }
            const updatedLessons = getFilteredLessons();
            const targetLesson = updatedLessons.find(l => l.id === lessonId);
            const targetAxis = targetLesson && (targetLesson.axes || []).find(a => a.id === axisId);
            const targetPara = targetAxis && (targetAxis.paragraphs || []).find(p => p.id === paraId);
            if (targetPara && Array.isArray(targetPara.items)) {
                const newIdx = targetPara.items.indexOf(rawVal);
                if (newIdx >= 0) {
                    state.pendingChecks.add(makeItemKey(lessonId, axisId, paraId, newIdx));
                }
            }
            persistDbSafely();
            renderCascadingSelectorPanel();
            if (typeof window.showAppToast === 'function') {
                window.showAppToast(`✓ تمت إضافة «${rawVal}» وتحديده في الفقرة`, 'success');
            }
        },

        uncheckItemsFromDeletedLog(className, deletedLog) {
            if (!className || !deletedLog) return;
            const remainingLogs = (window.db && window.db.lessonLogs && Array.isArray(window.db.lessonLogs[className]))
                ? window.db.lessonLogs[className].filter(l => l && String(l.id) !== String(deletedLog.id))
                : [];
            const stillReferenced = new Set();
            remainingLogs.forEach(l => {
                if (Array.isArray(l.cahierItemIds)) {
                    l.cahierItemIds.forEach(k => stillReferenced.add(k));
                }
            });
            if (Array.isArray(deletedLog.cahierItemIds)) {
                deletedLog.cahierItemIds.forEach(k => {
                    if (!stillReferenced.has(k)) {
                        setClassCheckRecord(className, k, null);
                    }
                });
            }
            persistDbSafely();
            renderAll();
        },

        togglePendingItem(key) {
            if (state.pendingChecks.has(key)) state.pendingChecks.delete(key);
            else state.pendingChecks.add(key);
            renderCascadingSelectorPanel();
        },

        toggleParagraphItems(lessonId, axisId, paraId, checked) {
            const lesson = getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson) return;
            const ax = (lesson.axes || []).find(a => a.id === axisId);
            const p = ax && (ax.paragraphs || []).find(pr => pr.id === paraId);
            if (!p) return;
            (p.items || []).forEach((_, idx) => {
                const key = makeItemKey(lessonId, axisId, paraId, idx);
                if (checked) state.pendingChecks.add(key);
                else state.pendingChecks.delete(key);
            });
            renderCascadingSelectorPanel();
        },

        toggleAxisItems(lessonId, axisId, checked) {
            const lesson = getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson) return;
            const ax = (lesson.axes || []).find(a => a.id === axisId);
            if (!ax) return;
            (ax.paragraphs || []).forEach(p => {
                (p.items || []).forEach((_, idx) => {
                    const key = makeItemKey(lessonId, axisId, p.id, idx);
                    if (checked) state.pendingChecks.add(key);
                    else state.pendingChecks.delete(key);
                });
            });
            renderCascadingSelectorPanel();
        },

        selectRemainingInAxis(lessonId, axisId) {
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            const lesson = getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson) return;
            const ax = (lesson.axes || []).find(a => a.id === axisId);
            if (!ax) return;
            let added = 0;
            (ax.paragraphs || []).forEach(p => {
                (p.items || []).forEach((_, idx) => {
                    const key = makeItemKey(lessonId, axisId, p.id, idx);
                    if (!cls || !getClassCheckRecord(cls, key)) {
                        state.pendingChecks.add(key);
                        added++;
                    }
                });
            });
            if (added === 0 && typeof window.showAppToast === 'function') {
                window.showAppToast('جميع عناصر هذا المحور منجزة مسبقاً لهذا القسم ✓', 'info');
            }
            renderCascadingSelectorPanel();
        },

        selectNextPendingBatch() {
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            const lesson = getActiveLesson();
            if (!lesson) return;
            state.pendingChecks.clear();
            let picked = false;
            for (const ax of (lesson.axes || [])) {
                if (state.selectedAxisId !== 'all' && ax.id !== state.selectedAxisId) continue;
                for (const p of (ax.paragraphs || [])) {
                    const uncompleted = (p.items || [])
                        .map((_, idx) => makeItemKey(lesson.id, ax.id, p.id, idx))
                        .filter(k => !cls || !getClassCheckRecord(cls, k));
                    if (uncompleted.length > 0) {
                        uncompleted.forEach(k => state.pendingChecks.add(k));
                        picked = true;
                        break;
                    }
                }
                if (picked) break;
            }
            if (!picked && typeof window.showAppToast === 'function') {
                window.showAppToast('جميع فقرات هذا الدرس منجزة بالفعل ✓ يمكنك الانتقال للدرس الموالي', 'info');
            }
            renderCascadingSelectorPanel();
        },

        clearPendingChecks() {
            state.pendingChecks.clear();
            renderCascadingSelectorPanel();
        },

        toggleParallelTarget(className) {
            if (state.parallelTargets.has(className)) {
                if (state.parallelTargets.size > 1) state.parallelTargets.delete(className);
            } else {
                state.parallelTargets.add(className);
            }
            renderCascadingSelectorPanel();
        },

        applyQuickHomework(val) {
            const hwInput = document.getElementById('lessonLogHomework');
            if (hwInput) hwInput.value = val || '';
        },

        applyQuickNote(val) {
            const noteInput = document.getElementById('lessonLogNotes');
            if (noteInput) noteInput.value = val || '';
        },

        toggleManualEditor() {
            state.showManualEditor = !state.showManualEditor;
            applyManualEditorVisibility();
            renderCascadingSelectorPanel();
        },

        setManualEditorOpen(open) {
            const shouldOpen = Boolean(open);
            if (shouldOpen && state.mode === 'matrix') {
                state.mode = 'selector';
                applyModeVisibility();
                renderModeSwitcher();
            }
            state.showManualEditor = shouldOpen;
            applyManualEditorVisibility();
            renderCascadingSelectorPanel();
        },

        fillManualFormFromChecks() {
            const lesson = getActiveLesson();
            if (!lesson) return;
            if (state.pendingChecks.size === 0) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('يرجى وضع علامة (✓) على فقرة أو عنصر واحد على الأقل أولاً', 'warning');
                }
                return;
            }

            const structuredAxes = buildStructuredAxesFromSelection(lesson, state.pendingChecks);
            const summary = buildSummaryFromStructuredAxes(lesson, structuredAxes, state.lang);

            const numInput = document.getElementById('lessonLogNumber');
            if (numInput) {
                numInput.value = lesson.title;
                if (typeof window.onLessonLogNumberChanged === 'function') {
                    window.onLessonLogNumberChanged(lesson.title);
                }
            }
            const titleHidden = document.getElementById('lessonLogTitle');
            if (titleHidden) titleHidden.value = structuredAxes.map(a => a.title).join(' | ');

            if (typeof window.setLessonLogAxesFields === 'function') {
                window.setLessonLogAxesFields(structuredAxes);
            }
            const summaryEl = document.getElementById('lessonLogSummary');
            if (summaryEl) summaryEl.value = summary;

            state.showManualEditor = true;
            applyManualEditorVisibility();
            renderCascadingSelectorPanel();

            const manualWrap = document.getElementById('lessonLogManualAdvancedWrapper');
            if (manualWrap) manualWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

            if (typeof window.showAppToast === 'function') {
                window.showAppToast(`✓ تم تعبئة النموذج بـ ${state.pendingChecks.size} عنصر من «${lesson.title}» للمراجعة أو التعديل`, 'success');
            }
        },

        saveCheckedSessionDirectly() {
            const activeClass = document.getElementById('lessonLogClassSelect')?.value || '';
            if (!activeClass) {
                if (typeof window.notifySafeToast === 'function') window.notifySafeToast('يرجى اختيار القسم أولاً.');
                return;
            }
            const lesson = getActiveLesson();
            if (!lesson) return;
            if (state.pendingChecks.size === 0) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('يرجى وضع علامة (✓) على فقرة أو عنصر واحد على الأقل قبل الحفظ', 'warning');
                }
                return;
            }

            const targets = state.parallelTargets.size > 0 ? Array.from(state.parallelTargets) : [activeClass];
            const date = document.getElementById('lessonLogDate')?.value || new Date().toISOString().slice(0, 10);
            const quickHw = document.getElementById('scQuickHomeworkSelect')?.value || document.getElementById('lessonLogHomework')?.value || '';
            const quickNote = document.getElementById('scQuickNotesSelect')?.value || document.getElementById('lessonLogNotes')?.value || '';
            const selectedKeys = Array.from(state.pendingChecks);

            targets.forEach(cls => {
                syncCheckedItemsToLessonLog(cls, lesson, selectedKeys, {
                    date,
                    homework: quickHw,
                    notes: quickNote,
                    lang: state.lang,
                    part: state.part
                });
            });

            state.pendingChecks.clear();
            persistDbSafely();

            if (typeof window.renderLessonLogs === 'function') {
                window.renderLessonLogs();
            } else {
                renderAll();
            }

            if (typeof window.showAppToast === 'function') {
                const msg = targets.length > 1
                    ? `✓ تم حفظ الحصة (${selectedKeys.length} عناصر) وتعميمها على ${targets.length} أقسام بنجاح`
                    : `✓ تم حفظ الحصة (${selectedKeys.length} عناصر من «${lesson.title}») في دفتر النصوص بنجاح`;
                window.showAppToast(msg, 'success');
            }
        },

        // ---- Matrix handlers ----
        setMatrixDate(dateStr) {
            state.matrixDate = dateStr || new Date().toISOString().slice(0, 10);
            renderInteractiveMatrixView();
        },

        setMatrixLesson(lessonId) {
            state.matrixLessonId = lessonId || 'all';
            renderInteractiveMatrixView();
        },

        setMatrixSearch(q) {
            state.matrixSearch = q || '';
            renderInteractiveMatrixView();
        },

        toggleMatrixNotebookStyle() {
            state.matrixNotebookStyle = !state.matrixNotebookStyle;
            renderInteractiveMatrixView();
        },

        toggleMatrixCell(className, lessonId, axisId, paraId, itemIdx, checked) {
            const lesson = getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson) return;
            const key = makeItemKey(lessonId, axisId, paraId, itemIdx);
            const date = state.matrixDate || new Date().toISOString().slice(0, 10);
            const weekNum = computeSchoolWeekNumber(date);

            if (checked) {
                setItemWeekStamp(state.levelKey, key, weekNum);
                syncCheckedItemsToLessonLog(className, lesson, [key], {
                    date,
                    weekNum,
                    lang: state.lang,
                    part: state.part,
                    mergeSameDateLesson: true
                });
            } else {
                const prev = getClassCheckRecord(className, key);
                setClassCheckRecord(className, key, null);
                removeItemFromAutoSyncedLog(className, lesson, key, prev ? prev.date : null);
            }

            persistDbSafely();
            renderModeSwitcher();
            renderInteractiveMatrixView();
            if (typeof window.updateLessonLogStats === 'function') {
                const activeCls = document.getElementById('lessonLogClassSelect')?.value;
                if (activeCls) window.updateLessonLogStats(activeCls);
            }
        },

        toggleMatrixParagraphForClass(className, lessonId, axisId, paraId, checked) {
            const lesson = getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson) return;
            const ax = (lesson.axes || []).find(a => a.id === axisId);
            const p = ax && (ax.paragraphs || []).find(pr => pr.id === paraId);
            if (!p) return;

            const date = state.matrixDate || new Date().toISOString().slice(0, 10);
            const weekNum = computeSchoolWeekNumber(date);
            const keys = (p.items || []).map((_, idx) => makeItemKey(lessonId, axisId, paraId, idx));

            if (checked) {
                keys.forEach(k => setItemWeekStamp(state.levelKey, k, weekNum));
                syncCheckedItemsToLessonLog(className, lesson, keys, {
                    date,
                    weekNum,
                    lang: state.lang,
                    part: state.part,
                    mergeSameDateLesson: true
                });
            } else {
                keys.forEach(k => {
                    const prev = getClassCheckRecord(className, k);
                    setClassCheckRecord(className, k, null);
                    removeItemFromAutoSyncedLog(className, lesson, k, prev ? prev.date : null);
                });
            }

            persistDbSafely();
            renderModeSwitcher();
            renderInteractiveMatrixView();
        },

        toggleMatrixAxisForClass(className, lessonId, axisId, checked) {
            const lesson = getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson) return;
            const ax = (lesson.axes || []).find(a => a.id === axisId);
            if (!ax) return;

            const date = state.matrixDate || new Date().toISOString().slice(0, 10);
            const weekNum = computeSchoolWeekNumber(date);
            const keys = [];
            (ax.paragraphs || []).forEach(p => {
                (p.items || []).forEach((_, idx) => keys.push(makeItemKey(lessonId, axisId, p.id, idx)));
            });

            if (checked) {
                keys.forEach(k => setItemWeekStamp(state.levelKey, k, weekNum));
                syncCheckedItemsToLessonLog(className, lesson, keys, {
                    date,
                    weekNum,
                    lang: state.lang,
                    part: state.part,
                    mergeSameDateLesson: true
                });
            } else {
                keys.forEach(k => {
                    const prev = getClassCheckRecord(className, k);
                    setClassCheckRecord(className, k, null);
                    removeItemFromAutoSyncedLog(className, lesson, k, prev ? prev.date : null);
                });
            }

            persistDbSafely();
            renderModeSwitcher();
            renderInteractiveMatrixView();
        },

        updateMatrixCellDate(className, lessonId, itemKey, newDate) {
            if (!newDate) return;
            const prev = getClassCheckRecord(className, itemKey);
            const weekNum = computeSchoolWeekNumber(newDate);
            setClassCheckRecord(className, itemKey, {
                ...(prev || {}),
                date: newDate,
                week: weekNum,
                updatedAt: new Date().toISOString()
            });
            setItemWeekStamp(state.levelKey, itemKey, weekNum);
            persistDbSafely();
            renderInteractiveMatrixView();
        },

        updateMatrixNote(itemKey, noteText) {
            setItemMetaNote(state.levelKey, itemKey, noteText);
            persistDbSafely();
        },

        printStructuredMatrix
    };

    window.StructuredCahier = StructuredCahier;
    window.refreshStructuredCahierSelector = function (cls) {
        StructuredCahier.refresh(cls);
    };

    // جسر التوجيهات التربوية الرسمية لبطاقة تقدم المحاور (يربط جميع المسالك الـ 10 بالعربية والفرنسية مع بطاقة التقدم في app.js)
    window.getCurriculumPlannedAxes = function (className, lessonTitle) {
        const rawTitle = String(lessonTitle || '').trim();
        if (!rawTitle) return [];
        const lvl = (typeof window.getCurriculumLevelForClass === 'function' && className)
            ? window.getCurriculumLevelForClass(className)
            : state.levelKey;
        const norm = (s) => String(s || '').trim().toLowerCase()
            .replace(/[\s\-_،,.:;()[\]«»]+/g, ' ')
            .replace(/(^|\s)ال/g, '$1')
            .trim();
        const q = norm(rawTitle);

        const isTitleMatch = (candidate) => {
            const c = norm(candidate);
            if (!c || !q) return false;
            if (c === q || c.includes(q) || q.includes(c)) return true;
            const cTokens = c.split(' ').filter(w => w.length >= 3);
            const qTokens = q.split(' ').filter(w => w.length >= 3);
            if (cTokens.length === 0 || qTokens.length === 0) return false;
            const overlap = cTokens.filter(w => qTokens.includes(w)).length;
            return overlap >= Math.min(2, cTokens.length, qTokens.length);
        };

        const catalogAr = getStructuredLessonsForTrack(lvl, 'ar', 'lessons');
        const catalogFr = getStructuredLessonsForTrack(lvl, 'fr', 'lessons');
        const combined = [...catalogAr, ...catalogFr];

        const matched = combined.find(ls =>
            isTitleMatch(ls.title) || isTitleMatch(ls.arabicTitle) || isTitleMatch(ls.frenchTitle)
        );

        if (matched && Array.isArray(matched.axes) && matched.axes.length > 0) {
            return matched.axes.map(a => (typeof a === 'object' && a !== null ? a.title : String(a))).filter(Boolean);
        }

        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const track = cur[lvl] || cur.TCS || {};
        const s1 = (track.semesters && track.semesters.s1 && track.semesters.s1.lessons) || [];
        const s2 = (track.semesters && track.semesters.s2 && track.semesters.s2.lessons) || [];
        const officialLesson = [...s1, ...s2].find(ol =>
            isTitleMatch(ol.title) || isTitleMatch(ol.frenchTitle)
        );
        if (officialLesson && Array.isArray(officialLesson.axes) && officialLesson.axes.length > 0) {
            return officialLesson.axes.map(a => (typeof a === 'object' && a !== null ? a.title : String(a))).filter(Boolean);
        }
        return [];
    };

    // تهيئة تلقائية عند جاهزية DOM
    function bootStructuredCahier() {
        if (document.getElementById('structuredCahierSelectorHost')) {
            StructuredCahier.refresh();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(bootStructuredCahier, 180));
    } else {
        setTimeout(bootStructuredCahier, 180);
    }
})(typeof window !== 'undefined' ? window : globalThis);
