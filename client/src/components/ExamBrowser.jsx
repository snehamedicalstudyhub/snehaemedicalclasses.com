import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Award,
  BookOpen,
  ChevronRight,
  Layers,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import {
  COMPETITIVE_EXAM_COURSE,
  findCurriculumTerm,
  isCompetitiveExamCourse,
} from "../utils/nursingCurriculum";

export default function ExamBrowser({
  selectedCourse,
  selectedSemester,
  selectedSubject,
  openingSubject = "",
  onSelectExamCourse,
  onSelectBranch,
  onSelectSubject,
  onResetExamFlow,
}) {
  const isExamActive = isCompetitiveExamCourse(selectedCourse);
  const urlTerm = isExamActive
    ? findCurriculumTerm(COMPETITIVE_EXAM_COURSE, selectedSemester)
    : null;
  const [localBranchName, setLocalBranchName] = useState(null);

  useEffect(() => {
    if (!isExamActive) {
      setLocalBranchName(null);
    } else if (urlTerm) {
      setLocalBranchName(urlTerm.name);
    }
  }, [isExamActive, urlTerm]);

  const inferredTerm =
    isExamActive && selectedSubject && selectedSubject !== "All"
      ? COMPETITIVE_EXAM_COURSE.terms.find((t) =>
          t.subjects.includes(selectedSubject)
        ) || null
      : null;

  const activeBranch =
    urlTerm ||
    (isExamActive && localBranchName
      ? findCurriculumTerm(COMPETITIVE_EXAM_COURSE, localBranchName)
      : null) ||
    inferredTerm;

  const headerTitle = !isExamActive
    ? "1. Open Competitive Exam PDF Store"
    : !activeBranch
      ? "2. Choose Subject Category (Nursing / Non Nursing)"
      : `3. Select ${activeBranch.name} Subject for Exam PDF`;

  return (
    <div className="bg-[#f0fdfa] border-2 border-[#7dd3c7] rounded-[18px] overflow-hidden shadow-[0_10px_28px_#0f766e18]">
      {/* Top Colored Header */}
      <div className="bg-gradient-to-r from-[#0f4c5c] via-[#0f766e] to-[#0e7490] text-white px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[10px] tracking-[2px] text-[#ffd75e] font-bold uppercase">
            COMPETITIVE EXAMS COURSE PDF FINDER
          </span>
          <h3 className="text-[18px] sm:text-[22px] font-bold leading-snug mt-0.5">
            {headerTitle}
          </h3>
        </div>

        {isExamActive && (
          <div className="flex items-center gap-2">
            {activeBranch ? (
              <button
                type="button"
                onClick={() => {
                  setLocalBranchName(null);
                  onSelectBranch("All");
                }}
                className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/30 text-white text-[12px] font-bold px-3.5 py-2 rounded-lg cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Nursing / Non Nursing
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setLocalBranchName(null);
                  onResetExamFlow();
                }}
                className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/30 text-white text-[12px] font-bold px-3.5 py-2 rounded-lg cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Close Exam Menu
              </button>
            )}
          </div>
        )}
      </div>

      <div className="p-4 sm:p-6">
        {/* Clickable Breadcrumb */}
        {isExamActive && (
          <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-bold mb-4 bg-[#d9f7f2] border border-[#99e6da] rounded-lg px-3.5 py-2 text-navy">
            <button
              type="button"
              onClick={() => {
                setLocalBranchName(null);
                onResetExamFlow();
              }}
              className="text-[#0f766e] hover:underline cursor-pointer"
            >
              Competitive Exam PDF
            </button>
            {activeBranch && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-[#498780]" />
                <button
                  type="button"
                  onClick={() => {
                    setLocalBranchName(null);
                    onSelectBranch("All");
                  }}
                  className={`cursor-pointer ${
                    selectedSubject && selectedSubject !== "All"
                      ? "text-[#0f766e] hover:underline"
                      : "text-navy"
                  }`}
                >
                  {activeBranch.name}
                </button>
              </>
            )}
            {selectedSubject && selectedSubject !== "All" && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-[#498780]" />
                <span className="text-[#c01c58]">{selectedSubject}</span>
              </>
            )}
          </div>
        )}

        {/* STEP 1: Single Rectangular Box */}
        {!isExamActive && (
          <button
            type="button"
            onClick={() => onSelectExamCourse(COMPETITIVE_EXAM_COURSE.name)}
            className="w-full group bg-white hover:bg-[#e7fbf7] border-2 border-[#5eead4] rounded-[15px] p-4 sm:p-6 text-left shadow-[0_6px_20px_#0f766e14] hover:shadow-[0_12px_28px_#0f766e22] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#0e7490] text-white grid place-items-center shrink-0 shadow-md">
                <Award className="w-8 h-8 text-[#ffd75e]" />
              </div>
              <div className="min-w-0">
                <span className="inline-block bg-[#ccfbf1] text-[#0f766e] border border-[#99f6e4] text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-1.5">
                  ALL COMPETITIVE NURSING EXAMS
                </span>
                <div className="text-[18px] sm:text-[22px] font-extrabold text-navy leading-tight">
                  {COMPETITIVE_EXAM_COURSE.examsLabel}
                </div>
                <p className="text-[12.5px] sm:text-[13.5px] text-[#285e59] mt-1 font-bold">
                  Competitive Exam PDF · Includes Nursing (15 Subjects) &amp; Non Nursing (English, Maths, Reasoning, GK)
                </p>
              </div>
            </div>

            <span className="inline-flex items-center justify-center gap-1.5 bg-[#0f766e] group-hover:bg-[#0d5e58] text-white font-bold text-[13px] px-5 py-3 rounded-xl shrink-0 transition-colors">
              Open Subjects
              <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        )}

        {/* STEP 2: Two Options — 1. Nursing | 2. Non Nursing */}
        {isExamActive && !activeBranch && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border-2 border-[#7dd3c7] bg-white">
              <div>
                <div className="font-extrabold text-navy text-[15px] sm:text-[16px]">
                  {COMPETITIVE_EXAM_COURSE.displayTitle}
                </div>
                <div className="text-[12px] text-[#285e59]">
                  {COMPETITIVE_EXAM_COURSE.examsLabel}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectSubject("All", { scrollToResults: true })}
                className="inline-flex items-center justify-center gap-1.5 bg-navy hover:bg-[#0d2846] text-white font-bold text-[12px] px-4 py-2.5 rounded-lg cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-medgold" />
                View All Competitive Exam Notes →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {COMPETITIVE_EXAM_COURSE.terms.map((branch, idx) => (
                <button
                  key={branch.name}
                  type="button"
                  onClick={() => setLocalBranchName(branch.name)}
                  className="w-full p-4 rounded-xl border-2 border-[#5eead4] bg-white hover:bg-[#e5faf6] text-left transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-[#0f766e] text-white font-extrabold text-[15px] flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[16px] sm:text-[17px] font-extrabold text-navy flex items-center gap-1.5">
                        {idx === 0 ? (
                          <Stethoscope className="w-4 h-4 text-[#0f766e]" />
                        ) : (
                          <Layers className="w-4 h-4 text-[#0f766e]" />
                        )}
                        {branch.name}
                      </div>
                      <div className="text-[11.5px] text-[#285e59] mt-0.5">
                        {branch.subtitle}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#0f766e] shrink-0">
                    Open
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 3: Subject List Inside Nursing OR Non Nursing */}
        {isExamActive && activeBranch && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 p-3.5 rounded-xl border-2 border-[#7dd3c7] bg-white">
              <div className="flex items-center gap-2 text-[13px] font-bold text-navy">
                <Layers className="w-4 h-4 text-[#0f766e]" />
                <span>
                  Competitive Exams · {activeBranch.name} ({activeBranch.subjects.length} Subjects)
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSelectBranch(activeBranch.name, { scrollToResults: true })}
                className="inline-flex items-center gap-1.5 bg-[#0f766e] hover:bg-[#0d5e58] text-white font-bold text-[12px] px-3.5 py-2 rounded-lg cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#ffd75e]" />
                View All {activeBranch.name} Notes →
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {activeBranch.subjects.map((subjectName, idx) => {
                const isSelected = selectedSubject === subjectName;
                return (
                  <button
                    key={subjectName}
                    type="button"
                    onClick={() =>
                      onSelectSubject(subjectName, { scrollToResults: true })
                    }
                    className={`w-full p-3 sm:px-4 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? "bg-navy text-white border-navy shadow-md"
                        : "bg-white hover:bg-[#e5faf6] text-navy border-[#7dd3c7]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg font-extrabold text-[12px] flex items-center justify-center shrink-0 ${
                          isSelected
                            ? "bg-white/15 text-medgold"
                            : "bg-[#0f766e] text-white"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="flex items-center gap-2 min-w-0">
                        <BookOpen
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? "text-medgold" : "text-[#0f766e]"
                          }`}
                        />
                        <span className="text-[13.5px] sm:text-[14px] font-bold leading-snug">
                          {subjectName}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-[11.5px] font-bold shrink-0 ${
                        isSelected ? "text-medgold" : "text-[#0f766e]"
                      }`}
                    >
                      {openingSubject === subjectName ? "Opening..." : "Open Note"}
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
