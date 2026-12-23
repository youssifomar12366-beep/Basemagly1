export const navigationGroups = [
  {
    titleKey: "navigation.resources",
    items: [
      { id: "books", labelKey: "navigation.books", resourceType: "book", quickAccess: true },
      { id: "slides", labelKey: "navigation.slides", resourceType: "lecture-slide", quickAccess: true },
      { id: "summaries", labelKey: "navigation.summaries", resourceType: "summary", quickAccess: true },
      { id: "quizzes", labelKey: "navigation.quizzes", resourceType: "quiz", quickAccess: true },
      { id: "assignments", labelKey: "navigation.assignments", resourceType: "assignment", quickAccess: true },
      { id: "exams", labelKey: "navigation.exams", resourceType: "exam", quickAccess: true },
      { id: "oral", labelKey: "navigation.oral", resourceType: "oral" },
      { id: "practical", labelKey: "navigation.practical", resourceType: "practical" }
    ]
  },
  {
    titleKey: "navigation.studentTools",
    items: [
      { id: "self-test", labelKey: "navigation.selfTest", quickAccess: true },
      { id: "statistics", labelKey: "navigation.statistics", quickAccess: true },
      { id: "profile", labelKey: "navigation.profile" }
    ]
  }
];

export function getNavigationItem(id) {
  for (const group of navigationGroups) {
    const item = group.items.find((entry) => entry.id === id);
    if (item) {
      return item;
    }
  }

  return null;
}

export function getQuickAccessItems() {
  return navigationGroups.flatMap((group) =>
    group.items.filter((item) => item.quickAccess)
  );
}
