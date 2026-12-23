import { getQuickAccessItems } from "../navigation.js";
import { createAcademicFilters } from "../components/academic-filters.js";
import { createSidebar } from "../components/sidebar.js";
import { createTopbar } from "../components/topbar.js";
import {
  getAcademicYearLevelId,
  isAllAcademicYears
} from "../academic-years.js";
import {
  getBilingualTranslation,
  setI18nAttribute,
  setI18nText,
  setLocalizedText
} from "../i18n/i18n.js";

const resourceRoutes = {
  book: "books",
  "lecture-slide": "slides",
  summary: "summaries",
  quiz: "quizzes",
  assignment: "assignments",
  exam: "exams",
  oral: "oral",
  practical: "practical"
};

const quickAccessDescriptions = {
  books: "home.bookDescription",
  slides: "home.slidesDescription",
  summaries: "home.summariesDescription",
  quizzes: "home.quizzesDescription",
  assignments: "home.assignmentsDescription",
  exams: "home.examsDescription",
  "self-test": "home.selfTestDescription",
  statistics: "home.statisticsDescription"
};

const quickAccessIcons = {
  books: "M4 5.5A1.5 1.5 0 0 1 5.5 4H20v16H5.5A1.5 1.5 0 0 0 4 21.5z M4 5.5v16 M8 8h8 M8 12h8",
  slides: "M4 5h16v12H4z M8 21l4-4 4 4 M8 9h8 M8 12h5",
  summaries: "M6 4h12v16H6z M9 8h6 M9 12h6 M9 16h4",
  quizzes: "M5 5h14v14H5z M8 9l2 2 5-5 M8 15h8",
  assignments: "M7 4h10v16H7z M10 8h4 M10 12h4 M10 16h4",
  exams: "M6 4h12v16H6z M9 8h6 M9 12h6 M9 16h3",
  "self-test": "M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M18.4 5.6l-2.1 2.1 M7.7 16.3l-2.1 2.1 M9 12l2 2 4-5",
  statistics: "M4 19V5 M4 19h16 M8 16v-5 M12 16V7 M16 16v-8"
};

function localizedTranslation(key) {
  return getBilingualTranslation(key);
}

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

function collectAcademicContent(catalog, academicYearId, semesterId) {
  const years = catalog.academicYears.filter(
    (year) =>
      isAllAcademicYears(academicYearId) ||
      getAcademicYearLevelId(catalog, year) === academicYearId
  );
  const subjects = [];
  const resources = [];

  for (const year of years) {
    const semesters = year.semesters.filter(
      (semester) => !semesterId || semester.id === semesterId
    );
    for (const semester of semesters) {
      const semesterDefinition = catalog.semesters.find(
        (item) => item.id === semester.id
      );
      for (const subject of semester.subjects) {
        subjects.push({ subject, year, semester: semesterDefinition });
        for (const resource of subject.resources) {
          resources.push({ resource, subject, year, semester: semesterDefinition });
        }
      }
    }
  }

  return { subjects, resources };
}

function createSectionHeading(titleKey, id, noteKey) {
  const heading = createElement("div", "section-heading");
  const titleElement = setI18nText(
    createElement("h2", "section-heading__title"),
    titleKey
  );
  titleElement.id = id;
  heading.append(titleElement);
  if (noteKey) {
    heading.append(
      setI18nText(createElement("p", "muted section-heading__note"), noteKey)
    );
  }
  return heading;
}

function createEmptyState(titleKey, descriptionKey) {
  const state = createElement("div", "empty-state");
  state.append(
    setI18nText(createElement("h3", "empty-state__title"), titleKey),
    setI18nText(createElement("p", ""), descriptionKey)
  );
  return state;
}

