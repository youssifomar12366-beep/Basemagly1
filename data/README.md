# Academic catalog data

The college catalog is the source of academic content. Add interactive tests to
the relevant subject in `academicYears[].semesters[].subjects[]`, alongside its
`resources` array. The `tests` property is optional; omit it when a subject has
no self-assessment tests.

Academic-year filters use the shared IDs `first`, `second`, `third`, and
`fourth`. Keep `academicYears` in first-to-fourth order; entries using other IDs
are matched to those levels by their position. The `all` filter includes every
academic year in the catalog.

Academic names and content may be stored as plain strings or as localized
objects with `ar` and optional `en` values, for example
`"name": { "ar": "اسم المادة", "en": "Subject name" }`. When the selected
language is unavailable, the interface falls back to Arabic, then English.

Each test must have a non-empty `id` that is unique within its subject, a
`title`, and at least one question. Questions are multiple choice and need at
least two options with unique IDs. The correct option ID must match one of the
question's options. Explanations are optional.

The subject picker uses `files/subjects.json` as its folder index. Its year and
term keys match the directories under `files/`, and each string in a term's
array is the exact subject-directory name. When adding or removing a subject
folder, update this index; the browser cannot enumerate project directories.
The interface builds each subject's folder path from these keys and its name.
To associate a catalog subject with its folder, use the exact folder name as
its ID or localized name, or use its relative folder path as its ID.

Resource files are indexed in the existing college `catalog.json`. Books,
lectures, summaries, quizzes, assignments, oral, and practical resources use
their matching resource types. Final and midterm files use `type: "exam"` with
`examType` and `examYear`; the exam page filters those two kinds separately.

```json
{
  "tests": [
    {
      "id": "test-id",
      "title": { "ar": "عنوان الاختبار", "en": "Test title" },
      "questions": [
        {
          "id": "question-id",
          "prompt": { "ar": "نص السؤال", "en": "Question text" },
          "options": [
            { "id": "option-a", "text": { "ar": "الخيار الأول", "en": "First option" } },
            { "id": "option-b", "text": { "ar": "الخيار الثاني", "en": "Second option" } }
          ],
          "correctOptionId": "option-b",
          "explanation": {
            "ar": "شرح اختياري يظهر بعد الإجابة.",
            "en": "Optional explanation shown after submission."
          }
        }
      ]
    }
  ]
}
```

Completed test attempts and scores are stored in the student's browser using
LocalStorage. They are not uploaded or shared between devices, and clearing the
site's browser data removes them.
