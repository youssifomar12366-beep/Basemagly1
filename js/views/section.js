import { createAcademicFilters } from "../components/academic-filters.js";
import { createSidebar } from "../components/sidebar.js";
import { createTopbar } from "../components/topbar.js";
import { getNavigationItem } from "../navigation.js";
import { renderSelfTest, renderStatistics } from "./student-tools.js";
import {
  getAcademicYearLevelId,
  isAllAcademicYears
} from "../academic-years.js";
import {
  getBilingualNumber,
  getBilingualTranslation,
  getLocalizedText,
  setI18nAttribute,
  setI18nText,
  setLocalizedText
} from "../i18n/i18n.js";
import {
  findSubjectFolderName,
  getSubjectFolderEntries
} from "../subject-folders.js";

const resourcePages = new Set([
  "books",
  "slides",
  "summaries",
  "quizzes",
  "assignments",
  "exams",
  "oral",
  "practical"
]);

const examTypeLabels = {
  midterm: "academic.midterm",
  final: "academic.final"
};

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text) {
    element.textContent = text;
  }
  return element;
}

function collectResources(catalog, preferences, resourceType) {
  const entries = [];
  const years = catalog.academicYears.filter(
    (year) =>
      isAllAcademicYears(preferences.academicYearId) ||
      getAcademicYearLevelId(catalog, year) === preferences.academicYearId
  );

  for (const year of years) {
    const semesters = year.semesters.filter(
      (semester) => !preferences.semesterId || semester.id === preferences.semesterId
    );
    for (const semester of semesters) {
      const semesterDefinition = catalog.semesters.find(
        (item) => item.id === semester.id
      );
      const academicYearId = getAcademicYearLevelId(catalog, year);
      for (const subject of semester.subjects) {
        const folderName = findSubjectFolderName(
          catalog.subjectFolders,
          academicYearId,
          semester.id,
          subject
        );
        for (const resource of subject.resources) {
          if (resource.type === resourceType) {
            entries.push({
              resource,
              subject,
              year,
              semester: semesterDefinition,
              folderName,
              subjectKey: folderName
                ? `${academicYearId}:${semester.id}:${folderName}`
                : `${year.id}:${semester.id}:${subject.id}`,
              resourceKey: `${year.id}:${semester.id}:${subject.id}:${resource.id}`
            });
          }
        }
      }
    }
  }

  return entries;
}

function createEmptyState(title, description) {
  const state = createElement("div", "empty-state");
  state.append(
    setI18nText(createElement("h2", "empty-state__title"), title),
    setI18nText(createElement("p", ""), description)
  );
  return state;
}

function createSelectField(container, labelKey, id, options, placeholderKey, selectedValue = "") {
  const field = createElement("div", "field");
  const label = setI18nText(createElement("label", "field__label"), labelKey);
  const select = createElement("select", "select");
  select.id = id;
  select.name = id;
  label.htmlFor = id;
  const placeholder = new Option("", "");
  setI18nText(placeholder, placeholderKey);
  select.add(placeholder);
  for (const option of options) {
    const optionElement = new Option("", option.value);
    if (option.labelKey) {
      setI18nText(optionElement, option.labelKey);
    } else {
      setLocalizedText(optionElement, option.label);
    }
    select.add(optionElement);
  }
  select.value = selectedValue;
  field.append(label, select);
  container.append(field);
  return select;
}

function addSubjectOptions(select, catalog, preferences, selectedValue) {
  const academicYearId = preferences.academicYearId;
  const semesterId = preferences.semesterId;
  const hasSpecificYear = !isAllAcademicYears(academicYearId);
  const subjects =
    hasSpecificYear && semesterId
      ? getSubjectFolderEntries(
          catalog.subjectFolders,
          academicYearId,
          semesterId
        )
      : [];

  select.replaceChildren();
  if (!hasSpecificYear || !semesterId) {
    const prompt = new Option("", "");
    setI18nText(prompt, "academic.selectYearAndTerm");
    prompt.disabled = true;
    select.add(prompt);
    select.value = "";
    return;
  }

  if (subjects.length === 0) {
    const empty = new Option("", "");
    setI18nText(empty, "academic.noSubjectsAvailable");
    empty.disabled = true;
    select.add(empty);
    select.value = "";
    return;
  }

  const allSubjects = new Option("", "");
  setI18nText(allSubjects, "common.allSubjects");
  select.add(allSubjects);
  for (const subject of subjects) {
    const option = new Option(subject.name, subject.id);
    option.dataset.folderPath = subject.folderPath;
    select.add(option);
  }
  select.value = subjects.some((subject) => subject.id === selectedValue)
    ? selectedValue
    : "";
}