export function renderHome(
  app,
  university,
  college,
  preferences,
  catalog,
  onFilterChange
) {
  const layout = createElement("div", "app-layout");
  const studentName =
    typeof preferences.studentName === "string" ? preferences.studentName.trim() : "";
  const sidebar = createSidebar(university, college, studentName, "home");
  const main = createElement("main", "main-content");
  const content = createElement("div", "main-content__inner content-stack");
  const { element: filters, preferences: filterPreferences } = createAcademicFilters(
    catalog,
    preferences,
    (nextPreferences, focusTarget) => {
      if (!onFilterChange(nextPreferences)) {
        return;
      }
      renderHome(app, university, college, nextPreferences, catalog, onFilterChange);
      app.querySelector(`#${focusTarget}`)?.focus({ preventScroll: true });
    }
  );
  const { subjects, resources } = collectAcademicContent(
    catalog,
    filterPreferences.academicYearId,
    filterPreferences.semesterId
  );

  const topbar = createTopbar(catalog, studentName, filters);
  const welcome = createElement("header", "dashboard-welcome");
  const welcomeText = createElement("div", "dashboard-welcome__text");
  welcomeText.append(
    setI18nText(
      createElement("p", "dashboard-welcome__eyebrow"),
      "home.heroEyebrow"
    ),
    setI18nText(
      createElement("h1", "dashboard-welcome__title"),
      "home.heroTitle"
    ),
    setI18nText(
      createElement("p", "dashboard-welcome__subtitle"),
      "home.heroSubtitle"
    ),
    setI18nText(
      createElement("p", "dashboard-welcome__description"),
      "home.heroDescription"
    )
  );
  const exploreLink = setI18nText(
    createElement("a", "button button--primary dashboard-welcome__action"),
    "home.exploreLibrary"
  );
  exploreLink.href = "#quick-access-title";
  welcome.append(welcomeText, exploreLink);

  const quickAccess = createElement("section", "content-stack");
  quickAccess.setAttribute("aria-labelledby", "quick-access-title");
  quickAccess.append(
    createSectionHeading(
      "home.quickAccess",
      "quick-access-title",
      "home.openNeededSection"
    )
  );
  const quickGrid = createElement("div", "content-grid");

  for (const item of getQuickAccessItems()) {
    const card = createElement("a", "quick-card surface");
    card.href = `#/${item.id}`;
    setI18nAttribute(card, "aria-label", "home.quickAccessAria", {
      title: localizedTranslation(item.labelKey),
      description: localizedTranslation(quickAccessDescriptions[item.id])
    });
    const icon = createElement("span", "quick-card__icon");
    icon.setAttribute("aria-hidden", "true");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("focusable", "false");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", quickAccessIcons[item.id]);
    svg.append(path);
    icon.append(svg);
    card.append(
      icon,
      setI18nText(createElement("span", "quick-card__title"), item.labelKey),
      setI18nText(
        createElement("span", "quick-card__description"),
        quickAccessDescriptions[item.id]
      )
    );
    quickGrid.append(card);
  }
  quickAccess.append(quickGrid);

  const subjectsSection = createElement("section", "content-stack");
  subjectsSection.setAttribute("aria-labelledby", "subjects-title");
  subjectsSection.append(
    createSectionHeading(
      "home.subjects",
      "subjects-title",
      "home.accordingToSelection"
    )
  );

  if (subjects.length === 0) {
    subjectsSection.append(
      createEmptyState(
        "home.noSubjects",
        "home.subjectsAppear"
      )
    );
  } else {
    const subjectGrid = createElement("div", "content-grid");
    for (const entry of subjects) {
      const card = createElement("article", "subject-card surface");
      card.append(
        setLocalizedText(
          createElement("h3", "subject-card__title"),
          entry.subject.name
        ),
        setI18nText(
          createElement("p", "subject-card__meta muted"),
          "academic.yearSemester",
          { year: entry.year.name, semester: entry.semester.name }
        )
      );
      subjectGrid.append(card);
    }
    subjectsSection.append(subjectGrid);
  }

  const recentSection = createElement("section", "content-stack");
  recentSection.setAttribute("aria-labelledby", "recent-title");
  recentSection.append(
    createSectionHeading(
      "home.recent",
      "recent-title",
      "home.recentDescription"
    )
  );

  const recentResources = resources
    .filter((entry) => resourceRoutes[entry.resource.type])
    .sort((left, right) =>
      String(right.resource.addedAt || "").localeCompare(
        String(left.resource.addedAt || "")
      )
    )
    .slice(0, 4);

  if (recentResources.length === 0) {
    recentSection.append(
      createEmptyState(
        "home.noRecent",
        "home.recentAppear"
      )
    );
  } else {
    const list = createElement("div", "recent-list surface");
    for (const entry of recentResources) {
      const route = resourceRoutes[entry.resource.type];
      const link = createElement("a", "recent-list__item", "");
      link.href = `#/${route}`;
      const details = createElement("span", "recent-list__details");
      details.append(
        setLocalizedText(
          createElement("span", "recent-list__title"),
          entry.resource.title
        ),
        setI18nText(
          createElement("span", "recent-list__meta muted"),
          "academic.subjectYear",
          { subject: entry.subject.name, year: entry.year.name }
        )
      );
      link.append(
        details,
        setI18nText(createElement("span", "recent-list__action"), "home.viewSection")
      );
      list.append(link);
    }
    recentSection.append(list);
  }

  content.append(welcome, quickAccess, subjectsSection, recentSection);
  main.append(topbar, content);
  layout.append(sidebar, main);
  app.replaceChildren(layout);
}
