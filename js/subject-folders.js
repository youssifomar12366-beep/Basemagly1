import { isAllAcademicYears } from "./academic-years.js";
import { getLocalizedText } from "./i18n/i18n.js";

const SEMESTER_FOLDERS = [
  { id: "first", folder: "term1" },
  { id: "second", folder: "term2" }
];

export function getSubjectFolderEntries(
  subjectFolders,
  academicYearId,
  semesterId
) {
  const yearIds = isAllAcademicYears(academicYearId)
    ? Object.keys(subjectFolders)
    : Object.prototype.hasOwnProperty.call(subjectFolders, academicYearId)
      ? [academicYearId]
      : [];
  const semesters = semesterId
    ? SEMESTER_FOLDERS.filter((semester) => semester.id === semesterId)
    : SEMESTER_FOLDERS;
  const entries = [];

  for (const yearId of yearIds) {
    for (const semester of semesters) {
      for (const name of subjectFolders[yearId][semester.folder]) {
        entries.push({
          id: `${yearId}:${semester.id}:${name}`,
          name,
          yearId,
          semesterId: semester.id,
          folderPath: `data/files/${yearId}/${semester.folder}/${name}`
        });
      }
    }
  }

  return entries;
}

export function findSubjectFolderName(
  subjectFolders,
  yearId,
  semesterId,
  subject
) {
  const entries = getSubjectFolderEntries(
    subjectFolders,
    yearId,
    semesterId
  );
  const names = new Set([
    subject.id,
    getLocalizedText(subject.name, "ar"),
    getLocalizedText(subject.name, "en")
  ]);
  return (
    entries.find(
      (entry) => names.has(entry.name) || subject.id === entry.folderPath
    )?.name ?? null
  );
}