function matchesSearch(entry, query) {
  if (!query) {
    return true;
  }

  const searchableText = [
    entry.folderName,
    getLocalizedText(entry.subject.name, "ar"),
    getLocalizedText(entry.subject.name, "en")
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase();

  return searchableText.includes(query);
}

function appendResourceFileActions(card, entry, isExam, isPreviewOpen, previewId, onTogglePreview) {
  if (!entry.resource.file) {
    return;
  }

  const actions = createElement("div", "resource-card__actions");
  const openLink = setI18nText(
    createElement("a", "button button--secondary"),
    "common.openFile"
  );
  openLink.href = entry.resource.file;
  openLink.target = "_blank";
  openLink.rel = "noopener";
  actions.append(openLink);

  if (isExam) {
    const previewButton = setI18nText(
      createElement("button", "button button--secondary resource-preview-button"),
      isPreviewOpen ? "common.hidePreview" : "common.previewPdf"
    );
    previewButton.type = "button";
    previewButton.setAttribute("aria-expanded", String(isPreviewOpen));
    previewButton.setAttribute("aria-controls", previewId);
    previewButton.setAttribute("data-resource-key", entry.resourceKey);
    previewButton.addEventListener("click", onTogglePreview);
    actions.append(previewButton);
  }

  const downloadLink = setI18nText(
    createElement("a", "button button--primary"),
    "common.downloadFile"
  );
  downloadLink.href = entry.resource.file;
  downloadLink.setAttribute("download", "");
  actions.append(downloadLink);
  card.append(actions);
}

function appendPdfPreview(card, entry, previewId) {
  const preview = createElement("div", "pdf-viewer");
  preview.id = previewId;

  const frame = createElement("iframe", "pdf-viewer__frame");
  frame.src = entry.resource.file;
  setI18nAttribute(frame, "title", "common.pdfPreviewTitle", {
    title: entry.resource.title
  });
  frame.loading = "lazy";
  frame.referrerPolicy = "no-referrer";

  const fallback = createElement("p", "pdf-viewer__fallback");
  fallback.append(
    setI18nText(createElement("span", ""), "common.pdfFallback"),
    " "
  );
  const openLink = setI18nText(
    createElement("a", ""),
    "common.openPdfNewWindow"
  );
  openLink.href = entry.resource.file;
  openLink.target = "_blank";
  openLink.rel = "noopener";
  fallback.append(openLink);

  preview.append(frame, fallback);
  card.append(preview);
}

function createResourceCard(entry, options) {
  const card = createElement("article", "resource-card surface");
  const title = setLocalizedText(
    createElement("h2", "resource-card__title"),
    entry.resource.title
  );
  const subject = setLocalizedText(
    createElement("span", "badge"),
    entry.subject.name
  );
  const header = createElement("div", "resource-card__header");
  header.append(title, subject);
  card.append(header);

  const metadata = createElement("div", "resource-card__metadata");
  metadata.append(
    setI18nText(createElement("span", "muted"), "academic.yearSemester", {
      year: entry.year.name,
      semester: entry.semester.name
    })
  );
  if (options.isExam) {
    metadata.append(
      setI18nText(
        createElement("span", "badge"),
        "academic.examYear",
        { year: entry.resource.examYear }
      ),
      setI18nText(
        createElement("span", "badge"),
        examTypeLabels[entry.resource.examType]
      )
    );
  }
  card.append(metadata);

  if (entry.resource.description) {
    card.append(
      setLocalizedText(
        createElement("p", "resource-card__description"),
        entry.resource.description
      )
    );
  }

  const previewId = `pdf-preview-${options.index}`;
  const isPreviewOpen = options.openPreviewKey === entry.resourceKey;
  appendResourceFileActions(
    card,
    entry,
    options.isExam,
    isPreviewOpen,
    previewId,
    options.onTogglePreview
  );
  if (options.isExam && isPreviewOpen) {
    appendPdfPreview(card, entry, previewId);
  }

  return card;
}

function renderResourcePage(
  app,
  route,
  item,
  university,
  college,
  studentName,
  preferences,
  catalog,
  onFilterChange,
  searchQuery
) {
  const isExam = route === "exams";
  const layout = createElement("div", "app-layout");
  const sidebar = createSidebar(university, college, studentName, route);
  const main = createElement("main", "main-content");
  const content = createElement("div", "main-content__inner content-stack");
  const pageHeading = createElement("header", "page-heading page-heading--filters");
  const title = setI18nText(createElement("h1", "page-title"), item.labelKey);
  const { element: academicFilters, preferences: filterPreferences } =
    createAcademicFilters(catalog, preferences, (nextPreferences, focusTarget) => {
      if (!onFilterChange(nextPreferences)) {
        return;
      }
      currentPreferences = nextPreferences;
      refreshSubjectOptions();
      refreshExamYearOptions();
      renderResults();
      app.querySelector(`#${focusTarget}`)?.focus({ preventScroll: true });
    });
  let currentPreferences = filterPreferences;

  pageHeading.append(title);
  const topbar = createTopbar(catalog, studentName, academicFilters);

  const resourceTools = createElement(
    "div",
    isExam ? "resource-tools resource-tools--exam" : "resource-tools"
  );
  const searchField = createElement("div", "field");
  const searchLabel = setI18nText(
    createElement("label", "field__label"),
    "common.searchSubject"
  );
  const searchInput = createElement("input", "input");
  searchInput.id = "resource-search";
  searchInput.type = "search";
  searchInput.name = "search";
  searchInput.value = searchQuery;
  setI18nAttribute(searchInput, "placeholder", "common.searchPlaceholder");
  searchInput.autocomplete = "off";
  searchLabel.htmlFor = searchInput.id;
  searchField.append(searchLabel, searchInput);

  const subjectSelect = createSelectField(
    resourceTools,
    "resources.subject",
    "resource-subject",
    [],
    "common.allSubjects"
  );

  let examYearSelect = null;
  let examTypeSelect = null;
  if (isExam) {
    examYearSelect = createSelectField(
      resourceTools,
      "resources.examYearFilter",
      "exam-year-filter",
      [],
      "common.allExamYears"
    );
    examTypeSelect = createSelectField(
      resourceTools,
      "resources.examType",
      "exam-type-filter",
      [
        { labelKey: "academic.midterm", value: "midterm" },
        { labelKey: "academic.final", value: "final" }
      ],
      "common.allExamTypes"
    );
  }

  searchField.append(searchInput);
  resourceTools.prepend(searchField);
  const resultsCount = createElement("p", "resource-results-count muted");
  resultsCount.setAttribute("role", "status");
  resultsCount.setAttribute("aria-live", "polite");
  const results = createElement("div", "resource-list");
  setI18nAttribute(results, "aria-label", "resources.sectionResources", {
    section: getBilingualTranslation(item.labelKey)
  });
  let openPreviewKey = null;

  const getCurrentResources = () =>
    collectResources(catalog, currentPreferences, item.resourceType);

  function refreshSubjectOptions() {
    const previousValue = subjectSelect.value;
    addSubjectOptions(
      subjectSelect,
      catalog,
      currentPreferences,
      previousValue
    );
  }

  function refreshExamYearOptions() {
    if (!isExam || !examYearSelect) {
      return;
    }

    const previousValue = examYearSelect.value;
    const selectedSubject = subjectSelect.value;
    const selectedType = examTypeSelect.value;
    const years = [
      ...new Set(
        getCurrentResources()
          .filter(
            (entry) =>
              (!selectedSubject || entry.subjectKey === selectedSubject) &&
              (!selectedType || entry.resource.examType === selectedType)
          )
          .map((entry) => entry.resource.examYear)
      )
    ].sort((left, right) => right.localeCompare(left, undefined, { numeric: true }));
    const allYears = new Option("", "");
    setI18nText(allYears, "common.allExamYears");
    examYearSelect.replaceChildren(allYears);
    for (const year of years) {
      examYearSelect.add(new Option(year, year));
    }
    examYearSelect.value = years.includes(previousValue) ? previousValue : "";
  }

  function renderResults() {
    const entries = getCurrentResources();
    const query = searchInput.value.trim().toLocaleLowerCase();
    const selectedSubject = subjectSelect.value;
    const examYear = examYearSelect?.value || "";
    const examType = examTypeSelect?.value || "";
    const filteredEntries = entries.filter(
      (entry) =>
        (!selectedSubject || entry.subjectKey === selectedSubject) &&
        (!examYear || entry.resource.examYear === examYear) &&
        (!examType || entry.resource.examType === examType) &&
        matchesSearch(entry, query)
    );

    if (
      openPreviewKey &&
      !filteredEntries.some((entry) => entry.resourceKey === openPreviewKey)
    ) {
      openPreviewKey = null;
    }

    results.replaceChildren();
    setI18nText(resultsCount, "common.resultCount", {
      count: getBilingualNumber(filteredEntries.length)
    });

    if (filteredEntries.length === 0) {
      const hasActiveFilter =
        query ||
        selectedSubject ||
        examYear ||
        examType ||
        !isAllAcademicYears(currentPreferences.academicYearId) ||
        currentPreferences.semesterId;
      results.append(
        createEmptyState(
          hasActiveFilter
            ? "common.noMatches"
            : isExam
              ? "common.noExams"
              : "common.noResources",
          hasActiveFilter
            ? "common.tryFilters"
            : isExam
              ? "common.examsAppear"
              : "common.resourcesAppear"
        )
      );
      return;
    }

    filteredEntries.forEach((entry, index) => {
      const card = createResourceCard(entry, {
        isExam,
        index,
        openPreviewKey,
        onTogglePreview: (event) => {
          openPreviewKey =
            openPreviewKey === entry.resourceKey ? null : entry.resourceKey;
          renderResults();
          const button = [...results.querySelectorAll(".resource-preview-button")].find(
            (element) => element.dataset.resourceKey === entry.resourceKey
          );
          button?.focus({ preventScroll: true });
        }
      });
      results.append(card);
    });
  }

  searchInput.addEventListener("input", renderResults);
  subjectSelect.addEventListener("change", () => {
    refreshExamYearOptions();
    renderResults();
  });
  examYearSelect?.addEventListener("change", () => {
    refreshSubjectOptions();
    refreshExamYearOptions();
    renderResults();
  });
  examTypeSelect?.addEventListener("change", () => {
    refreshSubjectOptions();
    refreshExamYearOptions();
    renderResults();
  });
  refreshSubjectOptions();
  refreshExamYearOptions();
  renderResults();

  content.append(pageHeading, resourceTools, resultsCount, results);
  main.append(topbar, content);
  layout.append(sidebar, main);
  app.replaceChildren(layout);
}

export function renderSection(
  app,
  route,
  university,
  college,
  studentName,
  preferences,
  catalog,
  onFilterChange,
  studyData,
  onStudyDataChange,
  searchQuery = ""
) {
  const item = getNavigationItem(route);
  if (!item) {
    return false;
  }

  if (resourcePages.has(route)) {
    renderResourcePage(
      app,
      route,
      item,
      university,
      college,
      studentName,
      preferences,
      catalog,
      onFilterChange,
      searchQuery
    );
    return true;
  }

  if (route === "self-test") {
    renderSelfTest(
      app,
      university,
      college,
      studentName,
      preferences,
      catalog,
      onFilterChange,
      studyData,
      onStudyDataChange
    );
    return true;
  }

  if (route === "statistics") {
    renderStatistics(
      app,
      university,
      college,
      studentName,
      preferences,
      catalog,
      onFilterChange,
      studyData
    );
    return true;
  }

  if (route === "profile") {
    const layout = createElement("div", "app-layout");
    const sidebar = createSidebar(university, college, studentName, route);
    const main = createElement("main", "main-content");
    const content = createElement("div", "main-content__inner content-stack");
    const { element: academicFilters } = createAcademicFilters(
      catalog,
      preferences,
      onFilterChange
    );
    const topbar = createTopbar(catalog, studentName, academicFilters);
    const heading = createElement("header", "page-heading");
    heading.append(
      setI18nText(createElement("h1", "page-title"), "navigation.profile")
    );
    const profileCard = createElement("section", "profile-panel surface");
    setI18nAttribute(profileCard, "aria-label", "navigation.profile");
    const details = createElement("div", "profile-panel__details");
    const addDetail = (labelKey, value) => {
      const item = createElement("div", "profile-panel__item");
      item.append(
        setI18nText(createElement("span", "profile-panel__label"), labelKey),
        setLocalizedText(createElement("span", "profile-panel__value"), value)
      );
      details.append(item);
    };
    addDetail("auth.studentName", studentName);
    addDetail("auth.university", university.name);
    addDetail("auth.college", college.name);
    const editLink = setI18nText(
      createElement("a", "button button--primary"),
      "navigation.changeSelection"
    );
    editLink.href = "#/select";
    profileCard.append(details, editLink);
    content.append(heading, profileCard);
    main.append(topbar, content);
    layout.append(sidebar, main);
    app.replaceChildren(layout);
    return true;
  }

  const layout = createElement("div", "app-layout");
  const sidebar = createSidebar(university, college, studentName, route);
  const main = createElement("main", "main-content");
  const content = createElement("div", "main-content__inner content-stack");
  const heading = createElement("header", "page-heading");
  const title = setI18nText(createElement("h1", "page-title"), item.labelKey);
  title.id = "page-title";
  heading.append(title);

  const emptyState = createEmptyState(
    "common.sectionNotReadyTitle",
    "common.sectionNotReadyDescription"
  );
  content.append(heading, emptyState);
  main.append(content);
  layout.append(sidebar, main);
  app.replaceChildren(layout);
  return true;
}
