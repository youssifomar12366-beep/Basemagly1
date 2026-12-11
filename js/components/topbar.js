import { createLanguageSelector } from "./language-selector.js";
import {
  getLocalizedText,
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
  exam: "exams"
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
  const entries = [];
  for (const year of catalog.academicYears) {
    for (const semester of year.semesters) {
      for (const subject of semester.subjects) {
        for (const resource of subject.resources) {
          const route = resourceRoutes[resource.type];
          if (route) {
            entries.push({ resource, subject, route });
          }
        }
      }
    }
  }
  return entries;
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
  setI18nAttribute(input, "aria-label", "common.searchResource");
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

  input.addEventListener("input", () => {
    const query = input.value.trim().toLocaleLowerCase();
    results.replaceChildren();
    if (!query) {
      closeResults();
      return;
    }

    const matches = entries.filter(({ resource, subject }) =>
      [
        getLocalizedText(resource.title, "ar"),
        getLocalizedText(resource.title, "en"),
        getLocalizedText(resource.description, "ar"),
        getLocalizedText(resource.description, "en"),
        getLocalizedText(subject.name, "ar"),
        getLocalizedText(subject.name, "en")
      ]
        .join(" ")
        .toLocaleLowerCase()
        .includes(query)
    );

    if (matches.length === 0) {
      results.append(
        setI18nText(createElement("p", "topbar-search__empty"), "common.noMatches")
      );
    } else {
      for (const { resource, subject, route } of matches.slice(0, 7)) {
        const link = createElement("a", "topbar-search__result");
        const searchTerm = encodeURIComponent(getLocalizedText(resource.title));
        link.href = `#/${route}?q=${searchTerm}`;
        link.setAttribute("role", "option");
        link.append(
          setLocalizedText(createElement("span"), resource.title),
          setLocalizedText(
            createElement("span", "topbar-search__result-meta"),
            subject.name
          )
        );
        link.addEventListener("click", closeResults);
        results.append(link);
      }
    }

    results.hidden = false;
    input.setAttribute("aria-expanded", "true");
  });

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
