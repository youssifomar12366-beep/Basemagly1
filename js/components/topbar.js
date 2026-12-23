import { createLanguageSelector } from "./language-selector.js";
import {
  getBilingualTranslation,
  setI18nAttribute,
  setI18nText,
  setLocalizedText
} from "../i18n/i18n.js";
import { getAcademicYearLevelId } from "../academic-years.js";
import {
  findSubjectFolderName,
  getSubjectFolderEntries
} from "../subject-folders.js";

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

function collectSearchEntries(catalog) {
  return getSubjectFolderEntries(catalog.subjectFolders).map((entry) => {
    const year = catalog.academicYears.find(
      (item) => getAcademicYearLevelId(catalog, item) === entry.yearId
    );
    const semester = catalog.semesters.find(
      (item) => item.id === entry.semesterId
    );
    const subject = year?.semesters
      .find((item) => item.id === entry.semesterId)
      ?.subjects.find(
        (item) =>
          findSubjectFolderName(
            catalog.subjectFolders,
            entry.yearId,
            entry.semesterId,
            item
          ) === entry.name
      );
    const resourceRoute = subject?.resources
      .map((resource) => resourceRoutes[resource.type])
      .find(Boolean);
    const yearName =
      year?.name ?? getBilingualTranslation(`academic.${entry.yearId}`);
    const semesterName =
      semester?.name ??
      getBilingualTranslation(
        entry.semesterId === "first" ? "academic.firstTerm" : "academic.secondTerm"
      );

    return {
      ...entry,
      route: resourceRoute || "books",
      context: getBilingualTranslation("academic.yearSemester", {
        year: yearName,
        semester: semesterName
      })
    };
  });
}

export function createTopbar(catalog, studentName, filters) {
  const topbar = createElement("header", "topbar");
  setI18nAttribute(topbar, "aria-label", "navigation.academicNavigation");

  const search = createElement("div", "topbar-search");
  const input = createElement("input", "input topbar-search__input");
  input.type = "search";
  input.autocomplete = "off";
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-controls", "global-search-results");
  setI18nAttribute(input, "aria-label", "common.searchSubject");
  setI18nAttribute(input, "placeholder", "common.searchPlaceholder");

  const results = createElement("div", "topbar-search__results");
  results.id = "global-search-results";
  results.setAttribute("role", "listbox");
  results.hidden = true;
  search.append(input, results);

  const account = createElement("div", "topbar__account");
  const avatar = createElement("span", "topbar__avatar", "✦");
  avatar.setAttribute("aria-hidden", "true");
  const profileLink = createElement("a", "topbar__profile");
  profileLink.href = "#/profile";
  const name = createElement("span");
  if (studentName) {
    setLocalizedText(name, studentName);
  } else {
    setI18nText(name, "app.name");
  }
  const details = setI18nText(createElement("small"), "navigation.profile");
  profileLink.append(name, details);
  account.append(avatar, profileLink);

  const entries = collectSearchEntries(catalog);
  const closeResults = () => {
    results.hidden = true;
    input.setAttribute("aria-expanded", "false");
  };

  const renderResults = () => {
    const query = input.value.trim().toLocaleLowerCase();
    results.replaceChildren();
    if (!query) {
      closeResults();
      return;
    }

    const yearId = filters?.querySelector("#academic-year-filter")?.value;
    const semesterId = filters?.querySelector("#semester-filter")?.value;
    const matches = entries.filter(
      (entry) =>
        (!yearId || yearId === "all" || entry.yearId === yearId) &&
        (!semesterId || entry.semesterId === semesterId) &&
        entry.name.toLocaleLowerCase().includes(query)
    );

    if (matches.length === 0) {
      results.append(
        setI18nText(createElement("p", "topbar-search__empty"), "common.noMatches")
      );
    } else {
      for (const entry of matches.slice(0, 7)) {
        const link = createElement("a", "topbar-search__result");
        const searchTerm = encodeURIComponent(entry.name);
        link.href = `#/${entry.route}?q=${searchTerm}`;
        link.setAttribute("role", "option");
        link.append(
          setLocalizedText(createElement("span"), entry.name),
          setLocalizedText(
            createElement("span", "topbar-search__result-meta"),
            entry.context
          )
        );
        link.addEventListener("click", closeResults);
        results.append(link);
      }
    }

    results.hidden = false;
    input.setAttribute("aria-expanded", "true");
  };

  input.addEventListener("input", renderResults);
  filters
    ?.querySelectorAll("#academic-year-filter, #semester-filter")
    .forEach((filter) => filter.addEventListener("change", renderResults));

  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeResults();
      input.blur();
    }
  });
  search.addEventListener("focusout", (event) => {
    if (!search.contains(event.relatedTarget)) {
      closeResults();
    }
  });

  topbar.append(search);
  if (filters) {
    topbar.append(filters);
  }
  topbar.append(createLanguageSelector(), account);
  return topbar;
}
